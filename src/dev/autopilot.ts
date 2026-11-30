// In-browser autopilot (dev only: loaded by main.ts when the URL has ?bot). It plays the main quest
// through the real runtime objects (World, Dialogue, Enemies, Dungeons, Dragon, Rides) instead of the
// Rpg facade, so the bugs it finds are integration bugs: a step the 3D world cannot complete, a pack
// that never spawns, a gate that never opens, a dungeon that never wakes. It moves by warping, presses
// the interact key where a player would, and kills through Enemy.takeHit so credit, xp and loot flow
// exactly as in play. Anything it has to fake is logged as FALLBACK (should not be needed) or
// SIMULATED (movement the bot cannot perform: grapple, glide, freefall, rooftop runs).
//
// Console: __bot.start({ sides, godmode, until }) · __bot.status() · __bot.stop() · __bot.log
import * as THREE from 'three';
import type { Game, Hit, Target } from '../core/game';
import type { World } from '../core/world';
import type { Enemy } from '../actors/enemy';
import type { DungeonId, ObjectiveDef, QuestDef, RpgEvent, SpawnZoneDef } from '../game/types';
import { objectiveOf } from '../game/quests';
import { itemCount } from '../game/state';
import { PLACE_BY_ID, PLACES } from '../game/data/places';
import { floorY, levelAt } from '../core/constants';
import { CABLE, PAGODA } from '../world/rail';

// ============================================================ runtime adapter
// Every reach into a private (or loosely typed) runtime member goes through here, so a runtime
// refactor breaks one line in this block instead of the whole bot.
type Npc = World['npcs'][number];
type Thing = World['things'][number];
interface Choice { text: string; kind: string; next?: string; action?: { type: string; quest?: string }; quest?: QuestDef }
const A = {
  worldLevel: (g: Game): number => (g.world as any).level,
  worldInside: (g: Game): Set<string> => (g.world as any).inside ?? new Set<string>(),
  worldNear: (g: Game): { kind: 'npc'; npc: Npc } | { kind: 'thing'; thing: Thing } | { kind: 'use'; use: unknown } | null => (g.world as any).near ?? null,
  worldUse: (g: Game, t: Thing): void => (g.world as any).use(t),
  worldPending: (g: Game): { key: string }[] => (g.world as any).pending ?? [],
  worldSpawned: (g: Game): Set<string> => (g.world as any).spawned ?? new Set<string>(),
  setTalkingTo: (g: Game, n: Npc): void => { (g.world as any).talkingTo = n; },
  dlgCur: (g: Game): { npc: string | null; choices: Choice[] | null } | null => (g.dialogue as any).cur ?? null,
  dlgChoicesUp: (g: Game): boolean => !!(g.dialogue as any).choicesUp,
  dlgAdvance: (g: Game): void => (g.dialogue as any).advance(),
  dlgChoose: (g: Game, i: number): void => (g.dialogue as any).choose(i),
  dlgLeave: (g: Game): void => (g.dialogue as any).leave(),
  fight: (g: Game): { e: Enemy; phase: number; def: { id: DungeonId } } | null => (g.dungeons as any).fight ?? null,
  dragonEngaged: (g: Game): boolean => !!(g.dragon as any).engaged,
  dragonMode: (g: Game): string => String((g.dragon as any).mode),
  dragonTargets: (g: Game): Target[] => (g.dragon as any).targets ?? [],
  dragonBegin: (g: Game, level: number): void => (g.dragon as any).begin(level),
  train: (g: Game): any => g.rides.train,
  cable: (g: Game): any => g.rides.cable,
  lift: (g: Game): any => g.rides.lift,
  gateOpen: (g: Game, id: string): boolean | null => { const gt = g.world.gates.find((x) => x.id === id); return gt ? gt.open : null; },
};

/** Dungeon layout, copied from the module-private DEFS in src/core/dungeons.ts: keep in sync. */
interface DRoom { x: number; y: number; z: number; r: number; gate?: string }
interface DDef { door: string; place: string; rooms: DRoom[]; boss: { typeId: string; y: number; ax: number; az: number; r: number } }
const Y1 = floorY(1), TIERS = PAGODA.tiers;
const DUNGEONS: Record<DungeonId, DDef> = {
  fort: {
    door: 'door_fort', place: 'fort_breach',
    rooms: [{ x: -170, y: Y1, z: -133, r: 13 }, { x: -134, y: Y1, z: -118, r: 11 }, { x: -98, y: Y1, z: -106, r: 9 }],
    boss: { typeId: 'drowned_general', y: Y1, ax: -98, az: -148, r: 15 },
  },
  restaurant: {
    door: 'door_restaurant', place: 'gangway',
    rooms: [{ x: 112, y: Y1 + 0.6, z: 172, r: 9 }, { x: 146, y: Y1 + 0.6, z: 174, r: 9 }],
    boss: { typeId: 'madam_xu', y: Y1 + 7.2, ax: 130, az: 172, r: 12 },
  },
  pagoda: {
    door: 'door_pagoda', place: 'pagoda_roof',
    rooms: [{ x: 0, y: TIERS[0], z: 6, r: 5, gate: 'pagoda_gate_1' }, { x: 0, y: TIERS[1], z: -6, r: 5, gate: 'pagoda_gate_2' }, { x: 6, y: TIERS[2], z: 0, r: 5, gate: 'pagoda_gate_3' }],
    boss: { typeId: 'abbot_of_wires', y: TIERS[3], ax: 0, az: 0, r: 12 },
  },
};
/** the Crown, as src/core/dragon.ts measures it */
const CROWN = { y: PAGODA.crownY, r: PAGODA.crownR - 1 };
const FINAL_BOSS = 'dragon_of_nine_coils';
/** the vein lift, as src/core/rides.ts places it */
const LIFT = { x: 10.9, z: -6.3, y0: PAGODA.hubY };

// ============================================================ bot
export interface BotOptions { sides: boolean; godmode: boolean; speed: number; until?: string }
interface Stuck { quest: string; step: number; objective: string; action: string; seconds: number; detail: string }
type KillObj = Extract<ObjectiveDef, { type: 'kill' }>;

class Stop extends Error {}
const realSleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const fmt = (v: { x: number; y: number; z: number }) => `(${v.x.toFixed(1)}, ${v.y.toFixed(1)}, ${v.z.toFixed(1)})`;
const errText = (e: unknown) => (e instanceof Error ? e.stack ?? e.message : String(e));

class Autopilot {
  running = false;
  done = false;
  readonly log: string[] = [];
  private opts: BotOptions = { sides: false, godmode: true, speed: 1 };
  private gen = 0;
  private t0 = 0;
  private quest = '';
  private step = -1;
  private objective = '';
  private objType = '';
  private action = 'idle';
  private stuck: Stuck | null = null;
  private sig = '';
  private sigT = 0;
  private stuckLogged = 0;
  private readonly counts = { ANOMALY: 0, FALLBACK: 0, SIMULATED: 0 };
  private svc: ReturnType<typeof setInterval> | null = null;
  private unsub: (() => void) | null = null;
  private onUse: ((id: string, d: unknown, ok: boolean) => void) | null = null;
  private lastUse: { id: string; ok: boolean } | null = null;
  private fallWatch: { until: number; minY: number; why: string } | null = null;
  private wasDead = false;
  /** the quest a conversation should accept (side quests); null = accept nothing */
  private want: string | null = null;
  private convo = new Set<string>();
  private convoN = 0;
  private readonly sideTried = new Set<string>();
  private readonly roomsSeen = new Set<string>();

  constructor(private readonly g: Game) {}

  // ---------------------------------------------------------------- public
  start(o: Partial<BotOptions> = {}): string {
    if (this.running) return 'already running';
    this.opts = { sides: o.sides ?? false, godmode: o.godmode ?? true, speed: o.speed ?? 1, until: o.until };
    this.running = true;
    this.done = false;
    this.stuck = null;
    const gen = ++this.gen;
    this.t0 = performance.now();
    this.unsub = this.g.rpg.on((e) => this.onRpg(e));
    this.onUse = (id, _d, ok) => { this.lastUse = { id, ok }; };
    this.g.world.onInteract.push(this.onUse);
    this.svc = setInterval(() => this.service(), 120);
    void this.main(gen);
    return 'started';
  }

  stop(): string {
    if (!this.running) return 'not running';
    this.note('stopped');
    this.halt();
    return 'stopped';
  }

  status() {
    const s = this.g.rpg.state;
    return {
      running: this.running, done: this.done, quest: this.quest, step: this.step, objective: this.objective, action: this.action,
      level: s.level, cityLevel: this.g.level, hp: Math.round(s.hp), stuck: this.stuck, counts: { ...this.counts }, log: this.log.slice(-60),
    };
  }

  private halt() {
    this.running = false;
    this.gen++;
    if (this.svc) clearInterval(this.svc);
    this.svc = null;
    this.unsub?.();
    this.unsub = null;
    if (this.onUse) { const k = this.g.world.onInteract.indexOf(this.onUse); if (k >= 0) this.g.world.onInteract.splice(k, 1); }
    this.onUse = null;
    this.want = null;
  }

  // ---------------------------------------------------------------- logging
  private stamp(): string {
    return `[${((performance.now() - this.t0) / 1000).toFixed(1)}s]`;
  }
  private note(msg: string) {
    const line = `${this.stamp()} ${msg}`;
    this.log.push(line);
    if (this.log.length > 5000) this.log.splice(0, 1000);
    console.log('[bot]', line);
  }
  private tagged(tag: 'ANOMALY' | 'FALLBACK' | 'SIMULATED', msg: string) {
    this.counts[tag]++;
    const line = `${this.stamp()} ${tag} ${msg}`;
    this.log.push(line);
    (tag === 'SIMULATED' ? console.log : console.warn)('[bot]', line);
  }
  private anomaly(msg: string) { this.tagged('ANOMALY', `[${this.quest}#${this.step}] ${msg}`); }
  private fallback(msg: string) { this.tagged('FALLBACK', `[${this.quest}#${this.step}] ${msg}`); }
  private simulated(msg: string) { this.tagged('SIMULATED', `[${this.quest}#${this.step}] ${msg}`); }
  private error(where: string, e: unknown) {
    const line = `${this.stamp()} ERROR in ${where}: ${errText(e)}`;
    this.log.push(line);
    console.error('[bot]', line);
  }

  private onRpg(e: RpgEvent) {
    const c = this.g.rpg.content;
    switch (e.type) {
      case 'quest_started': this.note(`quest started ${e.quest} (${c.quests.find((q) => q.id === e.quest)?.kind})`); break;
      case 'quest_step': this.note(`step ${e.quest}#${e.step} "${c.quests.find((q) => q.id === e.quest)?.steps[e.step]?.title}"`); break;
      case 'objective': this.note(`  progress ${e.quest}#${e.step}.${e.index} ${e.count}/${e.of}`); break;
      case 'quest_done': this.note(`QUEST DONE ${e.quest} at player level ${this.g.rpg.state.level}`); break;
      case 'level_up': this.note(`LEVEL UP -> ${e.level}`); break;
      case 'ability': this.note(`ability ${e.ability}`); break;
      case 'world': this.note(`directive ${e.quest}: ${JSON.stringify(e.directive)}`); break;
    }
  }

  // ---------------------------------------------------------------- time (game time, so a throttled tab does not time out)
  private check() {
    if (!this.running) throw new Stop();
  }
  private async wait(sec: number) {
    const t = this.g.time + sec;
    while (this.g.time < t) { this.check(); await realSleep(40); }
    this.check();
  }
  private async until(pred: () => boolean, sec: number): Promise<boolean> {
    const t = this.g.time + sec;
    for (;;) {
      this.check();
      if (pred()) return true;
      if (this.g.time >= t) return false;
      await realSleep(40);
    }
  }
  /** one or two rendered frames */
  private async frame() {
    const t = this.g.time;
    await this.until(() => this.g.time > t, 2);
  }

  // ---------------------------------------------------------------- service tick: dialogue, menus, godmode, watchdogs
  private service() {
    try {
      if (!this.running) return;
      const g = this.g, pl = g.player;
      if (this.opts.godmode && !pl.dead) {
        g.rpg.state.hp = g.rpg.stats().maxHp;
        pl.iframes = Math.max(pl.iframes, 5);
      }
      if (pl.dead && !this.wasDead) this.note(`DEATH on L${g.level} at ${fmt(pl.pos)} during "${this.action}"`);
      this.wasDead = pl.dead;
      // a screen the bot opened by using something (board, travel map): a player would close it
      if (g.menus.isOpen) g.menus.close();
      if (g.dialogue.active) this.dialogueStep();
      else if (this.convoN) { this.convo.clear(); this.convoN = 0; }
      const f = this.fallWatch;
      if (f) {
        if (floorY(g.level) < f.minY) this.fallWatch = null; // a ride took the Courier to a lower level: not a fall
        else if (pl.pos.y < f.minY && !pl.mount) { this.anomaly(`fell after warp (${f.why}): y ${pl.pos.y.toFixed(1)} < ${f.minY.toFixed(1)} at ${fmt(pl.pos)}, L${g.level}`); this.fallWatch = null; }
        else if (g.time > f.until) this.fallWatch = null;
      }
      this.watchdog();
    } catch (e) {
      this.error('service tick', e);
    }
  }

  private dialogueStep() {
    const g = this.g, cur = A.dlgCur(g);
    if (!cur) return;
    if (cur.choices && A.dlgChoicesUp(g)) {
      const i = this.pickChoice(cur.npc ?? '', cur.choices);
      if (i < 0) { this.note(`  dialogue ${cur.npc}: no choice to take, leaving`); A.dlgLeave(g); return; }
      const ch = cur.choices[i];
      this.note(`  choose "${ch.text}" (${ch.kind}${ch.action ? ':' + ch.action.type : ''}) with ${cur.npc}`);
      if (ch.next && cur.npc && !g.rpg.dialogueNode(cur.npc, ch.next)) this.anomaly(`dialogue ${cur.npc}: choice "${ch.text}" leads to missing node ${ch.next}`);
      this.convo.add(`${cur.npc}|${ch.text}`);
      this.convoN++;
      A.dlgChoose(g, i);
    } else A.dlgAdvance(g);
  }

  /** accept the wanted quest; else walk the tree a little (finds broken nodes); else say goodbye */
  private pickChoice(npc: string, list: Choice[]): number {
    const want = this.want;
    const is = (id?: string) => !!want && id === want;
    const find = (f: (c: Choice) => boolean) => list.findIndex(f);
    let i = find((c) => c.kind === 'accept' && is(c.quest?.id));
    if (i < 0) i = find((c) => c.kind === 'tree' && c.action?.type === 'accept' && is(c.action.quest));
    if (i < 0) i = find((c) => c.kind === 'offer' && is(c.quest?.id));
    if (i < 0 && want) i = find((c) => c.kind === 'tree' && !!c.next && !c.action && !this.convo.has(`${npc}|${c.text}`) && this.leadsTo(npc, c.next!, want));
    if (i < 0 && this.convoN < 6) i = find((c) => c.kind === 'tree' && !!c.next && (!c.action || c.action.type === 'heal') && !this.convo.has(`${npc}|${c.text}`));
    if (i < 0) i = find((c) => c.kind === 'later' || (c.kind === 'tree' && !c.next && !c.action));
    return i;
  }
  private leadsTo(npc: string, node: string, quest: string): boolean {
    const seen = new Set<string>(), queue = [node];
    while (queue.length && seen.size < 40) {
      const id = queue.shift()!;
      if (seen.has(id)) continue;
      seen.add(id);
      for (const c of this.g.rpg.dialogueNode(npc, id)?.choices ?? []) {
        if (c.action?.type === 'accept' && c.action.quest === quest) return true;
        if (c.next) queue.push(c.next);
      }
    }
    return false;
  }

  private progressSig(): string {
    // inside a dungeon or a boss fight the objective only moves at the very end: kills are progress there
    const kills = this.objType === 'dungeon' || this.objType === 'boss' ? this.g.rpg.state.kills : 0;
    return `${this.quest}|${JSON.stringify(this.g.rpg.state.quests[this.quest] ?? null)}|${kills}`;
  }
  private watchdog() {
    const g = this.g, sig = this.progressSig();
    if (sig !== this.sig) {
      this.sig = sig;
      this.sigT = g.time;
      if (this.stuck) { this.note(`unstuck after ${this.stuck.seconds}s`); this.stuck = null; }
      return;
    }
    const sec = Math.round(g.time - this.sigT);
    if (sec < 45 || !this.quest || this.done) return;
    const fresh = !this.stuck || sec - this.stuckLogged >= 30;
    this.stuck = { quest: this.quest, step: this.step, objective: this.objective, action: this.action, seconds: sec, detail: fresh || !this.stuck ? this.scene() : this.stuck.detail };
    if (fresh) { this.stuckLogged = sec; this.tagged('ANOMALY', `STUCK ${sec}s on ${this.quest}#${this.step} "${this.objective}" doing "${this.action}": ${this.stuck.detail}`); }
  }

  /** what the world looks like right now, for anomaly reports */
  private scene(): string {
    const g = this.g, by = new Map<string, number>();
    for (const e of g.enemies.all) if (e.alive) { const k = `${e.spec.typeId}@${e.place ?? e.zone ?? '-'}`; by.set(k, (by.get(k) ?? 0) + 1); }
    const dirs = g.rpg.activeDirectives().map((d) => `${d.quest}:${JSON.stringify({ spawn: d.directive.spawn, enable: d.directive.enable, happening: d.directive.happening })}`);
    return `L${g.level} player ${fmt(g.player.pos)}; alive ${[...by].map(([k, n]) => `${k}x${n}`).join(', ') || 'none'}; directives ${dirs.join(' | ') || 'none'}; ` +
      `pending packs ${A.worldPending(g).map((p) => p.key).join(',') || 'none'}; spawned packs ${[...A.worldSpawned(g)].join(',') || 'none'}; happening ${g.happenings.live?.def.id ?? 'none'}`;
  }

  // ---------------------------------------------------------------- main loop
  private qdef(id: string): QuestDef {
    const q = this.g.rpg.content.quests.find((x) => x.id === id);
    if (!q) throw new Error(`unknown quest ${id}`);
    return q;
  }
  private qstate(id: string) {
    return this.g.rpg.state.quests[id]?.state;
  }

  private async main(gen: number) {
    const g = this.g;
    try {
      this.note(`autopilot start ${JSON.stringify(this.opts)}; player level ${g.rpg.state.level}, city level ${g.level}`);
      if (this.opts.speed !== 1) this.note('speed option ignored: the Game has no time scale');
      if (!(await this.until(() => g.ready && !!g.build, 60))) this.anomaly('game never became ready');
      const order = g.rpg.content.mainOrder;
      let waitingSince = -1;
      for (;;) {
        this.check();
        if (this.opts.until && this.qstate(this.opts.until) === 'done') { this.finish(`until: ${this.opts.until} is done`); return; }
        const id = order.find((q) => this.qstate(q) !== 'done');
        if (!id) { this.finish('main line complete'); return; }
        try {
          const st = this.qstate(id), q = this.qdef(id);
          if (st === 'active') {
            waitingSince = -1;
            await this.play(id);
            if (this.opts.sides && this.qstate(id) === 'done' && !(this.opts.until && this.qstate(this.opts.until) === 'done')) await this.sides();
            continue;
          }
          if (st === 'available' && q.giver) { await this.acceptFrom(id, q.giver); continue; }
          // a main quest that should have started by itself
          if (waitingSince < 0) { waitingSince = g.time; this.note(`waiting for ${id} to start (state ${st ?? 'none'}, requires ${(q.requires ?? []).join(',') || '-'}, minLevel ${q.minLevel ?? '-'})`); }
          if (g.time - waitingSince > 10) {
            this.anomaly(`${id} did not start after ${order[order.indexOf(id) - 1] ?? 'a new game'} was done (state ${st ?? 'none'}, player level ${g.rpg.state.level}, minLevel ${q.minLevel ?? '-'})`);
            this.fallback(`rpg.quests.refresh() then acceptQuest(${id})`);
            g.rpg.quests.refresh();
            if (this.qstate(id) !== 'active' && !g.rpg.acceptQuest(id)) { this.note(`cannot start ${id}; giving up`); this.finish(`blocked on ${id}`); return; }
            waitingSince = -1;
          }
          await this.wait(1);
        } catch (e) {
          if (e instanceof Stop) throw e;
          this.error(`main loop (${id})`, e);
          await this.wait(2);
        }
      }
    } catch (e) {
      if (!(e instanceof Stop)) { this.error('main', e); if (gen === this.gen) this.halt(); }
    }
  }

  private finish(why: string) {
    const s = this.g.rpg.state, real = ((performance.now() - this.t0) / 1000).toFixed(0);
    this.done = true;
    this.note(`SUMMARY ${why}: ${real}s real, player level ${s.level}, ANOMALY ${this.counts.ANOMALY}, FALLBACK ${this.counts.FALLBACK}, SIMULATED ${this.counts.SIMULATED}`);
    this.halt();
  }

  private objDone(qid: string, step: number, i: number): boolean {
    const p = this.g.rpg.state.quests[qid];
    if (!p || p.state !== 'active' || p.step !== step) return true;
    return (p.counts[i] ?? 0) >= objectiveOf(this.qdef(qid).steps[step].objectives[i]);
  }
  private left(qid: string, step: number, i: number): number {
    const p = this.g.rpg.state.quests[qid];
    if (!p || p.state !== 'active' || p.step !== step) return 0;
    return Math.max(0, Math.ceil(objectiveOf(this.qdef(qid).steps[step].objectives[i]) - (p.counts[i] ?? 0)));
  }

  /** wait until nothing is in the way of acting: conversation, menu, death, a ride, a warp */
  private async settle() {
    const g = this.g;
    if (!(await this.until(() => !g.dialogue.active && !g.menus.isOpen, 40))) {
      this.anomaly(`conversation did not end in 40 s (cur npc ${A.dlgCur(g)?.npc ?? 'none'}); leaving it`);
      A.dlgLeave(g);
    }
    if (g.player.dead && !(await this.until(() => !g.player.dead, 20))) this.anomaly('player did not respawn in 20 s');
    if (g.player.mount) await this.until(() => !g.player.mount, 40);
    if (g.warping) await this.until(() => !g.warping, 30);
  }

  /** Plays an active quest until it is done (or `budget` game seconds pass). */
  private async play(id: string, budget = Infinity): Promise<boolean> {
    const g = this.g, q = this.qdef(id), end = g.time + budget;
    this.quest = id;
    let lastKey = '', tries = 0;
    while (this.qstate(id) === 'active') {
      this.check();
      if (g.time > end) return false;
      await this.settle();
      const p = g.rpg.state.quests[id];
      if (!p || p.state !== 'active') break;
      const step = q.steps[p.step];
      this.step = p.step;
      const i = step.objectives.findIndex((o, k) => (p.counts[k] ?? 0) < objectiveOf(o));
      if (i < 0) { await this.wait(0.3); continue; }
      const o = step.objectives[i];
      const key = `${id}#${p.step}.${i}`;
      tries = key === lastKey ? tries + 1 : 0;
      lastKey = key;
      this.objective = o.text;
      this.objType = o.type;
      if (tries === 0) this.note(`objective ${key} ${o.type}: ${o.text}`);
      const before = JSON.stringify(p);
      try {
        await this.act(q, p.step, i, o);
      } catch (e) {
        if (e instanceof Stop) throw e;
        this.error(`objective ${key}`, e);
        await this.wait(1);
      }
      const now = g.rpg.state.quests[id];
      if (now?.state === 'active' && JSON.stringify(now) === before && (tries >= 2 || (this.stuck?.seconds ?? 0) > 90)) {
        this.genericFallback(q, p.step, i, o);
        tries = 0;
        lastKey = '';
      }
      await this.wait(0.2);
    }
    return this.qstate(id) === 'done';
  }

  private async act(q: QuestDef, step: number, i: number, o: ObjectiveDef) {
    switch (o.type) {
      case 'talk': await this.talkObj(q.id, step, i, o.npc); break;
      case 'reach': await this.reach(q.id, step, i, o.place); break;
      case 'interact': await this.interactObj(q.id, step, i, o.target); break;
      case 'kill': await this.kill(q, step, i, o); break;
      case 'collect': await this.collect(q.id, step, i, o.item); break;
      case 'traverse': await this.traverse(q, step, i, o.kind); break;
      case 'level': await this.level(q.id, step, i, o.cityLevel); break;
      case 'dungeon': await this.dungeon(q.id, step, o.dungeon); break;
      case 'boss': {
        if (o.typeId === FINAL_BOSS) { await this.dragon(q.id, step); break; }
        const d = (Object.keys(DUNGEONS) as DungeonId[]).find((k) => DUNGEONS[k].boss.typeId === o.typeId);
        if (d) await this.dungeon(q.id, step, d);
        else await this.kill(q, step, i, { type: 'kill', typeId: o.typeId, count: 1, text: o.text });
        break;
      }
    }
  }

  /** the event that would satisfy an objective, sent straight to the Rpg */
  private genericFallback(q: QuestDef, step: number, i: number, o: ObjectiveDef) {
    const g = this.g, r = g.rpg, n = Math.max(1, this.left(q.id, step, i)), pos = { x: g.player.pos.x, y: g.player.pos.y, z: g.player.pos.z };
    this.fallback(`no progress on "${o.text}" after repeated tries: dispatching its event directly (${o.type})`);
    switch (o.type) {
      case 'talk': r.dispatch({ type: 'npc_talked', npc: o.npc }); break;
      case 'reach': r.dispatch({ type: 'place_entered', place: o.place }); break;
      case 'interact': r.dispatch({ type: 'interacted', target: o.target }); break;
      case 'kill': { const t = this.typeFor(o); for (let k = 0; k < n; k++) r.dispatch({ type: 'enemy_killed', spec: r.rollEnemy(t), cityLevel: o.cityLevel ?? g.level, place: o.place, pos, by: r.state.melee }); break; }
      case 'boss': r.dispatch({ type: 'enemy_killed', spec: r.rollEnemy(o.typeId), cityLevel: g.level, pos, by: r.state.melee }); break;
      case 'collect': r.dispatch({ type: 'item_collected', item: o.item, count: n }); break;
      case 'traverse': r.dispatch({ type: 'traversed', kind: o.kind, amount: n }); break;
      case 'dungeon': r.dispatch({ type: 'dungeon_cleared', dungeon: o.dungeon }); break;
      case 'level': r.dispatch({ type: 'level_entered', cityLevel: o.cityLevel }); break;
    }
  }

  // ---------------------------------------------------------------- moving
  /** put the Courier at (x, y, z) on `level`; a real warp (level streamed in) when the level changes */
  private async warpTo(level: number, x: number, y: number, z: number, why: string, force = false) {
    const g = this.g;
    if (g.player.mount) await this.until(() => !g.player.mount, 40);
    if (!force && g.level === level && g.build?.level === level && !g.warping) g.player.teleport(x, y, z);
    else {
      if (g.warping) await this.until(() => !g.warping, 30);
      await g.warp(level, x, y, z);
      this.check();
    }
    if (!(await this.until(() => A.worldLevel(g) === g.level && g.build?.level === g.level, 10))) this.anomaly(`world did not take over level ${g.level} within 10 s of a warp (${why})`);
    if (g.level !== level) this.anomaly(`warp to L${level} (${why}) ended on L${g.level}`);
    this.fallWatch = { until: g.time + 2, minY: Math.min(y, floorY(level)) - 6, why };
  }

  /** stand at a named place (dropped onto whatever is solid there) */
  private async goPlace(id: string, dx = 0, dz = 0): Promise<THREE.Vector3 | null> {
    const g = this.g, w = g.world;
    if (!PLACE_BY_ID[id]) this.anomaly(`place ${id} is not in data/places`);
    const lv = w.placeLevel(id);
    const p = w.placePos(id);
    if (!p) { this.anomaly(`world.placePos(${id}) is null`); return null; }
    await this.warpTo(lv, p.x + dx, p.y + 0.6, p.z + dz, `place ${id}`);
    const r = w.resolve(id, dx, dz);
    if (r) { g.player.teleport(r.x, r.y + 0.25, r.z); this.fallWatch = { until: g.time + 2, minY: Math.min(r.y, floorY(lv)) - 6, why: `place ${id}` }; }
    return r ?? p;
  }

  private async goLevel(level: number) {
    await this.goPlace(`dock_${level}`, 2.5, 2.5);
  }

  // ---------------------------------------------------------------- talk
  private async goNpc(id: string): Promise<Npc | null> {
    const g = this.g, w = g.world;
    const def = g.rpg.content.npcs.find((n) => n.id === id);
    if (!def) { this.anomaly(`npc ${id} is not in content`); return null; }
    const lv = w.placeLevel(def.place);
    if (g.level !== lv || !w.npcs.some((n) => n.def.id === id)) await this.goPlace(def.place);
    await this.until(() => w.npcs.some((n) => n.def.id === id), 5);
    const n = w.npcs.find((x) => x.def.id === id);
    if (!n) { this.anomaly(`npc ${id} (place ${def.place}, L${lv}) not in world.npcs on L${g.level}; here: ${w.npcs.map((x) => x.def.id).join(',') || 'nobody'}`); return null; }
    // stand in front of them, the way they face when nobody is near
    await this.warpTo(lv, n.pos.x + Math.sin(n.home) * 1.6, n.pos.y + 0.3, n.pos.z + Math.cos(n.home) * 1.6, `npc ${id}`);
    await this.wait(0.3);
    return n;
  }

  /** walk up and press interact; falls back to Dialogue.talk when the prompt is not for them */
  private async talkTo(id: string): Promise<void> {
    const g = this.g;
    this.action = `talk ${id}`;
    await this.settle();
    const n = await this.goNpc(id);
    const sig = JSON.stringify(g.rpg.state.quests);
    let ok = false;
    if (n) {
      const near = A.worldNear(g);
      if (near?.kind === 'npc' && near.npc === n) {
        g.input.tap('interact');
        ok = await this.until(() => g.dialogue.active || JSON.stringify(g.rpg.state.quests) !== sig, 2);
        if (!ok) this.anomaly(`pressed interact next to ${id} but no conversation opened (prompt "${g.hud.prompt}")`);
      } else {
        const d = Math.hypot(n.pos.x - g.player.pos.x, n.pos.z - g.player.pos.z), dy = n.pos.y - g.player.pos.y;
        this.anomaly(`talk prompt is not for ${id}: near=${this.nearText()}, npc at ${fmt(n.pos)}, d ${d.toFixed(2)}, dy ${dy.toFixed(2)}`);
      }
      if (!ok) A.setTalkingTo(g, n);
    }
    if (!ok) {
      this.fallback(`dialogue.talk(${id}) directly`);
      g.dialogue.talk(id);
    }
    await this.frame();
    if (!(await this.until(() => !g.dialogue.active, 40))) { this.anomaly(`conversation with ${id} did not end`); A.dlgLeave(g); }
  }
  private nearText(): string {
    const n = A.worldNear(this.g);
    return !n ? 'nothing' : n.kind === 'npc' ? `npc ${n.npc.def.id}` : n.kind === 'thing' ? `thing ${n.thing.def.id} (${n.thing.state})` : 'a ride';
  }

  private async talkObj(qid: string, step: number, i: number, npc: string) {
    await this.talkTo(npc);
    if (!this.objDone(qid, step, i)) this.anomaly(`talked to ${npc} but the objective did not count`);
  }

  private async acceptFrom(qid: string, giver: string) {
    this.quest = qid;
    this.want = qid;
    try { await this.talkTo(giver); } finally { this.want = null; }
    if (this.qstate(qid) !== 'active') this.anomaly(`${giver} did not give ${qid} (state ${this.qstate(qid)}; offers ${this.g.rpg.questsFromNpc(giver).available.map((q) => q.id).join(',') || 'none'})`);
  }

  // ---------------------------------------------------------------- reach
  private async reach(qid: string, step: number, i: number, place: string) {
    const g = this.g, w = g.world;
    this.action = `reach ${place}`;
    const r = PLACE_BY_ID[place]?.r ?? 8;
    if (g.level === w.placeLevel(place) && A.worldInside(g).has(place)) {
      // already inside: step out so the place notices us again
      this.note(`already inside ${place}; stepping out and back in`);
      await this.goPlace(place, r + 14, 0);
      await this.wait(0.8);
    }
    await this.goPlace(place);
    if (await this.until(() => this.objDone(qid, step, i), 4)) return;
    const bp = g.build?.places.get(place), pl = g.player.pos;
    const why = !bp ? `not in build.places of L${g.level} (World.places() only sees built places)` : `built at ${fmt(bp)} r ${bp.r}; player d ${Math.hypot(bp.x - pl.x, bp.z - pl.z).toFixed(1)}, dy ${(pl.y - bp.y).toFixed(1)} (needs d < r and |dy| < 7)`;
    this.anomaly(`reach ${place} not detected after 4 s: ${why}; inside=${A.worldInside(g).has(place)}`);
    this.fallback(`dispatch place_entered ${place}`);
    g.rpg.dispatch({ type: 'place_entered', place });
  }

  // ---------------------------------------------------------------- interact
  /** find a thing in the world, stand next to it, press interact; returns the thing or null */
  private async useThing(id: string): Promise<Thing | null> {
    const g = this.g, w = g.world, rpg = g.rpg;
    const def = rpg.content.interactables.find((x) => x.id === id);
    if (!def) { this.anomaly(`interactable ${id} is not in content`); return null; }
    this.action = `use ${id}`;
    const lv = w.placeLevel(def.place);
    if (g.level !== lv || !w.things.some((t) => t.def.id === id)) await this.goPlace(def.place);
    await this.until(() => w.things.some((t) => t.def.id === id), 5);
    const t = w.things.find((x) => x.def.id === id);
    if (!t) { this.anomaly(`thing ${id} (place ${def.place}, L${lv}) not built on L${g.level}`); return null; }
    if (!rpg.canInteract(id).ok) await this.until(() => rpg.canInteract(id).ok, 6);
    const ci = rpg.canInteract(id);
    this.note(`  ${id}: canInteract ${JSON.stringify(ci)}, isEnabled ${rpg.isEnabled(id)}, state ${t.state}, visible ${t.group.visible}, beacon ${t.beacon.visible} at ${fmt(t.pos)}`);
    if (!ci.ok && def.kind !== 'dock') this.anomaly(`${id} cannot be used: ${JSON.stringify(ci)} (locked ${!!def.locked}, enabled ${rpg.isEnabled(id)})`);
    if (!t.group.visible && t.state !== 'used') this.anomaly(`${id} is not visible to the player (state ${t.state})`);
    // stand at arm's length, press interact before gravity takes us off a ledge-mounted thing
    await this.warpTo(lv, t.pos.x + 0.8, t.pos.y + 0.15, t.pos.z + 0.8, `thing ${id}`);
    this.lastUse = null;
    const docks = rpg.state.docks.length, sig = JSON.stringify(rpg.state.quests);
    const used = () => this.lastUse?.id === id || rpg.state.docks.length !== docks || JSON.stringify(rpg.state.quests) !== sig;
    g.input.tap('interact');
    if (!(await this.until(used, 1.5))) {
      this.anomaly(`pressed interact at ${id} but the world did not use it (near=${this.nearText()}, prompt "${g.hud.prompt}", player ${fmt(g.player.pos)})`);
      this.fallback(`World.use(${id}) directly`);
      A.worldUse(g, t);
      await this.frame();
    }
    const last = this.lastUse as { id: string; ok: boolean } | null; // written by the onInteract hook
    if (last?.id === id && !last.ok) this.anomaly(`World.use(${id}) was refused: ${JSON.stringify(rpg.canInteract(id))}`);
    return t;
  }

  private async interactObj(qid: string, step: number, i: number, target: string) {
    const t = await this.useThing(target);
    if (await this.until(() => this.objDone(qid, step, i), 1.5)) return;
    this.anomaly(`using ${target} did not count (${t ? `state ${t.state}` : 'thing missing'}; canInteract ${JSON.stringify(this.g.rpg.canInteract(target))})`);
    this.fallback(`dispatch interacted ${target}`);
    this.g.rpg.dispatch({ type: 'interacted', target });
  }

  // ---------------------------------------------------------------- fighting
  private hit(t: Target, amount: number) {
    const pl = this.g.player.pos, dir = new THREE.Vector3(t.pos.x - pl.x, 0, t.pos.z - pl.z);
    if (dir.lengthSq() < 1e-6) dir.set(0, 0, 1);
    dir.normalize();
    const h: Hit = { amount: Math.max(1, Math.round(amount)), crit: false, dir, knock: 0, stagger: 0.5, heavy: true, by: this.g.rpg.state.melee };
    t.takeHit(h);
  }

  /** walk up to an enemy (within ~2.5 m) and hit it: one blow for the rank and file, 20% chunks for bosses */
  private async strike(e: Enemy) {
    const g = this.g, pl = g.player;
    if (!e.alive) return;
    if (Math.hypot(e.pos.x - pl.pos.x, e.pos.z - pl.pos.z) > 3 || Math.abs(e.pos.y - pl.pos.y) > 2.5) {
      const x = e.pos.x + 2, z = e.pos.z;
      let y = g.groundY(x, z, e.pos.y + 2);
      if (Math.abs(y - e.pos.y) > 3) y = e.pos.y;
      const lv = levelAt(y + 1.2);
      if (!pl.mount) await this.warpTo(lv, x, y + 0.2, z, `enemy ${e.spec.typeId}`);
    }
    if (e.shielded) { await this.wait(0.25); return; }
    const boss = e.spec.boss;
    this.hit(e, boss ? e.spec.maxHp * 0.2 : e.hp + e.spec.maxHp);
    if (e.alive && !boss && !e.shielded) this.anomaly(`${e.spec.typeId} survived a ${Math.round(e.spec.maxHp * 2)} damage hit (hp ${e.hp})`);
    await this.wait(boss ? 0.5 : 0.2);
  }

  private nearest<T extends { pos: THREE.Vector3 }>(list: T[]): T {
    const p = this.g.player.pos;
    return list.reduce((a, b) => (a.pos.distanceToSquared(p) <= b.pos.distanceToSquared(p) ? a : b));
  }

  private typeMatches(o: { typeId?: string; archetype?: string }, typeId: string): boolean {
    const t = this.g.rpg.content.enemies.find((x) => x.id === typeId);
    return (!o.typeId || o.typeId === typeId) && (!o.archetype || o.archetype === t?.archetype);
  }
  private typeFor(o: { typeId?: string; archetype?: string; cityLevel?: number; place?: string }): string {
    if (o.typeId) return o.typeId;
    const c = this.g.rpg.content;
    const z = c.spawns.find((s) => (!o.place || s.place === o.place) && (o.cityLevel === undefined || s.level === o.cityLevel) && s.types.some((t) => this.typeMatches(o, t.typeId)));
    return z?.types.find((t) => this.typeMatches(o, t.typeId))?.typeId ?? c.enemies.find((t) => this.typeMatches(o, t.id))!.id;
  }

  /** where a kill objective's enemies come from: its place, the step's quest pack, a spawn zone, a happening */
  private killSource(q: QuestDef, step: number, o: KillObj): { place?: string; level: number; refill: boolean; from: string } {
    const g = this.g, c = g.rpg.content, w = g.world;
    const zoneOk = (z: SpawnZoneDef) => !z.once && z.types.some((t) => this.typeMatches(o, t.typeId));
    if (o.place) return { place: o.place, level: w.placeLevel(o.place), refill: c.spawns.some((z) => z.place === o.place && zoneOk(z)), from: 'objective place' };
    const sp = q.steps[step].world?.spawn?.find((s) => this.typeMatches(o, s.typeId));
    if (sp) return { place: sp.place, level: w.placeLevel(sp.place), refill: false, from: 'quest pack' };
    const zones = c.spawns.filter((z) => (o.cityLevel === undefined || z.level === o.cityLevel) && zoneOk(z))
      .sort((a, b) => Number(a.level !== g.level) - Number(b.level !== g.level) || Number(a.place === 'streets') - Number(b.place === 'streets'));
    const z = zones[0];
    if (z) return z.place === 'streets' ? { level: z.level, refill: false, from: `zone ${z.id}` } : { place: z.place, level: z.level, refill: true, from: `zone ${z.id}` };
    // a named target: it stands in its own once-a-visit zone, and comes back while a contract is open
    const named = c.spawns.find((s) => s.once && s.place !== 'streets' && (o.cityLevel === undefined || s.level === o.cityLevel) && s.types.some((t) => this.typeMatches(o, t.typeId)));
    if (named) return { place: named.place, level: named.level, refill: true, from: `named zone ${named.id}` };
    const h = q.steps[step].world?.happening ? c.happenings.find((x) => x.id === q.steps[step].world!.happening) : undefined;
    if (h) return { level: o.cityLevel ?? h.levels[0], refill: false, from: `happening ${h.id}` };
    return { level: o.cityLevel ?? g.level, refill: false, from: 'nowhere known' };
  }

  /** leave a spawn zone's range (it forgets it was filled) and come back: it bursts full again */
  private async refill(place: string) {
    const w = this.g.world, lv = w.placeLevel(place), at = PLACE_BY_ID[place];
    if (!at) return;
    const far = PLACES.filter((p) => p.level === lv && p.id !== place).sort((a, b) => Math.hypot(b.x - at.x, b.z - at.z) - Math.hypot(a.x - at.x, a.z - at.z))[0];
    if (!far) return;
    await this.goPlace(far.id);
    await this.wait(1.5);
    await this.goPlace(place);
  }

  /** kill whatever `match`es until `done`; waits for spawns at the source and refills zones */
  private async hunt(h: { label: string; match: (e: Enemy) => boolean; done: () => boolean; place?: string; level: number; refill: boolean; budget: number }): Promise<boolean> {
    const g = this.g, end = g.time + h.budget;
    let waitFrom = -1, refills = 0, arrived = false;
    while (!h.done()) {
      this.check();
      if (g.time > end) return false;
      const list = g.enemies.all.filter((e) => e.alive && !e.removed && h.match(e));
      if (list.length) { await this.strike(this.nearest(list)); waitFrom = -1; continue; }
      if (!arrived || g.level !== h.level) {
        if (h.place) await this.goPlace(h.place); else await this.goLevel(h.level);
        arrived = true;
        waitFrom = g.time;
        continue;
      }
      if (waitFrom < 0) waitFrom = g.time;
      const waited = g.time - waitFrom;
      if (waited > 8 && h.refill && h.place && refills < 5) {
        refills++;
        this.note(`  ${h.label}: none left at ${h.place}; leaving and coming back so the zone refills (${refills})`);
        await this.refill(h.place);
        waitFrom = g.time;
        continue;
      }
      if (waited > 20) return false;
      await this.wait(0.3);
    }
    return true;
  }

  private async kill(q: QuestDef, step: number, i: number, o: KillObj) {
    const g = this.g;
    const src = this.killSource(q, step, o);
    const label = `kill ${o.typeId ?? o.archetype ?? 'any'}${o.place ? '@' + o.place : ''}${o.cityLevel !== undefined ? ' L' + o.cityLevel : ''}`;
    this.action = `${label} (from ${src.from}, ${this.left(q.id, step, i)} left)`;
    const match = (e: Enemy) => this.typeMatches(o, e.spec.typeId) && (!o.place || e.place === o.place) && (o.cityLevel === undefined || g.level === o.cityLevel);
    const done = () => this.objDone(q.id, step, i);
    if (await this.hunt({ label, match, done, place: src.place, level: src.level, refill: src.refill, budget: 240 })) return;
    const n = this.left(q.id, step, i);
    if (!n) return;
    const packs = [...A.worldSpawned(g)].filter((k) => k.startsWith(`${q.id}:${step}:`));
    if (src.from === 'quest pack' && packs.length) this.anomaly(`${label}: the quest pack was spawned (${packs.join(',')}) but none of it is alive: Enemies.clear() (level change, death, Dragon Line) drops quest packs and World never spawns a key twice`);
    this.anomaly(`${label}: nothing matching spawned (source ${src.from}, ${n} still needed): ${this.scene()}`);
    const t = this.typeFor(o);
    if (o.cityLevel !== undefined && g.level !== o.cityLevel) await this.goLevel(o.cityLevel);
    this.fallback(`enemies.spawnPack(${t}, ${n}) at the Courier, place ${o.place ?? '-'}`);
    const p = g.player.pos;
    const pack = g.enemies.spawnPack(t, n, p.x, p.y, p.z, { place: o.place, radius: 4 });
    for (const e of pack) while (e.alive && !done()) await this.strike(e);
  }

  // ---------------------------------------------------------------- collect
  private async collect(qid: string, step: number, i: number, item: string) {
    const g = this.g, c = g.rpg.content, rpg = g.rpg;
    const done = () => this.objDone(qid, step, i);
    this.action = `collect ${item} (have ${itemCount(rpg.state, item)})`;
    for (const t of c.interactables) {
      if (done()) return;
      if ((t.collectible === item || t.loot?.some((l) => l.itemId === item)) && rpg.canInteract(t.id).ok) { this.note(`  ${item} from ${t.id}`); await this.useThing(t.id); }
    }
    if (done()) return;
    const tables = new Set(c.loot.filter((t) => t.rolls.some((r) => r.item === item)).map((t) => t.id));
    const types = new Set(c.enemies.filter((e) => tables.has(e.lootTable)).map((e) => e.id));
    const zone = c.spawns.filter((z) => !z.once && z.types.some((t) => types.has(t.typeId)))
      .sort((a, b) => Math.abs(a.level - g.level) - Math.abs(b.level - g.level) || Number(a.place === 'streets') - Number(b.place === 'streets'))[0];
    if (zone) {
      this.action = `collect ${item}: hunting droppers at ${zone.id}`;
      await this.hunt({ label: `collect ${item}`, match: (e) => types.has(e.spec.typeId), done, place: zone.place === 'streets' ? undefined : zone.place, level: zone.level, refill: zone.place !== 'streets', budget: 150 });
    }
    if (done()) return;
    const n = this.left(qid, step, i);
    this.anomaly(`collect ${item}: no source delivered it (zone ${zone?.id ?? 'none'}, chests ${c.interactables.filter((t) => t.loot?.some((l) => l.itemId === item)).map((t) => `${t.id}:${JSON.stringify(rpg.canInteract(t.id))}`).join(',') || 'none'})`);
    this.fallback(`dispatch item_collected ${item} x${n}`);
    rpg.dispatch({ type: 'item_collected', item, count: n });
  }

  // ---------------------------------------------------------------- traverse / level
  private async traverse(q: QuestDef, step: number, i: number, kind: Extract<ObjectiveDef, { type: 'traverse' }>['kind']) {
    const g = this.g, rpg = g.rpg, ab = rpg.state.abilities, n = Math.max(1, this.left(q.id, step, i));
    const done = () => this.objDone(q.id, step, i);
    this.action = `traverse ${kind}`;
    switch (kind) {
      case 'grapple': case 'glide': case 'freefall': case 'rooftop': {
        if (kind === 'grapple' && !ab.grapple) this.anomaly('grapple objective before the grapple ability');
        if (kind === 'glide' && !ab.glide) this.anomaly('glide objective before the glide ability');
        this.simulated(`traversed ${kind} x${n} (movement the bot does not perform)`);
        rpg.dispatch({ type: 'traversed', kind, amount: n });
        return;
      }
      case 'cablecar': await this.rideCable(); break;
      case 'lift': await this.rideLift(); break;
      case 'monorail': await this.rideTrain(done); break;
      case 'dragonline': await this.rideDragonLine(q, step); break;
    }
    if (await this.until(done, 3)) return;
    this.anomaly(`traverse ${kind}: the ride did not count`);
    this.fallback(`dispatch traversed ${kind} x${n}`);
    rpg.dispatch({ type: 'traversed', kind, amount: n });
  }

  /** stand where a ride's prompt shows, press interact, fall back to the ride's own call */
  private async pressRide(label: string, riding: () => boolean, board: () => void) {
    const g = this.g;
    const near = A.worldNear(g);
    if (near?.kind !== 'use') this.anomaly(`${label}: the interact prompt is for ${this.nearText()} instead of the ride ("${g.hud.prompt}")`);
    g.input.tap('interact');
    if (await this.until(riding, 1.5)) return true;
    this.anomaly(`${label}: pressing interact did not board (prompt "${g.hud.prompt}", player ${fmt(g.player.pos)})`);
    this.fallback(`${label}: board() directly`);
    board();
    return this.until(riding, 1.5);
  }

  private async rideCable() {
    const g = this.g, cab = A.cable(g);
    const pts = cab.pts as THREE.Vector3[];
    // ride up from the Lantern Market (4) unless we are already on the Terraces (6)
    const end = g.level === CABLE.a.level ? 0 : 1;
    const e = end === 0 ? pts[0] : pts[pts.length - 1], lv = end === 0 ? CABLE.a.level : CABLE.b.level;
    this.action = `cable car from L${lv}`;
    await this.warpTo(lv, e.x, e.y + 0.2, e.z, 'cable car landing');
    await this.wait(0.4);
    if (cab.endNear() !== end) this.anomaly(`cable car: endNear() is ${cab.endNear()} standing on end ${end} at ${fmt(g.player.pos)}`);
    if (!(await this.pressRide('cable car', () => cab.riding !== 0, () => cab.board(end)))) return;
    this.note(`  riding the cable car from L${lv}`);
    if (!(await this.until(() => cab.riding === 0, 30))) this.anomaly('cable car ride did not end in 30 s');
    await this.until(() => !g.player.mount, 5);
  }

  private async rideLift() {
    const g = this.g, lift = A.lift(g);
    this.action = 'vein lift';
    await this.warpTo(9, LIFT.x + 0.6, LIFT.y0 + 0.3, LIFT.z + 0.6, 'lift foot');
    await this.until(() => lift.near(), 3);
    if (!(await this.pressRide('lift', () => lift.riding !== 0, () => lift.board()))) return;
    if (!(await this.until(() => lift.riding === 0, 15))) this.anomaly('lift ride did not end in 15 s');
  }

  private async rideTrain(done: () => boolean) {
    const g = this.g, tr = A.train(g);
    this.action = 'monorail';
    if (g.level !== 7) await this.goPlace('station_south');
    if (!(await this.until(() => tr.active, 5))) this.anomaly(`monorail not active on L${g.level} (build L${g.build?.level})`);
    const end = g.time + 90;
    while (!done() && g.time < end) {
      this.check();
      if (!tr.attached) {
        // step into the middle car, onto its floor
        const c = tr.cars[1].cur;
        g.player.teleport(c.x, tr.y0 + 0.45, c.z);
        this.fallWatch = { until: g.time + 2, minY: floorY(7) - 6, why: 'boarding the monorail' };
      }
      await this.wait(1.5);
      if (!tr.attached) this.note(`  monorail: not attached yet (v ${tr.v.toFixed(1)}, dwell ${tr.dwell.toFixed(1)})`);
    }
    if (!done()) this.anomaly(`monorail ride never counted in 90 s (attached ${tr.attached}, rideD ${tr.rideD.toFixed(0)}, v ${tr.v.toFixed(1)})`);
  }

  private async rideDragonLine(q: QuestDef, step: number) {
    const g = this.g, s = g.rpg.state;
    if (!s.abilities.dragonLine) { this.anomaly('dragonline objective before the Dragon Line ability'); return; }
    if (!s.docks.includes(g.level)) { this.note(`  attuning dock_${g.level}`); await this.useThing(`dock_${g.level}`); }
    const lvl = q.steps[step].objectives.find((o): o is Extract<ObjectiveDef, { type: 'level' }> => o.type === 'level');
    const to = lvl && s.docks.includes(lvl.cityLevel) && lvl.cityLevel !== g.level ? lvl.cityLevel : s.docks.find((l) => l !== g.level);
    if (to === undefined) { this.anomaly(`dragon line: no second attuned dock (docks ${s.docks.join(',')})`); return; }
    this.note(`  dragon line L${g.level} -> L${to}`);
    this.action = `dragon line to L${to}`;
    await g.travel(to);
    await this.until(() => !g.warping && g.level === to, 10);
  }

  private async level(qid: string, step: number, i: number, L: number) {
    const g = this.g;
    this.action = `go to L${L}`;
    const p = g.world.placePos(`dock_${L}`) ?? new THREE.Vector3(38, floorY(L), -38);
    // always a real enterLevel: that is what sends level_entered
    await this.warpTo(L, p.x + 2.5, p.y + 0.6, p.z + 2.5, `level ${L}`, true);
    if (await this.until(() => this.objDone(qid, step, i), 3)) return;
    this.anomaly(`entered L${L} (game.level ${g.level}) but the level objective did not count`);
    this.fallback(`dispatch level_entered ${L}`);
    g.rpg.dispatch({ type: 'level_entered', cityLevel: L });
  }

  // ---------------------------------------------------------------- dungeons
  private stepOpen(qid: string, step: number): boolean {
    const p = this.g.rpg.state.quests[qid];
    return !!p && p.state === 'active' && p.step === step;
  }

  private async dungeon(qid: string, step: number, id: DungeonId) {
    const g = this.g, flags = g.rpg.state.flags, D = DUNGEONS[id], rpg = g.rpg;
    this.action = `dungeon ${id}`;
    if (flags[`cleared:${id}`]) {
      this.anomaly(`dungeon ${id} is flagged cleared but the step is still open`);
      this.fallback(`dispatch dungeon_cleared ${id} and the ${D.boss.typeId} kill`);
      rpg.dispatch({ type: 'dungeon_cleared', dungeon: id });
      rpg.dispatch({ type: 'enemy_killed', spec: rpg.rollEnemy(D.boss.typeId), cityLevel: g.level, place: D.place, pos: { x: 0, y: 0, z: 0 }, by: rpg.state.melee });
      return;
    }
    if (!flags[`used:${D.door}`]) {
      this.note(`  ${D.door}: no used flag yet, going through the door`);
      await this.useThing(D.door);
      await this.wait(0.4);
      if (!flags[`used:${D.door}`]) {
        this.anomaly(`${D.door} was used (canInteract ${JSON.stringify(rpg.canInteract(D.door))}) but flags['used:${D.door}'] is never set (doors are not 'once'), and Dungeons.update only runs a dungeon whose door flag is set`);
        this.fallback(`set flags['used:${D.door}'] so the ${id} dungeon wakes`);
        flags[`used:${D.door}`] = true;
      }
    }
    // rooms, in order
    for (let r = 0; r < D.rooms.length; r++) {
      if (!this.stepOpen(qid, step)) return;
      const R = D.rooms[r], key = `${id}:${r}`;
      this.action = `dungeon ${id} room ${r + 1}/${D.rooms.length}`;
      await this.warpTo(levelAt(R.y + 1.2), R.x, R.y + 0.5, R.z, `${id} room ${r + 1}`);
      const here = (e: Enemy) => e.alive && !e.removed && e.place === D.place && Math.hypot(e.pos.x - R.x, e.pos.z - R.z) < R.r + 18 && Math.abs(e.pos.y - R.y) < 8;
      const woke = await this.until(() => g.enemies.all.some(here), 6);
      if (!woke) {
        if (!this.roomsSeen.has(key)) this.anomaly(`${id} room ${r + 1} at (${R.x}, ${R.y.toFixed(1)}, ${R.z}) spawned nothing on the first visit (player ${fmt(g.player.pos)}, used:${D.door}=${!!flags[`used:${D.door}`]}): ${this.scene()}`);
        else this.note(`  room ${r + 1}: nobody here (cleared earlier)`);
      }
      this.roomsSeen.add(key);
      const end = g.time + 90;
      for (let list = g.enemies.all.filter(here); list.length; list = g.enemies.all.filter(here)) {
        if (g.time > end) { this.anomaly(`${id} room ${r + 1}: could not clear it in 90 s`); break; }
        await this.strike(this.nearest(list));
      }
      if (R.gate && !(await this.until(() => A.gateOpen(g, R.gate!) === true, 3))) {
        const st = A.gateOpen(g, R.gate);
        this.anomaly(`gate ${R.gate} ${st === null ? 'is missing from world.gates' : 'is still shut'} after room ${r + 1} was cleared (open:${R.gate}=${!!flags[`open:${R.gate}`]})`);
      }
    }
    if (!this.stepOpen(qid, step)) return;
    // the boss hall
    const B = D.boss;
    this.action = `boss ${B.typeId}`;
    await this.warpTo(levelAt(B.y + 1.2), B.ax, B.y + 0.5, B.az + 1, `${id} boss hall`);
    let f = A.fight(g);
    if (!(await this.until(() => (f = A.fight(g))?.def.id === id, 8)) || !f) {
      this.anomaly(`${id} boss fight did not start: player ${fmt(g.player.pos)}, hall (${B.ax}, ${B.y.toFixed(1)}, ${B.az}) r ${B.r} (needs d < r+2, |dy| < 3), used:${D.door}=${!!flags[`used:${D.door}`]}, fight ${A.fight(g)?.def.id ?? 'none'}`);
      this.fallback(`spawn ${B.typeId} in the hall and kill it, then dispatch dungeon_cleared ${id}`);
      const e = g.enemies.spawn(rpg.rollEnemy(B.typeId), B.ax, B.y, B.az, 'boss', D.place);
      while (e.alive) await this.strike(e);
      rpg.dispatch({ type: 'dungeon_cleared', dungeon: id });
      return;
    }
    const fight = f as NonNullable<ReturnType<typeof A.fight>>;
    const boss = fight.e;
    this.note(`  boss fight ${id}: ${boss.spec.name} L${boss.spec.level}, ${Math.round(boss.spec.maxHp)} hp`);
    const end = g.time + 180;
    let phase = fight.phase;
    while (boss.alive) {
      this.check();
      if (fight.phase !== phase) { phase = fight.phase; this.note(`  ${boss.spec.typeId} phase ${phase}`); }
      for (const a of g.enemies.all) if (a !== boss && a.alive && a.place === D.place && Math.hypot(a.pos.x - B.ax, a.pos.z - B.az) < B.r + 12) await this.strike(a);
      await this.strike(boss);
      if (g.time > end) {
        this.anomaly(`${boss.spec.typeId} still alive after 180 s (hp ${Math.round(boss.hp)}, shielded ${boss.shielded}, phase ${fight.phase})`);
        this.fallback(`unshield ${boss.spec.typeId} and finish it`);
        boss.shielded = false;
        this.hit(boss, boss.hp + boss.spec.maxHp);
        break;
      }
    }
    if (!(await this.until(() => !!flags[`cleared:${id}`], 5))) this.anomaly(`${B.typeId} died but cleared:${id} was never set`);
    await this.until(() => !this.stepOpen(qid, step), 3);
  }

  // ---------------------------------------------------------------- the Dragon of Nine Coils
  private onCrown(): boolean {
    const p = this.g.player.pos;
    return this.g.level === 9 && p.y > CROWN.y - 3 && Math.hypot(p.x, p.z) < CROWN.r + 4;
  }

  private async dragon(qid: string, step: number) {
    const g = this.g, dr = g.dragon, flags = g.rpg.state.flags;
    this.action = 'final boss: to the Crown';
    if (flags['cleared:dragon']) { this.anomaly('cleared:dragon is set but the boss step is open'); return; }
    await this.goPlace('dragon_crown', 0, 12);
    if (!this.onCrown()) {
      this.anomaly(`not on the Crown after warping to dragon_crown: ${fmt(g.player.pos)} (crown y ${CROWN.y}, r ${CROWN.r})`);
      await this.warpTo(9, 0, CROWN.y + 0.5, 12, 'crown');
    }
    if (!dr.active && !(await this.until(() => dr.active, 10))) {
      this.anomaly(`the dragon is not up: ${this.scene()}`);
      this.fallback('Dragon.begin(20)');
      A.dragonBegin(g, 20);
    }
    if (!(await this.until(() => A.dragonEngaged(g), 15))) this.anomaly(`the dragon never engaged (mode ${A.dragonMode(g)}, on crown ${this.onCrown()}, player ${fmt(g.player.pos)})`);
    this.action = 'final boss: fight';
    this.note(`  dragon: ${Math.round(dr.maxHp)} hp`);
    const end = g.time + 240;
    let phase = dr.phase, blown = 0;
    while (dr.active && dr.hp > 0) {
      this.check();
      if (!this.onCrown()) {
        if (blown++ < 3) this.note(`  off the Crown at ${fmt(g.player.pos)}; back up`);
        await this.warpTo(9, 0, CROWN.y + 0.5, 12, 'crown');
      }
      if (dr.phase !== phase) { phase = dr.phase; this.note(`  dragon phase ${phase}`); }
      for (const a of g.enemies.all) if (a.alive && a.place === 'dragon_crown') await this.strike(a);
      const t = A.dragonTargets(g).find((x) => x.alive);
      if (t) this.hit(t, dr.maxHp * 0.2);
      await this.wait(0.5);
      if (g.time > end) {
        this.anomaly(`dragon still up after 240 s (hp ${Math.round(dr.hp)}, mode ${A.dragonMode(g)}, targets alive ${A.dragonTargets(g).filter((x) => x.alive).length})`);
        break;
      }
    }
    if (!(await this.until(() => !!flags['cleared:dragon'] || !this.stepOpen(qid, step), 15))) this.anomaly(`dragon fight over but cleared:dragon not set (hp ${dr.hp}, mode ${A.dragonMode(g)})`);
  }

  // ---------------------------------------------------------------- side quests and bounties on the way
  private async sides() {
    const g = this.g, c = g.rpg.content, s = g.rpg.state, main = this.quest;
    const offer = c.quests.filter((q) => q.kind !== 'main' && !this.sideTried.has(q.id) && s.quests[q.id]?.state === 'available' && g.rpg.quests.canOffer(q) && q.level <= s.level + 1)
      .sort((a, b) => a.level - b.level).slice(0, 3);
    for (const q of offer) {
      this.sideTried.add(q.id);
      this.quest = q.id;
      this.step = 0;
      this.note(`side: taking ${q.id} (${q.kind}, Lv ${q.level})`);
      if (q.kind === 'bounty') {
        await this.useThing('bounty_board');
        this.simulated(`accept bounty ${q.id} (the board menu is UI)`);
        g.rpg.acceptQuest(q.id);
      } else if (q.giver) await this.acceptFrom(q.id, q.giver);
      if (this.qstate(q.id) !== 'active') { this.anomaly(`could not take ${q.id} from ${q.giver ?? 'the bounty board'}`); continue; }
      g.rpg.track(q.id);
      const ok = await this.play(q.id, 360);
      this.note(ok ? `side: ${q.id} done` : `side: gave up on ${q.id} after 360 s`);
    }
    g.rpg.track(null);
    this.quest = main;
  }
}

export function installAutopilot(game: Game) {
  const bot = new Autopilot(game);
  const api = {
    start: (opts?: Partial<BotOptions>) => bot.start(opts),
    stop: () => bot.stop(),
    status: () => bot.status(),
    get log() { return bot.log; },
  };
  (window as unknown as { __bot: typeof api }).__bot = api;
  console.info('[bot] autopilot installed: __bot.start({ sides, godmode, until }) · JSON.stringify(__bot.status()) · __bot.stop()');
  return api;
}

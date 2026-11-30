// A bot plays Nine Dragon Stack headlessly through the public Rpg facade, sending only the events
// the 3D runtime sends: it walks level to level (level_entered), steps into places (place_entered),
// talks (npc_talked, then dialogue accept actions), uses world objects through rpg.interact() only
// when they are unlocked the way the runtime sees it (WorldDirective.enable / docks after the
// Dragon Line), kills enemies rolled with rpg.rollEnemy() from the spawn zones and quest packs
// that are really there, rides things (traversed), clears dungeons (boss kill + dungeon_cleared)
// and happenings (happening_cleared).
//
// Two runs: the main line plus about a third of the side quests and bounties (the level curve the
// balance is tuned for), and a completionist run that must finish every side quest and bounty.

import { describe, expect, it } from 'vitest';
import { loadContent } from '../src/game/content';
import { PLACE_BY_ID } from '../src/game/data/places';
import { objectiveOf } from '../src/game/quests';
import { Rpg } from '../src/game/rpg';
import type { DialogueAction, DungeonId, ObjectiveDef, QuestDef, RpgEvent, SpawnZoneDef, WorldDirective } from '../src/game/types';
import { ORIGIN, seeded } from './fixtures';

const c = loadContent();
const QUEST = new Map(c.quests.map((q) => [q.id, q]));
const ENEMY = new Map(c.enemies.map((e) => [e.id, e]));
const THING = new Map(c.interactables.map((i) => [i.id, i]));
const NPC = new Map(c.npcs.map((n) => [n.id, n]));
const LOOT = new Map(c.loot.map((t) => [t.id, t]));
const FINAL = c.mainOrder[c.mainOrder.length - 1];
const FINAL_BOSS = 'dragon_of_nine_coils';

const levelOf = (place: string): number => {
  const p = PLACE_BY_ID[place];
  if (!p) throw new Error(`unknown place ${place}`);
  return p.level;
};

/** The dungeons as the runtime builds them. The runtime reports the arena id as the kill place. */
const DUNGEONS: Record<DungeonId, { level: number; entrance: string; door: string; boss: string; trash: string[] }> = {
  fort: { level: 1, entrance: 'fort_breach', door: 'door_fort', boss: 'drowned_general', trash: ['ghost_soldier', 'ghost_bannerman'] },
  restaurant: { level: 1, entrance: 'gangway', door: 'door_restaurant', boss: 'madam_xu', trash: ['carp_waiter', 'carp_croupier', 'carp_bouncer'] },
  pagoda: { level: 9, entrance: 'pagoda_roof', door: 'door_pagoda', boss: 'abbot_of_wires', trash: ['pagoda_warden', 'wire_acolyte'] },
};
/** halls / decks / floors of trash before each dungeon boss */
const DUNGEON_TRASH = 15;

type Kill = Extract<ObjectiveDef, { type: 'kill' }>;
type Tally = { quest: number; trash: number; dungeon: number; grind: number };
interface Pack { quest: string; typeId: string; place: string; level?: number; elite?: boolean; left: number }
interface Row { id: string; rec: number; start: number; end: number; kills: number }

const killMatches = (o: { typeId?: string; archetype?: string }, typeId: string) =>
  (!o.typeId || o.typeId === typeId) && (!o.archetype || o.archetype === ENEMY.get(typeId)!.archetype);

class Bot {
  readonly rpg: Rpg;
  city = 5;
  /** interactables a WorldDirective has enabled, as the runtime learns it from 'world' events */
  readonly enabled = new Set<string>();
  readonly doorsOpened = new Set<string>();
  packs: Pack[] = [];
  happenings: string[] = [];
  readonly kills: Tally = { quest: 0, trash: 0, dungeon: 0, grind: 0 };
  mode: keyof Tally = 'quest';
  /** 'once' zones already spawned since the bot entered this level */
  private readonly onceSpent = new Set<string>();
  private readonly rng = seeded(1234);
  private dungeonRuns = 0;
  bossLevel = 0;
  readonly noTargets: string[] = [];
  /** xp earned by source: kill, main, side, bounty, happening */
  readonly xpBy: Record<string, number> = {};
  private xpFrom = 'other';

  constructor(seed: number) {
    this.rpg = new Rpg(c, null, seeded(seed), { storage: null });
    this.rpg.on((e) => this.onEvent(e));
    // events from the constructor fire before anyone listens: the runtime reads the directives instead
    for (const d of this.rpg.activeDirectives()) this.directive(d.quest, d.directive);
    this.rpg.dispatch({ type: 'level_entered', cityLevel: 5 }); // the Courier spawns on Nine Dragon Square
  }

  get s() {
    return this.rpg.state;
  }

  private onEvent(e: RpgEvent): void {
    if (e.type === 'world') this.directive(e.quest, e.directive);
    if (e.type === 'quest_done') this.xpFrom = QUEST.get(e.quest)!.kind;
    if (e.type === 'xp') this.xpBy[this.xpFrom] = (this.xpBy[this.xpFrom] ?? 0) + e.amount;
  }

  private directive(quest: string, w: WorldDirective): void {
    for (const id of w.enable ?? []) this.enabled.add(id);
    for (const sp of w.spawn ?? []) this.packs.push({ quest, typeId: sp.typeId, place: sp.place, level: sp.level, elite: sp.elite, left: sp.count });
    if (w.happening) this.happenings.push(w.happening);
  }

  // ------------------------------------------------------------------ moving

  private enter(level: number): void {
    this.city = level;
    this.onceSpent.clear();
    this.rpg.dispatch({ type: 'level_entered', cityLevel: level });
  }

  /** Walk the stairs level by level (a street fight on each level passed), or ride the Dragon Line. */
  goTo(level: number): void {
    if (level === this.city) return;
    if (this.s.abilities.dragonLine && this.s.docks.includes(level)) {
      this.attune();
      this.rpg.dispatch({ type: 'traversed', kind: 'dragonline', amount: 1 });
      this.enter(level);
      return;
    }
    const dir = level > this.city ? 1 : -1;
    for (let l = this.city + dir; ; l += dir) {
      this.enter(l);
      if (l === level) break;
      this.streetFight();
    }
    if (this.s.abilities.dragonLine) this.attune();
  }

  reach(place: string): void {
    this.goTo(levelOf(place));
    this.rpg.dispatch({ type: 'place_entered', place });
  }

  /** Use this level's dock: refused before the Dragon Line, attunes it after. */
  private attune(): void {
    const id = `dock_${this.city}`;
    this.rpg.dispatch({ type: 'place_entered', place: id });
    expect(this.rpg.interact(id), `attune ${id}`).toEqual({ ok: true });
    expect(this.s.docks).toContain(this.city);
  }

  // ------------------------------------------------------------------ fighting

  kill(typeId: string, city: number, place?: string, level?: number, elite?: boolean): void {
    expect(this.city, `fighting ${typeId} on level ${city}`).toBe(city);
    const spec = this.rpg.rollEnemy(typeId, level, { elite });
    this.xpFrom = 'kill';
    this.rpg.dispatch({ type: 'enemy_killed', spec, cityLevel: city, place, pos: ORIGIN, by: this.s.melee });
    this.kills[this.mode]++;
  }

  private pick(z: SpawnZoneDef): string {
    const total = z.types.reduce((a, t) => a + t.weight, 0);
    let r = this.rng() * total;
    for (const t of z.types) if ((r -= t.weight) <= 0) return t.typeId;
    return z.types[0].typeId;
  }

  /** One enemy from a spawn zone, the way the runtime rolls it (type by weight, level inside its band). */
  killFromZone(z: SpawnZoneDef): void {
    this.goTo(z.level);
    if (z.place !== 'streets') this.rpg.dispatch({ type: 'place_entered', place: z.place });
    if (z.once) {
      if (this.onceSpent.has(z.id)) {
        // a 'once' zone fills again the next time the level is loaded
        this.goTo(z.level === 9 ? 8 : z.level + 1);
        this.goTo(z.level);
      }
      this.onceSpent.add(z.id);
    }
    this.kill(this.pick(z), z.level, z.place === 'streets' ? undefined : z.place);
  }

  private streetFight(): void {
    const z = c.spawns.find((x) => x.level === this.city && x.place === 'streets');
    if (!z) return;
    const was = this.mode;
    if (this.mode === 'quest') this.mode = 'trash';
    this.kill(this.pick(z), z.level);
    this.mode = was;
  }

  /** Zones near the bot first, then the one most full of what we want. */
  private bestZone(zs: SpawnZoneDef[], share: (z: SpawnZoneDef) => number): SpawnZoneDef | undefined {
    return zs
      .map((z) => ({ z, d: Math.abs(z.level - this.city), w: share(z) }))
      .filter((x) => x.w > 0)
      .sort((a, b) => a.d - b.d || b.w - a.w || Number(!!a.z.once) - Number(!!b.z.once))[0]?.z;
  }

  private zoneForKill(o: Kill): SpawnZoneDef | undefined {
    const zs = c.spawns.filter((z) => (!o.place || z.place === o.place) && (o.cityLevel === undefined || z.level === o.cityLevel));
    return this.bestZone(zs, (z) => {
      const tot = z.types.reduce((a, t) => a + t.weight, 0);
      return z.types.filter((t) => killMatches(o, t.typeId)).reduce((a, t) => a + t.weight, 0) / tot;
    });
  }

  private zoneForItem(item: string): SpawnZoneDef | undefined {
    const drops = (typeId: string) => (LOOT.get(ENEMY.get(typeId)!.lootTable)?.rolls ?? []).find((r) => r.item === item)?.chance ?? 0;
    return this.bestZone(c.spawns, (z) => {
      const tot = z.types.reduce((a, t) => a + t.weight, 0);
      return z.types.reduce((a, t) => a + t.weight * drops(t.typeId), 0) / tot;
    });
  }

  /** Grind the best zone of the current level until the player reaches `level`. */
  grindTo(level: number): void {
    const zs = c.spawns.filter((z) => z.level === this.city && !z.once);
    const best = zs.sort((a, b) => Math.max(...b.types.map((t) => ENEMY.get(t.typeId)!.maxLevel)) - Math.max(...a.types.map((t) => ENEMY.get(t.typeId)!.maxLevel)))[0];
    expect(best, `nothing to grind on level ${this.city}`).toBeDefined();
    this.mode = 'grind';
    for (let guard = 0; this.s.level < level; guard++) {
      expect(guard, `grinding to ${level} on level ${this.city}`).toBeLessThan(3000);
      this.killFromZone(best);
    }
    this.mode = 'quest';
  }

  // ------------------------------------------------------------------ quests

  private on(id: string, step: number): boolean {
    const p = this.s.quests[id];
    return p?.state === 'active' && p.step === step;
  }

  private left(id: string, i: number, o: ObjectiveDef): number {
    return Math.max(0, Math.ceil(objectiveOf(o) - (this.s.quests[id].counts[i] ?? 0)));
  }

  interact(id: string): void {
    const it = THING.get(id)!;
    this.reach(it.place);
    if (it.locked) expect(this.enabled.has(id), `${id} is locked and no directive enabled it`).toBe(true);
    expect(this.rpg.canInteract(id), `can use ${id}`).toEqual({ ok: true });
    expect(this.rpg.interact(id), `use ${id}`).toEqual({ ok: true });
    if (it.kind === 'door') this.doorsOpened.add(id);
  }

  private talk(npc: string): void {
    this.reach(NPC.get(npc)!.place);
    this.rpg.dispatch({ type: 'npc_talked', npc });
  }

  private flushHappenings(): void {
    for (const id of this.happenings.splice(0)) {
      const h = c.happenings.find((x) => x.id === id)!;
      if (!h.levels.includes(this.city)) this.goTo(h.levels[0]);
      let goal = 0;
      for (const sp of h.spawn ?? []) {
        for (let k = 0; k < sp.count; k++) {
          this.kill(sp.typeId, this.city);
          if (h.goal?.type === 'kill' && killMatches(h.goal, sp.typeId)) goal++;
        }
      }
      this.xpFrom = 'happening';
      if (!h.goal || (h.goal.type === 'kill' && goal >= h.goal.count)) this.rpg.dispatch({ type: 'happening_cleared', id });
    }
  }

  /** Quest packs are relentless: they come at the Courier as soon as the step opens. */
  private flushPacks(quest: string): void {
    for (const p of this.packs.filter((x) => x.quest === quest)) {
      if (p.typeId === FINAL_BOSS) this.bossLevel = this.s.level;
      while (p.left > 0) {
        this.reach(p.place);
        p.left--;
        this.kill(p.typeId, levelOf(p.place), p.place, p.level, p.elite);
      }
    }
    this.packs = this.packs.filter((x) => x.left > 0);
  }

  private dungeon(quest: string, d: DungeonId): void {
    const D = DUNGEONS[d];
    expect(this.doorsOpened.has(D.door), `${quest}: ${D.door} opened before the ${d} run`).toBe(true);
    this.reach(D.entrance);
    this.mode = 'dungeon';
    for (let k = 0; k < DUNGEON_TRASH; k++) this.kill(D.trash[k % D.trash.length], D.level, d);
    this.mode = 'quest';
    // the runtime sends the boss kill and dungeon_cleared back to back; prove either order works
    const boss = () => this.kill(D.boss, D.level, d);
    const cleared = () => this.rpg.dispatch({ type: 'dungeon_cleared', dungeon: d });
    if (this.dungeonRuns++ % 2 === 0) { boss(); cleared(); } else { cleared(); boss(); }
  }

  private objective(id: string, step: number, i: number, o: ObjectiveDef): void {
    const q = QUEST.get(id)!;
    switch (o.type) {
      case 'talk': this.talk(o.npc); break;
      case 'reach': this.reach(o.place); break;
      case 'level': this.goTo(o.cityLevel); break;
      case 'interact': this.interact(o.target); break;
      case 'dungeon': this.dungeon(id, o.dungeon); break;
      case 'boss': {
        const d = q.steps[step].objectives.find((x) => x.type === 'dungeon');
        expect(d, `${id}: nothing spawns boss ${o.typeId}`).toBeDefined();
        break;
      }
      case 'kill':
        for (let guard = 0; this.on(id, step) && this.left(id, i, o) > 0; guard++) {
          expect(guard, `${id}: killing for "${o.text}"`).toBeLessThan(800);
          const z = this.zoneForKill(o);
          expect(z, `${id}: nothing to kill for "${o.text}"`).toBeDefined();
          this.killFromZone(z!);
        }
        break;
      case 'collect':
        for (let guard = 0; this.on(id, step) && this.left(id, i, o) > 0; guard++) {
          expect(guard, `${id}: farming ${o.item}`).toBeLessThan(800);
          const chest = c.interactables.find((x) => x.loot?.some((l) => l.itemId === o.item) && (!x.locked || this.enabled.has(x.id)) && this.rpg.canInteract(x.id).ok);
          if (chest) { this.interact(chest.id); continue; }
          const z = this.zoneForItem(o.item);
          expect(z, `${id}: no source for ${o.item}`).toBeDefined();
          this.killFromZone(z!);
        }
        break;
      case 'traverse': {
        const n = this.left(id, i, o);
        const ride = (amount: number) => this.rpg.dispatch({ type: 'traversed', kind: o.kind, amount });
        switch (o.kind) {
          case 'grapple':
            expect(this.s.abilities.grapple, `${id}: grapple without the hook`).toBe(true);
            for (let k = 0; k < n; k++) ride(1);
            break;
          case 'glide':
            expect(this.s.abilities.glide, `${id}: glide without the umbrella`).toBe(true);
            ride(Math.max(n, 20));
            break;
          case 'freefall': ride(Math.max(n, 40)); break;
          case 'rooftop': ride(Math.max(n, 12)); break;
          case 'monorail':
            this.reach('station_south');
            for (let k = 0; k < n; k++) ride(1);
            break;
          case 'cablecar': {
            if (this.city !== 4 && this.city !== 6) this.reach('cablecar_4');
            const to = this.city === 4 ? 6 : 4;
            this.rpg.dispatch({ type: 'place_entered', place: `cablecar_${this.city}` });
            ride(1);
            this.enter(to);
            this.rpg.dispatch({ type: 'place_entered', place: `cablecar_${to}` });
            break;
          }
          case 'dragonline': {
            expect(this.s.abilities.dragonLine, `${id}: Dragon Line without the ability`).toBe(true);
            this.attune();
            const to = this.s.docks.find((l) => l !== this.city);
            expect(to, `${id}: a second attuned dock to ride to`).toBeDefined();
            ride(1);
            this.enter(to!);
            break;
          }
          default: ride(Math.max(n, 1)); break;
        }
        break;
      }
    }
  }

  /** Plays an active quest step by step until it is done; fails on a step that cannot advance. */
  play(id: string): void {
    const q = QUEST.get(id)!;
    for (let guard = 0; this.s.quests[id]?.state === 'active'; guard++) {
      expect(guard, `${id} loops`).toBeLessThan(30);
      const step = this.s.quests[id].step;
      const before = JSON.stringify(this.s.quests[id]);
      const view = this.rpg.questViews('active').find((v) => v.id === id)!;
      const needsTarget = q.steps[step].objectives.some((o) => o.type !== 'traverse' && o.type !== 'level');
      if (needsTarget && view.targets.length === 0) this.noTargets.push(`${id}#${step}`);
      this.flushHappenings();
      this.flushPacks(id);
      q.steps[step].objectives.forEach((o, i) => {
        if (this.on(id, step) && this.left(id, i, o) > 0) this.objective(id, step, i, o);
      });
      if (this.on(id, step)) {
        const p = this.s.quests[id];
        const open = q.steps[step].objectives.filter((o, i) => (p.counts[i] ?? 0) < objectiveOf(o)).map((o) => o.text);
        expect(JSON.stringify(p) !== before || open.length === 0, `${id} step ${step} cannot advance: ${open.join('; ')}`).toBe(true);
      }
    }
    expect(this.s.quests[id]?.state, `${id} done`).toBe('done');
    this.packs = this.packs.filter((x) => x.quest !== id);
  }

  private findAccept(npc: string, quest: string): DialogueAction | undefined {
    const seen = new Set<string>();
    const queue = [this.rpg.dialogueRoot(npc)];
    while (queue.length) {
      const node = queue.shift();
      if (!node || seen.has(node.id)) continue;
      seen.add(node.id);
      for (const ch of node.choices ?? []) {
        if (ch.action?.type === 'accept' && ch.action.quest === quest) return ch.action;
        if (ch.next) queue.push(this.rpg.dialogueNode(npc, ch.next));
      }
    }
    return undefined;
  }

  /** Takes a side quest from its giver's dialogue, or a bounty from the wall. */
  accept(id: string): void {
    const q = QUEST.get(id)!;
    expect(this.s.quests[id]?.state, `${id} offered`).toBe('available');
    if (q.kind === 'bounty') {
      this.reach('bounty_wall');
      expect(this.rpg.interact('bounty_board')).toEqual({ ok: true });
      expect(this.rpg.bountyBoard().map((v) => v.id), `${id} on the wall`).toContain(id);
      expect(this.rpg.acceptQuest(id)).toBe(true);
    } else {
      this.talk(q.giver!);
      expect(this.rpg.questsFromNpc(q.giver!).available.map((x) => x.id), `${q.giver} offers ${id}`).toContain(id);
      const a = this.findAccept(q.giver!, id);
      expect(a, `${q.giver} has an accept choice for ${id}`).toBeDefined();
      this.rpg.doDialogueAction(q.giver!, a!);
    }
    expect(this.s.quests[id]?.state, `${id} accepted`).toBe('active');
  }

  totalKills(): number {
    return this.kills.quest + this.kills.trash + this.kills.dungeon + this.kills.grind;
  }
}

/**
 * Side quests and bounties the player takes on the way: offered, not above the player, and not
 * ahead of the story (at most one level past the main quest just finished).
 */
function ready(bot: Bot, q: QuestDef, storyLevel: number): boolean {
  return bot.s.quests[q.id]?.state === 'available' && (q.minLevel ?? 0) <= bot.s.level && q.level <= Math.min(bot.s.level, storyLevel) + 1;
}

interface Run { bot: Bot; rows: Row[]; sideDone: string[] }

/**
 * The main line in order. After each main quest the bot does the chosen side quests and bounties it is
 * ready for. Before a main quest it grinds only if it is more than `grindGap` levels under it.
 */
function playthrough(seed: number, chosen: (q: QuestDef) => boolean, grindGap: number): Run {
  const bot = new Bot(seed);
  const rows: Row[] = [];
  const sideDone: string[] = [];
  const extras = c.quests.filter((q) => q.kind !== 'main' && chosen(q)).sort((a, b) => a.level - b.level);
  const doExtras = (storyLevel: number) => {
    for (let again = true; again; ) {
      again = false;
      for (const q of extras) {
        if (!ready(bot, q, storyLevel) || sideDone.includes(q.id)) continue;
        bot.accept(q.id);
        bot.play(q.id);
        sideDone.push(q.id);
        again = true;
      }
    }
  };
  c.mainOrder.forEach((id, i) => {
    const q = QUEST.get(id)!;
    expect(bot.s.quests[id]?.state, `${id} starts by itself after ${c.mainOrder[i - 1] ?? 'a new game'}`).toBe('active');
    if (bot.s.level < q.level - grindGap) bot.grindTo(q.level - grindGap);
    const start = bot.s.level;
    const k0 = bot.totalKills();
    bot.play(id);
    rows.push({ id, rec: q.level, start, end: bot.s.level, kills: bot.totalKills() - k0 });
    const next = c.mainOrder[i + 1];
    if (next) {
      expect(bot.s.quests[next]?.state, `${next} active after ${id}`).toBe('active');
      expect(bot.rpg.tracked()?.id, `tracking ${next}`).toBe(next);
      doExtras(q.level);
    }
  });
  return { bot, rows, sideDone };
}

function table(run: Run): string {
  const { bot, rows } = run;
  const out = ['quest              rec  start  end  diff  kills'];
  for (const r of rows) {
    const d = r.start - r.rec;
    out.push(`${r.id.padEnd(18)} ${String(r.rec).padStart(3)}  ${String(r.start).padStart(5)}  ${String(r.end).padStart(3)}  ${(d > 0 ? '+' : '') + d}`.padEnd(41) + String(r.kills).padStart(5));
  }
  const k = bot.kills;
  out.push(`final boss at level ${bot.bossLevel}; end level ${bot.s.level}; ${run.sideDone.length} side/bounties`);
  out.push(`kills ${bot.totalKills()}: quest ${k.quest}, street ${k.trash}, dungeon ${k.dungeon}, grind ${k.grind}`);
  const xpTotal = Object.values(bot.xpBy).reduce((a, b) => a + b, 0);
  out.push(`xp ${xpTotal}: ${Object.entries(bot.xpBy).map(([k2, v]) => `${k2} ${Math.round((100 * v) / xpTotal)}%`).join(', ')}`);
  return out.join('\n');
}

describe('playthrough', () => {
  it('main line plus about a third of the side quests and bounties lands the final boss at 19-20', () => {
    // every third side quest / bounty by level, among those the main line can reach before the final boss
    const pool = c.quests.filter((q) => q.kind !== 'main' && !(q.requires ?? []).includes(FINAL)).sort((a, b) => a.level - b.level || a.id.localeCompare(b.id));
    const third = new Set(pool.filter((_, i) => i % 3 === 1).map((q) => q.id));
    const run = playthrough(5, (q) => third.has(q.id), 2);
    console.log(`main line + ${third.size}/${pool.length} side quests and bounties\n${table(run)}`);
    expect(run.bot.noTargets, 'steps with nothing for the compass').toEqual([]);
    expect(run.sideDone.sort()).toEqual([...third].sort());
    expect(run.bot.kills.grind, 'no grinding needed').toBe(0);
    expect(run.bot.bossLevel).toBeGreaterThanOrEqual(19);
    expect(run.bot.bossLevel).toBeLessThanOrEqual(20);
    // never walled off: at most two levels under any main quest when it starts
    for (const r of run.rows) if (r.id !== FINAL) expect(r.start - r.rec, `${r.id} start level`).toBeGreaterThanOrEqual(-2);
    expect(run.bot.s.abilities).toEqual({ grapple: true, glide: true, dragonLine: true });
    expect(run.bot.s.docks.length).toBeGreaterThanOrEqual(5);
  });

  it('every side quest and bounty can be finished once its requirements are met', () => {
    const run = playthrough(8, () => true, 2);
    const bot = run.bot;
    // the endgame: what needs level 20 and the final boss down
    const rest = c.quests.filter((q) => q.kind !== 'main' && bot.s.quests[q.id]?.state !== 'done');
    for (const q of rest) {
      if (bot.s.level < (q.minLevel ?? 0)) { bot.goTo(9); bot.grindTo(q.minLevel!); }
      bot.accept(q.id);
      bot.play(q.id);
      run.sideDone.push(q.id);
    }
    console.log(`completionist\n${table(run)}`);
    const notDone = c.quests.filter((q) => bot.s.quests[q.id]?.state !== 'done').map((q) => q.id);
    expect(notDone).toEqual([]);
    expect(bot.noTargets, 'steps with nothing for the compass').toEqual([]);
    expect(bot.s.bountiesDone.length).toBe(c.quests.filter((q) => q.kind === 'bounty').length);
  });
});

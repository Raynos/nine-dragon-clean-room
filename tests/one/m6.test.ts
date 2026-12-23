// Mission 6 with nobody looking: its real beats, places, story file and rules, played by the kit's own bots. What the lead asked for by name is measured here:
// the forty seconds nobody gets round, the stair and the cart each by itself, and the count that ends at 611.
import * as THREE from 'three/webgpu';
import { describe, expect, it } from 'vitest';
import { alone } from '../../pages/one/alone';
import type { Beat, Cue, Game, Playing } from '../../pages/one/types';
import { Fight } from '../../src/combat/fight';
import type { Vec } from '../../src/core/hook';
import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import { angDiff } from '../../src/core/rng';
import { DuelBot } from '../../src/duel/bots';
import type { Nav } from '../../src/foes/nav';
import { Carrier } from '../../src/kit/carry';
import { EXCHANGE } from '../../src/kit/exchange';
import { Faller, type House } from '../../src/kit/bouts/house';
import { Keeper, type Step } from '../../src/kit/bouts/stands';
import { KitPad } from '../../src/kit/pad';
import { rooms, type Theatre } from '../../src/kit/rooms/seats';
import { Ways } from '../../src/kit/ways';
import { M } from '../../src/metrics';
import { answer } from '../../src/mmo/hud/target';
import { mission } from '../../src/one/m6';
import { M6 } from '../../src/one/m6/beats';
import { dress, LAMPS, worn } from '../../src/one/m6/dress';
import { Fall, POCKET, Tally } from '../../src/one/m6/fall';
import { BLOCK, CLIMB, HOIST, HOLE, POLE, RUBBLE, street } from '../../src/one/m6/ground';
import { CART, Roof, ROOF } from '../../src/one/m6/roof';
import { Run } from '../../src/one/run';
import { City, Visit } from '../../src/zone/visit';

type Ways2 = { stair?: 'leaves' | 'stays' | 'draws'; cart?: 'strikes' | 'lifts' | 'nothing'; exchange?: string; table?: 'leaves'; theatre?: 'stands' };
/** a place's game as the page has it, without a picture (pages/one/game.ts) */
class Bare {
  readonly scene = new THREE.Scene(); readonly camera = new THREE.PerspectiveCamera(); readonly extras = new Set<never>(); readonly him = undefined; readonly pad = new KitPad(); look = { yaw: 0, pitch: -0.1 }; armed = true; line = null; zhen = undefined;
  readonly cam = { yaw: 0, pitch: 0, cut() {}, shot: {} }; moves: (() => void) | null = null; aboard: (() => boolean) | null = null; readonly log: string[] = [];
  private constructor(readonly id: string, readonly marks: Game['marks'], readonly hero: Carrier, readonly fight: Fight, private readonly visit: Visit) {}
  static async open(id: string, visit: Visit): Promise<Bare> {
    const is = mission.places[id]; if (!('build' in is)) throw new Error(id); const p = await is.build({ gone: 0, speed: 0, to: 0 }), phys = await Physics.create(), start = p.marks.start, spawn = { ...start.at };
    const place = new Place(phys, { solids: p.ground.solids, anchors: p.ground.anchors ?? [], updrafts: [], labels: [], spawn }), hero = new Carrier(place, spawn, start.facing, p.ground.catches), ways = new Ways(phys); hero.umbrella = false; ways.look(p.box);
    let g!: Bare; const fight = new Fight({ place, hero, level: 1, seed: `m6 ${id}`, nav: ways as Nav, moved: () => g.moves?.(), aboard: () => !!g.aboard?.() });
    hero.vital = { get hp() { return fight.fighter.hp; }, set hp(v: number) { fight.fighter.hp = v; }, get max() { return fight.fighter.maxHp; } } as Carrier['vital']; fight.fighter.drawn = 'melee';
    return (g = new Bare(id, p.marks, hero, fight, visit));
  }
  get hand(): KitPad { return this.pad; }
  put(m: string | { at: Vec; facing: number }): void { const to = typeof m === 'string' ? this.marks[m] : m; if (!to) throw new Error(`no mark ${String(m)}`); if (this.fight.fighter.down) this.fight.fighter.revive(); this.hero.teleport(to.at, to.facing); this.look.yaw = to.facing + Math.PI; }
  clean(): void { for (const f of [...this.fight.foes]) this.fight.remove(f); this.fight.revive({ ...this.hero.pos }); this.fight.fighter.revive(); }
  talk(id: string): Playing { this.log.push(`talk ${id}`); let t = 0; return { hands: 'none', tick: (dt) => ((t += dt) > 0.5 ? 'done' : 'on'), stop() {} }; }
  cue(n: string): void { this.log.push(`cue ${n}`); } sound(): void {} says(): () => void { return () => undefined; } show(): boolean { return false; } wears(): void {}
  mark(name: string, option: string): boolean { this.log.push(`mark ${name} ${option}`); return this.visit.quests.mark('m6', name, option); }
  chose(name: string): string | null { return this.visit.quests.chose('m6', name); }
  stop(): void {}
}

const flat = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.z - b.z);
/** the buttons for one beat */
function player(id: string, g: Bare, p: Playing, how: Ways2): () => void {
  const { pad, hero, fight, look } = g, face = (to: Vec): void => { look.yaw = Math.atan2(to.x - hero.pos.x, to.z - hero.pos.z) + Math.PI; }, go = (x: number, z: number, hard = 1): number => { pad.now += 0; return pad.to(hero.pos, x, z, look, hard); }, rest = (): void => { pad.move.x = pad.move.y = 0; };
  let hookT = 0, bot: { think(): void; hand: KitPad; look: { yaw: number; pitch: number } } | null = null, cutT = 0;
  const lend = (b: { think(): void; hand: unknown; look: { yaw: number; pitch: number } }): void => { b.think(); g.use = b.hand as KitPad; g.look = b.look; };
  const climb = (): void => {
    rest(); hookT -= M.tick; const h = hero.pos, next = CLIMB.find((c) => c.y > h.y + 1); if (!next || hero.st === 'zip') return; const at = { x: next.x, y: next.y + (next.y === 0 ? 1.1 : 1.5), z: 8 + (next.y === 0 ? 0.1 : POLE) };
    if (h.y < -48 && h.z < 11.5) { go(h.x, 13); return; } if (h.y < -48 && h.z > 15) { go(0, 13); return; }
    face(at); look.pitch = Math.atan2(at.y - hero.eye.y, flat(at, h)); if (hero.hook && Math.hypot(hero.hook.x - at.x, hero.hook.y - at.y, hero.hook.z - at.z) < 0.4 && hookT <= 0) { pad.tap('grapple'); hookT = 0.6; }
  };
  return () => {
    // (the eyes of the player who was lent to him last go with his hands)
    g.use = null; g.look = look; pad.now += M.tick; cutT -= M.tick;
    switch (id) {
      case 'door': { rest(); const d = g.marks.door.at; face(d); go(d.x, d.z); return; }
      case 'race': case 'wall': climb(); return;
      case 'platform': rest(); go(HOIST.x, HOIST.z); p.use?.()?.press(); return;
      case 'exchange': { const { step } = p as Playing & { step: Step | null }; if (step) { bot ??= new Keeper(step, { fight, hero, place: fight.place }, how.exchange ?? 'well') as never; lend(bot!); } return; }
      case 'free': {
        rest(); const roof = Roof.of(g as unknown as Game, false); if (roof.up.length) { const f = roof.up[0]; face(f.pos); const left = Math.min(9, ...fight.director.tells.filter((t) => !t.struck && !t.cancelled).map((t) => t.strikeAt - fight.time)); if (left < 0.3) { pad.tap('parry'); return; } if (flat(f.pos, hero.pos) > 2) go(f.pos.x, f.pos.z); else if (cutT <= 0 && left > 0.7) { pad.tap('attack'); cutT = 0.35; } return; }
        if (how.stair === 'stays') { if (flat(hero.pos, { x: 0, y: 0, z: 0 }) > 0.4) go(0, 0, 0.5); return; }
        if (how.stair === 'draws') { if (roof.mode === 'works') { const f = roof.one.foe; face(f.pos); if (flat(f.pos, hero.pos) > 2.4) go(f.pos.x, f.pos.z); else { pad.tap('attack'); } return; } bot ??= new DuelBot(fight, roof.one.foe, 'learns', 3) as never; lend(bot!); return; }
        if (hero.pos.z < 2.4 && Math.abs(hero.pos.x) < 1) { go(0, 3); return; } if (flat(hero.pos, { x: 7, y: 0, z: 6 }) > 0.5) go(7, 6); return;
      }
      case 'cart': {
        rest(); const { foe } = Roof.of(g as unknown as Game, false).one; if (how.cart === 'strikes') { face(foe.pos); if (flat(foe.pos, hero.pos) > 1.45) go(foe.pos.x, foe.pos.z); else if (cutT <= 0) { pad.tap('attack'); cutT = 0.5; } return; }
        if (how.cart === 'lifts') { const to = { x: CART.at.x + CART.long + 0.9, y: 0, z: CART.at.z }; if (flat(to, hero.pos) > 0.5) go(to.x, to.z); p.use?.()?.press(); } return;
      }
      case 'open-room': case 'well': case 'corridor': case 'one-stair': case 'old-floors': { const { house } = Fall.of(g as unknown as Game, id, false); bot ??= new Faller(house as House, { fight, hero, place: fight.place }, 'well') as never; if (how.table && (house as House).part === 'table') { rest(); return; } lend(bot!); return; }
      case 'theatre': { const { theatre } = p as Playing & { theatre: Theatre }; if (how.theatre) { rest(); if (hero.pos.z > -2.5) go(0.85, -4); return; } const b = (theBots.get(theatre) ?? theBots.set(theatre, rooms[0].bot(theatre, hero, 'well')).get(theatre))!; b.pad.now += M.tick; b.think(look); g.use = b.pad; return; }
      case 'another-hand': rest(); go(5.4, 15.6); return;
      default: rest();
    }
  };
}
const theBots = new WeakMap<Theatre, ReturnType<(typeof rooms)[0]['bot']>>();
interface Bare { use: KitPad | null }
const NONE = new KitPad();
Object.defineProperty(Bare.prototype, 'hand', { get(this: Bare) { return this.use ?? this.pad; } });

/** the whole of it, or a part, on the real runner. `times`: how long each beat took (s) */
async function plays(how: Ways2, o: { at?: string; until?: string; secs?: number; /** and no further than this */ enough?: () => boolean; stuck?: number; each?: (g: Bare, id: string, p: Playing, t: number) => void } = {}) {
  const visit = new Visit(new City(null), null); const times: Record<string, number> = {}, counts: number[] = [], lost: string[] = []; let on: { id: string; g: Bare; p: Playing; act: () => void; t: number } | null = null; const all: Bare[] = [];
  const starts = Object.fromEntries(mission.beats.map((b) => [b.id, async (c: { place: Bare; fresh: boolean; tries: number }) => { const g = c.place; if (c.fresh) g.clean(); const p = await (mission.starts[b.id] as Beat)({ ...c, game: g } as unknown as Cue); on = { id: b.id, g, p, act: player(b.id, g, p, how), t: 0 }; const tick = p.tick.bind(p); return Object.assign(p, { tick: (dt: number) => { const is = tick(dt); return is === 'on' && g.fight.fighter.down && !g.hero.dead ? 'lost' as const : is; } }); }]));
  const run = new Run('m6', M6, { visit, starts: starts as never, places: Object.fromEntries(Object.keys(mission.places).map((id) => [id, async () => { const g = await Bare.open(id, visit); g.fight.fighter.grow(6, 2); all.push(g); return g as never; }])) });
  run.on((e) => { if (e.type === 'broken') throw e.error; if (e.type === 'lost') lost.push(e.id); });
  run.begin(o.at); let t = 0;
  let net = { id: '', left: alone(false) };
  for (; t < (o.secs ?? 900) && !run.over && run.beat.id !== o.until && !o.enough?.(); t += M.tick) {
    if (run.phase !== 'on') { await new Promise((r) => setTimeout(r)); run.tick(M.tick); continue; }
    const now = on!, { g, p } = now; now.act(); g.fight.shield = (p.hands ?? 'all') !== 'all'; g.fight.tick((p.hands ?? 'all') === 'none' ? NONE : g.hand, g.look); for (const e of [...g.extras] as { tick?(dt: number): void }[]) e.tick?.(M.tick);
    now.t += M.tick; times[now.id] = now.t; o.each?.(g, now.id, p, now.t); const c = (p as { count?: string }).count; if (c && counts.at(-1) !== Number(c)) counts.push(Number(c)); run.tick(M.tick);
    // (the page begins a beat again when its last men have been out of his reach for too long: that must never be why)
    if (now.id !== net.id) net = { id: now.id, left: alone(false) }; if (net.left(M.tick, g.hero.pos, g.fight.foes)) throw new Error(`${now.id}: left alone with a man he cannot reach`);
    if (now.t > (o.stuck ?? 230) || (process.env.TELL && Math.floor(now.t * 60) % 60 === 0)) { const h = g.hero.pos; console.log(`${now.id} ${now.t.toFixed(0)} at ${h.x.toFixed(1)}, ${h.y.toFixed(1)}, ${h.z.toFixed(1)} ${g.hero.st} hook ${JSON.stringify(g.hero.hook && { x: g.hero.hook.x, y: g.hero.hook.y, z: g.hero.hook.z })} hp ${Math.round(g.fight.fighter.hp)} foes ${g.fight.foes.map((f) => `${f.pos.x.toFixed(1)},${f.pos.y.toFixed(1)},${f.pos.z.toFixed(1)}:${Math.round(f.hp)}`).join(' ')} ${now.id in { 'open-room': 1, well: 1, corridor: 1, 'one-stair': 1, 'old-floors': 1 } ? Fall.of(g as unknown as Game, now.id as 'well', false).house.part : ''}`); if (now.t > (o.stuck ?? 230)) break; }
  }
  return { run, visit, times, counts, lost, t, all: () => visit.counter.of('all'), log: all.flatMap((g) => g.log), on: () => on };
}

describe('One More Cut', () => {
  it('has a beat for every step of the story, in its order', () => { expect(M6.flatMap((b) => ('step' in b ? [b.step] : []))).toEqual(['home', 'race', 'platform', 'eat', 'roof', 'exchange', 'one-try', 'one-more-cut', 'open-room', 'well', 'corridor', 'one-stair', 'old-floors', 'theatre', 'another-hand']); });
  for (const [stair, cart, marks, from] of [['leaves', 'lifts', ['clear', 'lifted'], 578], ['draws', 'strikes', ['blocked', 'cut'], 566]] as const) it(`from the door to the street, and he ${stair} and ${cart}`, { timeout: 600_000 }, async () => {
    const r = await plays({ stair, cart }, { stuck: Number(process.env.STUCK ?? 240) }); console.log(stair, cart, r.run.beat.id, r.run.phase, Object.entries(r.times).map(([k, v]) => `${k} ${v.toFixed(0)}`).join(', '), 'lost', r.lost.join() || 'none', 'all', Math.round(r.t));
    expect(r.run.over).toBe(true); expect(r.visit.quests.done('m6')).toBe(true); expect(r.log).toContain(`mark stair ${marks[0]}`); expect(r.log).toContain(`mark cart ${marks[1]}`);
    expect(r.counts[0]).toBe(from); expect(r.counts).toContain(582); expect(r.counts).toContain(608); expect(r.counts.at(-1)).toBe(611); expect(r.all()).toBe(611); expect(r.counts.every((n, i) => !i || n === r.counts[i - 1] + 1)).toBe(true);
  });
  it('begins on the terrace of the city, goes up the wall, and comes back to the terrace for supper', { timeout: 100_000 }, async () => {
    const at: string[] = [], r = await plays({}, { until: 'wall', secs: 120, each: (g, id) => { const s = `${id} ${g.id}`; if (!at.includes(s)) at.push(s); if (g.id === 'terrace') expect(g.hero.pos.y).toBeGreaterThan(191.9); } }); expect(r.run.beat.id).toBe('wall'); expect(r.lost).toEqual([]);
    expect(at).toEqual(['door terrace', 'race block', 'platform block', 'last-scene block', 'his-play terrace', 'supper terrace']); expect(r.times.door, 'a short walk to the door').toBeLessThan(8);
  });
  it('every beat in which he has to go somewhere says where', { timeout: 60_000 }, async () => {
    for (const id of ['door', 'race', 'platform', 'wall', 'another-hand'] as const) { let at: Vec | null | undefined; await plays({}, { at: id, secs: 0.2, each: (_g, on, p) => { if (on === id) at ??= (p as Playing & { to?: Vec | null }).to; } }); expect(at, id).toBeTruthy(); }
  });
  it('up the wall the marker goes from pole to pole and to the roof last, and down the old stair from turn to turn until he is at the beam', { timeout: 100_000 }, async () => {
    const up: number[] = [], down: number[] = []; let there = false;
    await plays({}, { at: 'race', until: 'platform', secs: 90, each: (_g, id, p) => { const { to } = p as Playing & { to?: Vec | null }; if (id === 'race' && to && up.at(-1) !== to.y) up.push(to.y); } });
    expect(up.slice(0, 6)).toEqual([...CLIMB.slice(0, -1).map((c) => c.y + 1.5), 1.1]);
    await plays({}, { at: 'old-floors', until: 'theatre', secs: 90, enough: () => there, each: (g, id, p) => { const { todo } = p as Playing & { todo?: { text: string; at?: Vec } | null }; if (id !== 'old-floors' || todo?.text !== 'Stop the beam') { there = down.length > 0; return; } const { y } = todo.at!; if (!down.length || Math.abs(down.at(-1)! - y) > 1) down.push(y); expect(y).toBeLessThan(g.hero.pos.y + 1.5); } });
    expect(down).toHaveLength(3); expect(down[0]).toBeGreaterThan(down[1]!); expect(down[1]).toBeGreaterThan(down[2]!);
  });
  it('whoever leaps off the roof beside the platform is back on it, and whoever Zhen has drawn out of the doorway is taken back to it', { timeout: 100_000 }, async () => {
    let leapt = false, low = 0; const r = await plays({}, { at: 'platform', until: 'last-scene', secs: 30, each: (g, id) => { if (id !== 'platform') return; if (!leapt) { leapt = true; g.hero.teleport({ x: 0.6, y: 0.5, z: BLOCK.front + 6 }, 0); } low = Math.min(low, g.hero.pos.y); } });
    expect(r.run.beat.id).toBe('last-scene'); expect(low).toBeLessThan(-10); expect(low).toBeGreaterThan(-20);
    // (nobody at the keys: without help he stood four metres before her for good)
    let out = 0, back = 0; await plays({ exchange: 'idle' }, { at: 'exchange', secs: 40, enough: () => back > 0, each: (g, _id, p) => { const { step } = p as unknown as { step: Step | null }, { hero } = g; if (!step || step.her.mind.t < 1) return; if (!out) { out = 0.001; hero.teleport({ x: 0.3, y: 0.05, z: 2.8 }, 0); return; } out += M.tick; if (step.stand.held && Math.hypot(hero.pos.x, hero.pos.z) < 0.6) back = out; } });
    expect(back).toBeGreaterThan(0.6); expect(back).toBeLessThan(4);
  });
  it('whoever leaves the table alone is told how long it has, gets a second chance at the edge, and hears why he lost it', { timeout: 100_000 }, async () => {
    const said: string[] = [], shares: number[] = []; let secs = 0, black: unknown = null;
    await plays({ table: 'leaves' }, { at: 'open-room', until: 'one-stair', secs: 150, enough: () => black !== null, each: (_g, _id, p) => { const q = p as Playing & { todo?: { text: string; share?: number } | null; black?: string | true }; if (typeof q.black === 'string') black = q.black; if (black) return; if (q.todo?.text.includes('table')) { secs += M.tick; said.push(q.todo.text); shares.push(q.todo.share!); } } });
    expect(said[0]).toBe('Hold the table: 0:33'); expect(said).toContain('Last chance, hold the table: 0:20'); expect(black).toBe('The table slid over the edge'); expect(secs).toBeGreaterThan(50);
    // (the bar runs out, is full once more, and runs out again)
    expect(shares[0]).toBeGreaterThan(0.95); expect(shares.filter((v, i) => i > 0 && v > shares[i - 1]! + 0.5)).toHaveLength(1); expect(shares.at(-1)).toBeLessThan(0.05);
  });
  it('in the well it names the hook, the marker goes from rail to rail, and the button stands there when the rail is in his sights', { timeout: 100_000 }, async () => {
    const rails: number[] = [], hooks = new Set<number>(); let past = false, left = 0;
    await plays({}, { at: 'open-room', until: 'one-stair', secs: 150, enough: () => past, each: (g, id, p) => {
      const { todo, prompt } = p as Playing & { todo?: { text: string; at?: Vec } | null; prompt?: { press: string } | null }, { part } = Fall.of(g as unknown as Game, id as 'well', false).house; if (part === 'doors') { past = true; left = g.fight.foes.filter((f) => f.alive && f.yielded).length; }
      if (todo?.text !== 'Hook the landing rail') return; const y = +todo.at!.y.toFixed(1); if (rails.at(-1) !== y) rails.push(y); if (prompt?.press === 'grapple') hooks.add(y);
    } });
    expect(rails).toEqual([45.5, 42.7, 39.9]); expect([...hooks]).toEqual(rails); expect(left).toBe(0);
    // (and whoever hangs by his hands over the corridor after the last one is told how to let go)
    let said: unknown = null; await plays({}, { at: 'well', until: 'corridor', secs: 60, enough: () => said !== null, each: (g, id, p) => { const q = p as Playing & { prompt?: { press: string; text: string } | null; todo?: { text: string } | null }; if (q.todo?.text !== 'Drop to the corridor') return; const { st } = g.hero; Object.defineProperty(g.hero, 'st', { value: 'hang', configurable: true, writable: true }); const { prompt } = q; Object.defineProperty(g.hero, 'st', { value: st, configurable: true, writable: true }); said = prompt; void id; } });
    expect(said).toEqual({ press: 'dodge', text: 'Let go' });
  });
  it('a blow close to a boarded door goes against the boards, though he looks away from it', { timeout: 100_000 }, async () => {
    let open = 0, away = 0; await plays({}, { at: 'corridor', until: 'one-stair', secs: 60, enough: () => open > 0, each: (g, id, p) => {
      const { todo } = p as Playing & { todo?: { text: string; at?: Vec } | null }, h = Fall.of(g as unknown as Game, id as 'corridor', false).house, { pos } = g.hero; open = h.jams.filter((j) => j.section === 'hall' && j.open).length;
      if (todo?.text === 'Cut the boards off the door' && Math.hypot(todo.at!.x - pos.x, todo.at!.z - pos.z) < 2.2) { g.hero.facing = Math.atan2(pos.x - todo.at!.x, pos.z - todo.at!.z); away++; }
    } });
    expect(away).toBeGreaterThan(0); expect(open).toBe(1);
  });
  it('in the theatre the goal counts the seconds and the blows, and the black says which of them it was', { timeout: 60_000 }, async () => {
    // (whoever stands on the aisle is hit three times; whoever nothing hits runs out of time)
    for (const [spared, says] of [[false, 'The seats hit him three times'], [true, 'The bar gave way']] as const) {
      const said: string[] = []; let black: unknown = null, first = 0;
      await plays({ theatre: 'stands' }, { at: 'theatre', secs: 60, enough: () => black !== null, each: (_g, _id, p) => { const q = p as Playing & { theatre: Theatre; todo: { text: string; share: number }; black?: string }; if (spared) q.theatre.seats.list.length = 0; if (q.black) black = q.black; else { said.push(q.todo.text); first ||= q.todo.share; } } });
      expect(black).toBe(says); expect(first).toBe(1); expect(said[0]).toBe('Get out: 0:34  ●●●'); expect(said.at(-1)).toContain(spared ? '0:01  ●●●' : '●○○');
    }
  });
  interface In { folds: Set<number>; trailed: boolean; tabled: boolean; peng: boolean; floor: number; part: string; cable: { state: string }; beam: object | null; beamT: number; jams: { open: boolean; section: string }[]; apart: { section(id: string): { moving: boolean } } }
  const free: Record<string, (h: In) => boolean> = { fight: () => false, table: (h) => h.tabled && h.jams[0].open, doors: (h) => h.jams.every((j) => j.open), dust: (h) => h.floor < 0 || h.folds.has(h.floor), peng: (h) => h.peng, cable: (h) => h.floor !== 4 || h.cable.state === 'off', stair: (h) => h.trailed, old: (h) => !h.beam || h.beamT >= 1 };
  const goals = async (at: string, until: string): Promise<string[]> => { const said: string[] = []; await plays({}, { at, until, secs: 170, each: (g, id, p) => {
      const { todo, to, black } = p as Playing & { todo?: { text: string; at?: Vec } | null; to?: Vec | null; black?: unknown }, text = todo?.text.replace(/: \d:\d\d$/, '') ?? 'down', fall = Fall.of(g as unknown as Game, id as 'well', false), h = fall.house as unknown as In; if (black) return;
      if (said.at(-1) !== text) said.push(text); if (todo) expect(to ?? undefined).toEqual(todo.at); else if (!(free[h.part]?.(h) ?? true)) throw new Error(`${h.part}: the way out is shown, and it is shut`);
    } }); return said; };
  // (two halves: each stays under two minutes)
  it('no beat of the falling house shows the way out while something is still to be done there: down to the corridor\'s end', { timeout: 120_000 }, async () => {
    // (the stair was clear: nobody is behind the room's own door)
    expect((await goals('open-room', 'well')).slice(0, 3)).toEqual(['Beat the guards', 'Hold the table', 'down']);
    const hall = await goals('corridor', 'one-stair'); for (const t of ['Cut the boards off the door', 'Go into the dust', 'Beat the guards', 'Let them out first', 'Pick up Mrs Peng', 'Hit the switch past the cable']) expect(hall).toContain(t);
  });
  it('and from the only stair to the street', { timeout: 120_000 }, async () => { expect(await goals('one-stair', 'old-floors')).toContain('More are coming'); expect(await goals('old-floors', 'theatre')).toContain('Stop the beam'); });
  it('the sign over her long thrust says to hold the blade up, for no tap of parry stops it', { timeout: 100_000 }, async () => {
    const said = new Set<string>(); await plays({ exchange: 'well' }, { at: 'exchange', until: 'free', secs: 60, each: ({ fight }) => { for (const { attack: a, foe } of fight.director.tells) if (a.id === 'cut' || a.id === 'long') said.add(`${a.id}: ${answer(fight, a, foe)?.[1]}`); } });
    expect([...said].sort()).toEqual(['cut: Parry', 'long: Hold']);
  });
  it('the exchange takes its forty seconds, whatever he does', { timeout: 300_000 }, async () => {
    // (whoever never stops a blow is not let through, however long he cuts: he begins it again, on the same step)
    for (const exchange of ['well', 'mashes']) { let most = 0; const r = await plays({ exchange }, { at: 'exchange', until: 'free', secs: 150, each: (g) => { most = Math.max(most, Math.hypot(g.hero.pos.x, g.hero.pos.z)); } }); expect(r.run.beat.id, exchange).toBe(exchange === 'well' ? 'free' : 'exchange'); if (exchange === 'well') expect(r.times.exchange - ROOF.asks).toBeGreaterThanOrEqual(EXCHANGE.lasts - 0.1); expect(most, 'he stays on the step').toBeLessThan(2.2); }
  });
  it('keeps the stair and the cart apart: all four of them are there', { timeout: 600_000 }, async () => {
    const seen: string[] = []; for (const stair of ['leaves', 'stays'] as const) for (const cart of ['strikes', 'lifts'] as const) { const r = await plays({ stair, cart }, { at: 'free', until: 'c7', secs: 260 }); expect(r.run.beat.id, `${stair} ${cart}`).toBe('c7'); seen.push(r.log.filter((l) => l.startsWith('mark')).join()); expect(r.all()).toBe(stair === 'leaves' ? 578 : 566); }
    expect(seen).toEqual(['mark stair clear,mark cart cut', 'mark stair clear,mark cart lifted', 'mark stair blocked,mark cart cut', 'mark stair blocked,mark cart lifted']);
  });
  it('eight seconds of nothing count as lifted, and she asks him first', { timeout: 100_000 }, async () => { const r = await plays({ cart: 'nothing' }, { at: 'cart', until: 'c7', secs: 40 }); expect(r.log.filter((l) => /does-nothing|mark cart|takes/.test(l))).toEqual(['cue does-nothing', 'mark cart lifted', 'cue takes-the-cart']); expect(r.times.cart).toBeGreaterThan(CART.waits); });
  it('begins again at each stop of the fall, with a floor under him and the way on', { timeout: 600_000 }, async () => {
    for (const at of ['well', 'corridor', 'one-stair', 'old-floors'] as const) { const r = await plays({}, { at, until: 'theatre', secs: 260 }); expect(r.run.beat.id, at).toBe('theatre'); console.log(at, 'to the theatre', Math.round(r.t), 'lost', r.lost.join() || 'none'); }
  });
  it('lets nobody stand on the lid over the old stair: it gives way, and the house goes on', { timeout: 200_000 }, async () => {
    let up = false; const r = await plays({}, { at: 'old-floors', until: 'theatre', secs: 200, each: (g) => { const { house } = Fall.of(g as unknown as Game, 'old-floors', false); expect(house.lamps.length).toBe(LAMPS); if (!up && house.part === 'seam' && g.hero.pos.z > 12) { up = true; g.hero.teleport({ x: 11.1, y: 16.12, z: 26.9 }, 0); } } });
    expect(up).toBe(true); expect(r.run.beat.id).toBe('theatre'); expect(r.lost).toEqual([]);
  });
  it('leaves nobody behind who could end the quiet floor for him', { timeout: 200_000 }, async () => {
    let sent = 0; const r = await plays({}, { at: 'old-floors', until: 'theatre', secs: 200, each: (g) => { const { house } = Fall.of(g as unknown as Game, 'old-floors', false); if (!sent && house.part === 'quiet') { sent = 1; g.fight.spawn('cleaver_boy', 8, { x: 0.2, y: 17.9, z: -3.1 }, { facing: 0, committed: true }); } } });
    expect(sent).toBe(1); expect(r.run.beat.id).toBe('theatre'); expect(r.lost).toEqual([]);
  });
  it('lets the live cable take no more than a quarter of him, however often he walks into it', { timeout: 200_000 }, async () => {
    let t = 0, first = 0, least = Infinity, touched = 0, was = 0; const r = await plays({}, { at: 'corridor', until: 'one-stair', secs: 200, each: (g) => {
      const { house } = Fall.of(g as unknown as Game, 'corridor', false), { fighter } = g.fight; if (house.part !== 'cable' || t > 14) return; if (!t) first = was = fighter.hp; t += 1 / 60; if (fighter.hp < was - 1) touched++; was = fighter.hp; least = Math.min(least, was);
      if (Math.floor(t * 60) % 30 === 20) { const at = house.inHall(1.2, 4, 0); g.hero.teleport({ ...at, y: at.y + 0.05 }, 0); }
    } });
    console.log('cable: from', first, 'to', least, 'in', touched, 'touches'); expect(touched).toBeGreaterThan(1); expect(least).toBeGreaterThanOrEqual(first - 0.25 * 184 - 1); expect(r.run.beat.id).toBe('one-stair');
  });
  it('counts both ways to the same number before the well', () => { const h = (part: string, tabled: boolean, open: boolean) => ({ part, tabled, jams: [{ open }] }) as never; for (const s of ['clear', 'blocked'] as const) { expect(Tally.goal(h('down', true, true), s)).toBe(582); expect(Tally.goal(h('quiet', true, true), s)).toBe(608); } });
  it('has nobody where the rubble lies when it is over', async () => {
    const { marks } = await street({ gone: 0, speed: 0, to: 0 }); for (const [who, { at }] of Object.entries(marks)) { expect(at.z, who).toBeGreaterThanOrEqual(RUBBLE.out); expect(at.x, who).toBeGreaterThan(-BLOCK.side - RUBBLE.low); } expect(flat(marks.start.at, marks.zhen.at)).toBeGreaterThan(9.5);
    // (and nobody stands on what broke, or walks over it: slabs 2 and 4 of the terrace and its kerb end at 11 m)
    for (const { at } of Object.values(marks)) expect(at.z).toBeGreaterThan(HOLE.z1 + 1);
  });
  it('has every floor, wall and load of the falling house in a finished surface, and not too much of it', () => {
    worn.by = null; /* (a test before this one may have ended in the middle of the fall) */ const { movers: all, sheets } = dress(); expect(new Set(sheets.map((q) => q.pattern)).size, 'another paper on every floor').toBe(6); let n = 0; for (const m of all) { expect(m.shape.triangles).toBeGreaterThan(0); n += m.shape.triangles; } console.log(all.length, 'movers', n, 'triangles'); expect(n).toBeLessThan(400_000);
    const m = new THREE.Matrix4(); all[0].at(0, m); expect(m.elements[13], 'without a house it is out of sight').toBeLessThan(-800);
  });
  it('has the pocket where the building check has it', () => { expect([POCKET.floor, POCKET.wide, POCKET.deep, POCKET.door]).toEqual([6, 2, 1.5, 1]); expect(angDiff(0, 0)).toBe(0); });
});

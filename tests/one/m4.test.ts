// The fourth mission (src/one/m4) from its first beat to its last, in its own places with their real ground, and nobody looking: hands that walk,
// press the one button there is, and fight as an ordinary player does. And Madam Rain, for those hands and for hands that know only one button.
import * as THREE from 'three/webgpu';
import { describe, expect, it } from 'vitest';
import type { Cue, Drift, Mark, PlaceParts, Playing } from '../../pages/one/types';
import { Bot, Hand, ORDINARY } from '../../src/combat/bot';
import { Fight } from '../../src/combat/fight';
import type { Vec } from '../../src/core/hook';
import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import { Rng } from '../../src/core/rng';
import type { Nav } from '../../src/foes/nav';
import { Carrier } from '../../src/kit/carry';
import { Ways } from '../../src/kit/ways';
import { M } from '../../src/metrics';
import { Back } from '../../src/move/back';
import { M4, mission, type M4Beat } from '../../src/one/m4';
import { STAIR } from '../../src/one/m4/places';
import type { Rain } from '../../src/one/m4/rain';
import { Run } from '../../src/one/run';
import storyPart from '../../src/zone/parts/story';
import { City, Visit } from '../../src/zone/visit';

const DT = M.tick, NOBODY = { move: { x: 0, y: 0 }, isHeld: () => false, heldFor: () => 0, consume: () => false };
/** the page's game of a place (pages/one/game.ts) without a picture */
class Bare {
  readonly scene = new THREE.Scene(); readonly camera = new THREE.PerspectiveCamera(); readonly extras = new Set<{ tick?(dt: number): void; stop(): void }>(); readonly cues: string[] = []; readonly sounds: string[] = []; readonly told = new Map<string, string>(); readonly cam = { yaw: 0, pitch: -0.1 };
  readonly light = { blackout() {}, back() {}, dusk() {}, reset() {} }; readonly hand = new Hand(); line: string | null = null; armed = true; readonly deck = null; readonly back: Back; readonly place: Place;
  constructor(readonly id: string, readonly parts: PlaceParts, readonly fight: Fight, readonly hero: Carrier, start: Mark) { this.place = fight.place; this.back = new Back(hero, () => start); hero.vital = { get hp() { return fight.fighter.hp; }, set hp(v: number) { fight.fighter.hp = v; }, get max() { return fight.fighter.maxHp; } } as Carrier['vital']; fight.fighter.drawn = 'melee'; }
  static async open(id: string): Promise<Bare> {
    const is = mission.places[id] as { build(d: Drift): PlaceParts | Promise<PlaceParts>; mark?: string }, parts = await is.build({ gone: 0, speed: 0, to: 0 }), start = parts.marks[is.mark ?? 'start'], phys = await Physics.create();
    const place = new Place(phys, { solids: parts.ground.solids, anchors: [], updrafts: [], labels: [], spawn: start.at }), hero = new Carrier(place, { ...start.at }, start.facing); hero.umbrella = false; const ways = new Ways(phys); ways.look(parts.box);
    return new Bare(id, parts, new Fight({ place, hero, level: 1, seed: `one ${id}`, nav: ways as Nav }), hero, start);
  }
  get marks() { return this.parts.marks; }
  put(m: string | Mark): void { const at = typeof m === 'string' ? this.marks[m] : m; if (!at) throw new Error(`no mark ${String(m)}`); if (this.hero.dead || this.fight.fighter.down) { this.hero.revive(at.at, at.facing, this.fight.fighter.maxHp); this.fight.fighter.revive(); } this.hero.teleport(at.at, at.facing); this.back.placed(); this.cam.yaw = at.facing + Math.PI; }
  talk(): Playing { let t = 0; return { hands: 'none', tick: () => ((t += DT) > 0.5 ? 'done' : 'on'), stop() {} }; }
  cue(n: string): void { this.cues.push(n); } sound(n: string): void { this.sounds.push(n); } show(): boolean { return false; } wears(): void {}
  moves: (() => void) | null = null; aboard: (() => boolean) | null = null; count(): number { return 0; } click(): number { return 0; } enter(): void {} mark(n: string, o: string): boolean { this.told.set(n, o); return true; } chose(n: string): string | null { return this.told.get(n) ?? null; }
  clean(): void { for (const f of [...this.fight.foes]) this.fight.remove(f); const at = { ...this.hero.pos }; this.fight.revive(at); this.hero.revive(at, this.hero.facing, this.fight.fighter.maxHp); this.fight.fighter.revive(); }
  get lost(): boolean { return this.fight.fighter.down && !this.hero.dead; }
  tick(p: Playing | null): void { const hands = p?.hands ?? 'all'; this.fight.shield = hands !== 'all'; this.hand.now += DT; this.fight.tick(hands === 'none' ? NOBODY : this.hand, this.cam); this.fight.fighter.drawn = 'melee'; this.back.tick(DT); for (const e of [...this.extras]) e.tick?.(DT); }
  stop(): void { for (const e of this.extras) e.stop(); this.extras.clear(); }
}
/** towards there with the stick; true: he is there */
function to(g: Bare, at: { x: number; z: number }, near = 0.5): boolean { const p = g.hero.pos, dx = at.x - p.x, dz = at.z - p.z, d = Math.hypot(dx, dz), m = g.hand.move; m.x = m.y = 0; if (d < near) return true; g.cam.yaw = Math.atan2(-dx, -dz); m.y = 1; return false; }
interface Plays { [k: string]: unknown; use?(): { word: string; press(): void } | null; rain?(): Rain | null }

/** Goes, presses and fights; where he goes is what a player sees: the goal of each beat */
function player(o: { stair?: 'kept' | 'lost' } = {}): (beat: M4Beat, g: Bare, p: Plays, t: number) => void {
  let bot: Bot | null = null, of: Bare | null = null, way: Vec[] = [], was = '', wait = 0, listens: Hands | null = null; const rng = new Rng(44);
  return (beat, g, p) => {
    const { hand, hero } = g; if (beat !== was) { was = beat; way = []; hand.move.x = hand.move.y = 0; for (const a of ['jump', 'parry', 'attack'] as const) hand.release(a); if (beat === 'seat') way = [{ x: 0.2, y: 0, z: 0.6 }, { ...g.marks.aisle.at }, { ...g.marks.seat.at }]; if (beat === 'passage') way = [{ x: 9.6, y: 0, z: 1 }, { ...g.marks.grille.at }]; if (beat === 'home') way = [{ x: 0, y: 0, z: 5 }, { ...g.marks.steps.at }]; }
    if (p.hands === 'none') return; const u = p.use?.(); if (u && (wait += DT) > 0.35) { wait = 0; u.press(); if (beat === 'seat') way = [{ ...g.marks.aisle.at }, { x: 0, y: 0, z: 0.8 }]; return; }
    if (beat === 'glide') { to(g, hero.pos.z < -11.8 ? { x: hero.pos.x > 1.6 ? 2 : 2.4, z: hero.pos.x > 1.6 ? 0 : -14.4 } : { x: 0, z: 140 }, 0.3); if (hero.grounded) hand.release('jump'); if (hero.grounded && (hero.pos.z > -1.2 && hero.pos.z < 0 || [37, 71, 105].some((z) => hero.pos.y > 2 && hero.pos.z > z - 0.6 && hero.pos.z < z + 1))) hand.press('jump'); if (!hero.grounded && !hand.isHeld('jump')) hand.press('jump'); return; }
    if (beat === 'rain') { const r = p.rain?.() ?? null; if (r && !r.beaten) (listens ??= ordinary())(g, r, p, rng); else { hand.move.y = 0; hand.release('parry'); } return; }
    if (g.fight.foes.some((f) => f.alive && f.awake && !f.yielded)) {
      if (beat === 'queue' && o.stair === 'kept' && hero.pos.z > STAIR.z - 12 && !g.fight.foes.some((f) => Math.hypot(f.pos.x - hero.pos.x, f.pos.z - hero.pos.z) < 5)) { to(g, { x: 0, z: STAIR.z - 14 }); return; }
      if (beat === 'queue' && o.stair === 'lost' && hero.pos.z < STAIR.z + 0.6 && !g.fight.foes.some((f) => Math.hypot(f.pos.x - hero.pos.x, f.pos.z - hero.pos.z) < 2.5)) { to(g, { x: 0, z: STAIR.z + 1.4 }); return; }
      if (of !== g) { of = g; bot = new Bot(g.fight, ORDINARY, `m4 ${beat}`, { ranged: false, hook: false, heavy: true }, hand); } bot!.think(); hand.now -= DT; g.cam.yaw = bot!.look.yaw; g.cam.pitch = bot!.look.pitch; return;
    }
    if (beat === 'queue') { to(g, (p.party as { men: unknown[] }).men.length ? { x: 0, z: 146 } : { x: 0, z: STAIR.z - 4 }); return; }
    if (beat === 'leaves') { to(g, g.marks.out.at); return; }
    if (way.length) { if (to(g, way[0], 0.6)) way.shift(); } else hand.move.x = hand.move.y = 0;
  };
}
interface Story { log: { beat: string; t: number; lost: number }[]; over: boolean; games: Map<string, Bare>; visit: Visit; stuck: string | null }
async function story(o: { late?: 'yes' | 'go-in'; stair?: 'kept' | 'lost'; at?: M4Beat; most?: number } = {}): Promise<Story> {
  const visit = new Visit(new City(null), null), games = new Map<string, Bare>(), log: Story['log'] = [], hands = player(o); visit.file.mine.get(storyPart).over.push(...['m1', 'm2', 'm3'].map((id) => ({ id, how: 'done' as const })));
  let playing: Plays | null = null, game: Bare | null = null;
  const run = new Run<Bare>('m4', mission.beats, { visit, places: Object.fromEntries(Object.keys(mission.places).map((id) => [id, async () => { const g = await Bare.open(id); games.set(id, g); return g; }])),
    starts: Object.fromEntries(M4.map((b) => [b.id, async (c) => { game = c.place; if (c.fresh) game.clean(); if (o.late) game.told.set('late', o.late); const p = await mission.starts[b.id]({ ...c, game } as unknown as Cue); playing = p as unknown as Plays; const tick = p.tick.bind(p), g = game; return Object.assign(p, { tick: (dt: number) => { const is = tick(dt); return is === 'on' && g.lost ? 'lost' as const : is; } }); }])) });
  run.on((e) => { if (e.type === 'broken') throw e.error; if (e.type === 'beat') log.push({ beat: e.id, t: 0, lost: 0 }); if (e.type === 'lost') log.at(-1)!.lost++; });
  run.begin(o.at); let stuck: string | null = null; for (let i = 0; !run.over && i < (o.most ?? 900) / DT; i++) {
    if (run.phase === 'opens') { await new Promise((r) => setTimeout(r)); continue; } const p = run.phase === 'on' ? playing : null; if (p && game) hands(run.beat.id as M4Beat, game, p, i * DT); (game as Bare | null)?.tick(p as unknown as Playing); run.tick(DT); const now = log.at(-1); if (now) { now.t += DT; if (now.t > 240) { const h = game!.hero.pos; stuck = `${now.beat} at ${h.x.toFixed(1)}, ${h.y.toFixed(1)}, ${h.z.toFixed(1)}`; break; } }
  }
  return { log, over: run.over, games, visit, stuck };
}
describe('The Show', () => {
  it('can be played from its first beat to its last, in order, and the next mission is open', async () => {
    const s = await story({ late: 'go-in', stair: 'kept' }); console.log(s.log.map((l) => `${l.beat} ${l.t.toFixed(0)} s${l.lost ? ` (lost ${l.lost})` : ''}`).join(', ')); expect(s.stuck).toBeNull(); expect(s.over).toBe(true);
    expect([...new Set(s.log.map((l) => l.beat))]).toEqual(M4.map((b) => b.id)); expect(s.visit.quests.done('m4')).toBe(true); expect(s.games.get('door')!.cues).toEqual(expect.arrayContaining(['kang-clicked', 'ho-at-the-door', 'squad-leaves', 'doors-open', 'eighty-seven']));
    expect(s.games.get('roofs')!.told.get('stair')).toBe('kept');
  }, 300_000);
  it('goes on as well for whoever fights on the stair, and lets the late man wait', async () => {
    const s = await story({ late: 'yes', stair: 'lost' }); console.log(s.log.map((l) => `${l.beat} ${l.t.toFixed(0)} s${l.lost ? ` (lost ${l.lost})` : ''}`).join(', ')); expect(s.stuck).toBeNull(); expect(s.over).toBe(true); expect(s.games.get('roofs')!.told.get('stair')).toBe('lost');
  }, 300_000);
});

// ---------------------------------------------------------------- Madam Rain by herself
type Hands = (g: Bare, r: Rain, p: Plays, rng: Rng) => void;
/** looks where the ring began or where a blow is told, holds the blade up when he hears one coming, and cuts once when she is near: late, and not always */
function ordinary(): Hands {
  let since = 0, lastCut = -9, holds = 0; const seen = new Map<object, { how: 'miss' | 'parry' | 'hold'; at: number }>();
  return (g, r, _p, rng) => {
    const { fight, hand, hero } = g, f = r.f, dx = f.pos.x - hero.pos.x, dz = f.pos.z - hero.pos.z, d = Math.hypot(dx, dz), act = f.act; since += DT; hand.move.x = hand.move.y = 0; const face = (): void => { g.cam.yaw = Math.atan2(-dx, -dz); };
    if (act && !act.tell.struck) {
      let q = seen.get(act); const left = act.tell.strikeAt - fight.time; if (!q) seen.set(act, (q = { how: rng.next() < 0.25 ? 'miss' : r.stage > 0 ? 'hold' : 'parry', at: rng.range(0.06, 0.26) }));
      if (q.how === 'parry' && left < q.at) { hand.tap('parry'); q.how = 'miss'; } if (q.how === 'hold') hand.press('parry'); return;
    }
    if (r.open > 0) { hand.release('parry'); face(); if (d > 1.7) hand.move.y = 1; if (since - lastCut > 0.42) { hand.tap('attack'); lastCut = since; } return; }
    // (in the later stages he stands with his blade up most of the time, as he has been told)
    if (r.stage > 0) { holds += DT; if (holds % 9 < 7) { hand.press('parry'); return; } hand.release('parry'); }
    if (r.gone <= 0 && d < 2.3 && since - lastCut > 1.3 && rng.next() < 0.02) { hand.release('parry'); face(); hand.tap('attack'); lastCut = since; }
  };
}
const masher: Hands = (g, r) => { const { hero, hand } = g, dx = r.f.pos.x - hero.pos.x, dz = r.f.pos.z - hero.pos.z; g.cam.yaw = Math.atan2(-dx, -dz); hand.move.x = 0; hand.move.y = Math.hypot(dx, dz) > 1.6 ? 1 : 0; if (Math.round(g.fight.time * 60) % 13 === 0) hand.tap('attack'); };
async function rains(hands: Hands, seed: number, secs = 170): Promise<{ won: boolean; t: number; hp: number; left: number; stages: number[]; listens: number; cues: string[] }> {
  const g = await Bare.open('hall'), rng = new Rng(seed), p = (await mission.starts.rain({ game: g, place: g, fresh: true, tries: 0, other: () => null } as unknown as Cue)) as unknown as Plays & Playing, stages: number[] = []; let t = 0, is = 'on';
  // (so that no two of them are alike)
  for (let i = 0; i < seed * 7; i++) g.fight.rng.next();
  for (; t < secs && is === 'on'; t += DT) { const r = p.rain!(); if (r) { if (stages.length <= r.stage) stages.push(Math.round(t)); if (!r.beaten) hands(g, r, p, rng); else { g.hand.move.y = 0; g.hand.release('parry'); } } g.tick(p); is = p.tick(DT); if (g.lost) is = 'lost'; }
  const r = p.rain!(); return { won: is === 'done', t: Math.round(t), hp: Math.round((100 * g.fight.fighter.hp) / g.fight.fighter.maxHp), left: Math.round(100 * (r?.left ?? 1)), stages, listens: r?.listens ?? 0, cues: g.cues };
}
describe('Madam Rain', () => {
  it('is beaten by an ordinary player in about a minute, most of them the first time', async () => {
    const all = []; for (let s = 1; s <= 8; s++) all.push(await rains(ordinary(), s)); console.log('ordinary', JSON.stringify(all)); const won = all.filter((a) => a.won).map((a) => a.t).sort((a, b) => a - b);
    expect(won.length).toBeGreaterThanOrEqual(6); expect(won[won.length >> 1]).toBeGreaterThan(45); expect(won[won.length >> 1]).toBeLessThan(100);
  }, 200_000);
  it('is not beaten by one button, pressed over and over', async () => { const all = []; for (let s = 1; s <= 3; s++) all.push(await rains(masher, s, 120)); console.log('masher', JSON.stringify(all)); expect(all.filter((a) => a.won)).toEqual([]); }, 200_000);
});

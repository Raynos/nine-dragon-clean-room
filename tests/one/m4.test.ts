// The fourth mission (src/one/m4) from its first beat to its last, in its own places with their real ground, and nobody looking: hands that walk,
// press the one button there is, and fight as an ordinary player does. And Madam Rain, for those hands and for hands that know only one button.
import * as THREE from 'three/webgpu';
import { describe, expect, it } from 'vitest';
import type { Cue, Drift, Mark, PlaceParts, Playing } from '../../pages/one/types';
import { Hand } from '../../src/combat/bot';
import { Fight } from '../../src/combat/fight';
import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import { Rng } from '../../src/core/rng';
import type { Nav } from '../../src/foes/nav';
import { Carrier } from '../../src/kit/carry';
import { Ways } from '../../src/kit/ways';
import { M } from '../../src/metrics';
import { Back } from '../../src/move/back';
import { M4, mission, type M4Beat } from '../../src/one/m4';
import { Run } from '../../src/one/run';
import storyPart from '../../src/zone/parts/story';
import { City, Visit } from '../../src/zone/visit';
import { masher, ordinary, player, type Hands, type Plays } from './m4-player';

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
  tick(p: Playing | null): void { const hands = p?.hands ?? 'all'; this.fight.shield = hands !== 'all'; this.hand.now += DT; this.fight.tick(hands === 'none' ? NOBODY : this.hand, this.cam); this.fight.fighter.drawn = 'melee'; this.back.tick(DT); for (const e of [...this.extras]) e.tick?.(DT); /* (a film that is never asked for its picture counts as a lost one) */ p?.lens?.(DT); }
  stop(): void { for (const e of this.extras) e.stop(); this.extras.clear(); }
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

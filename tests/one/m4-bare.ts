// The flooded hall of mission 4 as a game without a picture, in the city's own metres, and Madam Rain played in it: for m4.test.ts, and for whoever measures her. No test is in here.
import * as THREE from 'three/webgpu';
import type { Beat, Cue, Game, Mark, Playing } from '../../pages/one/types';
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
import { AtDoor } from '../../src/one/m3/where';
import { rain } from '../../src/one/m4/rain';
import { HALL, HALL_DOOR, HALL_MARKS } from '../../src/one/m4/where';
import type { Hands, Plays } from './m4-player';

const DT = M.tick, NOBODY = { move: { x: 0, y: 0 }, isHeld: () => false, heldFor: () => 0, consume: () => false };
/** the page's game (pages/one/game.ts) without a picture, on the hall's floor: as wide as its water, and without the pillars */
export class Bare {
  readonly scene = new THREE.Scene(); readonly camera = new THREE.PerspectiveCamera(); readonly extras = new Set<{ tick?(dt: number): void; stop(): void }>(); readonly cues: string[] = []; readonly sounds: string[] = []; readonly told = new Map<string, string>(); readonly cam = { yaw: 0, pitch: -0.1 };
  readonly light = { blackout() {}, back() {}, dusk() {}, reset() {} }; readonly hand = new Hand(); line: string | null = null; armed = true; readonly deck = null; readonly back: Back; readonly place: Place; hall: AtDoor | null = null;
  constructor(readonly id: string, readonly marks: Readonly<Record<string, Mark>>, readonly fight: Fight, readonly hero: Carrier, start: Mark) { this.place = fight.place; this.back = new Back(hero, () => start); hero.vital = { get hp() { return fight.fighter.hp; }, set hp(v: number) { fight.fighter.hp = v; }, get max() { return fight.fighter.maxHp; } } as Carrier['vital']; fight.fighter.drawn = 'melee'; }
  static async hall(): Promise<Bare> {
    const { x, y, z } = HALL_DOOR.at, w = HALL.water, floor = { tone: 'floor' as const, x, y: y - 0.5, z, hx: w, hy: 0.5, hz: w }, marks = Object.fromEntries(Object.entries(HALL_MARKS).map(([k, m]) => [k, { at: HALL_DOOR.to(m.at.x, m.at.y, m.at.z), facing: m.facing + HALL_DOOR.out }])), start = marks.mid!, phys = await Physics.create();
    const place = new Place(phys, { solids: [floor], anchors: [], updrafts: [], labels: [], spawn: start.at }), hero = new Carrier(place, { ...start.at }, start.facing); hero.umbrella = false; const ways = new Ways(phys); ways.look({ min: { x: x - w, y: y - 1, z: z - w }, max: { x: x + w, y: y + 3, z: z + w } });
    return new Bare('city', marks, new Fight({ place, hero, level: 1, seed: 'one hall', nav: ways as Nav }), hero, start);
  }
  put(m: string | Mark): void { const at = typeof m === 'string' ? this.marks[m] : m; if (!at) throw new Error(`no mark ${String(m)}`); if (this.hero.dead || this.fight.fighter.down) { this.hero.revive(at.at, at.facing, this.fight.fighter.maxHp); this.fight.fighter.revive(); } this.hero.teleport(at.at, at.facing); this.back.placed(); this.cam.yaw = at.facing + Math.PI; }
  talk(): Playing { let t = 0; return { hands: 'none', tick: () => ((t += DT) > 0.5 ? 'done' : 'on'), stop() {} }; }
  cue(n: string): void { this.cues.push(n); } says: (id?: string) => () => void = () => () => {}; said(): boolean { return true; } sound(n: string): void { this.sounds.push(n); } show(): boolean { return false; } wears(): void {}
  moves: (() => void) | null = null; aboard: (() => boolean) | null = null; count(): number { return 0; } click(): number { return 0; } enter(): void {} mark(n: string, o: string): boolean { this.told.set(n, o); return true; } chose(n: string): string | null { return this.told.get(n) ?? null; }
  clean(): void { for (const f of [...this.fight.foes]) this.fight.remove(f); const at = { ...this.hero.pos }; this.fight.revive(at); this.hero.revive(at, this.hero.facing, this.fight.fighter.maxHp); this.fight.fighter.revive(); }
  get lost(): boolean { return this.fight.fighter.down && !this.hero.dead; }
  tick(p: Playing | null): void { const hands = p?.hands ?? 'all'; this.fight.shield = hands !== 'all'; this.hand.now += DT; this.fight.tick(hands === 'none' ? NOBODY : this.hand, this.cam); this.fight.fighter.drawn = 'melee'; this.back.tick(DT); for (const e of [...this.extras]) e.tick?.(DT); /* (a film that is never asked for its picture counts as a lost one) */ p?.lens?.(DT); }
  stop(): void { for (const e of this.extras) e.stop(); this.extras.clear(); }
}
/** her fight begins */ export async function meets(g: Bare, tries = 0): Promise<Plays & Playing> { const game = g as unknown as Game, beat: Beat = rain((g.hall ??= new AtDoor(game, HALL_DOOR, HALL_MARKS)).game); return (await beat({ game, place: game, fresh: true, tries, other: () => null } as unknown as Cue)) as unknown as Plays & Playing; }
/** her fight, once, with those hands: how long it took, what he had left, what she had left (percent), and when each of her stages began */
export async function rains(hands: Hands, seed: number, secs = 170): Promise<{ won: boolean; t: number; hp: number; left: number; stages: number[]; listens: number; cues: string[] }> {
  const g = await Bare.hall(), rng = new Rng(seed), p = await meets(g), stages: number[] = []; let t = 0, is = 'on';
  // (so that no two of them are alike)
  for (let i = 0; i < seed * 7; i++) g.fight.rng.next();
  for (; t < secs && is === 'on'; t += DT) { const r = p.rain!(); if (r) { if (stages.length <= r.stage) stages.push(Math.round(t)); if (!r.beaten) hands(g, r, p, rng); else { g.hand.move.y = 0; g.hand.release('parry'); } } g.tick(p); is = p.tick(DT); if (g.lost) is = 'lost'; }
  const r = p.rain!(); return { won: is === 'done', t: Math.round(t), hp: Math.round((100 * g.fight.fighter.hp) / g.fight.fighter.maxHp), left: Math.round(100 * (r?.left ?? 1)), stages, listens: r?.listens ?? 0, cues: g.cues };
}

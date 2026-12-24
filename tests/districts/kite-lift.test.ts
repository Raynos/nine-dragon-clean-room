// The washers' lift (W21) ridden with the real body: from Station Road through the opening in the railing into the cage, up to the terrace and out on it, and down again; it comes back for whoever waits;
// nobody leaves a landing or the cage over the gorge, running and leaping; and nothing of the city or its districts stands in the cage's way.
import { beforeAll, describe, expect, it } from 'vitest';
import type { Extra, Game } from '../../pages/one/types';
import { Physics } from '../../src/core/physics';
import { Place, type Solid } from '../../src/core/place';
import { Rides } from '../../src/core/rides';
import { card } from '../../src/districts/kite-lift/card';
import { people } from '../../src/districts/kite-lift/people';
import { lift } from '../../src/districts/kite-lift/ride';
import { ground, shapes, stood } from '../../src/districts/kite-lift/shapes';
import { CAGE, FOOT, HEAD, HIGH, LOW, OPENING, SILL, TERRACE } from '../../src/districts/kite-lift/where';
import { END, rimsOf } from '../../src/districts/kite-roofs/solid';
import { drop } from '../../src/districts/station-road/drop';
import { RAILS } from '../../src/districts/station-road/plan';
import { M } from '../../src/metrics';
import { CodePad } from '../../src/move/climb-bot';
import { Climber } from '../../src/move/climber';
import { groundOf } from '../../src/zone/city/territory';

let place: Place, extra: Extra, rides: Rides; const sounds: string[] = [], hero: { pos: { x: number; y: number; z: number }; grounded: boolean } = { pos: { ...FOOT }, grounded: false };
const floor = (x0: number, x1: number, y: number, z0: number, z1: number): Solid => ({ tone: 'floor', x: (x0 + x1) / 2, y: y - .2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hy: .2, hz: (z1 - z0) / 2 });
beforeAll(async () => {
  place = new Place(await Physics.create(), { solids: [...ground(), ...drop(RAILS, [OPENING]).solids(), ...rimsOf().filter((r) => !(r.z === END.z && r.x > END.west)), floor(184.9, 198, LOW, 32, 44), floor(174.8, 181.8, HIGH, -106, TERRACE.z0)], anchors: [], updrafts: [], labels: [], spawn: { x: 190, y: LOW + .1, z: 38 } });
  rides = new Rides(place.phys, []); extra = lift().begin({ fight: { phys: place.phys }, rides, hero, sound: (w: string) => { sounds.push(w); } } as unknown as Game); place.phys.step(); place.phys.refreshQueries();
}, 60_000);
class Him {
  readonly pad = new CodePad(); readonly look = { yaw: 0, pitch: 0 }; readonly hero: Climber;
  constructor(x: number, y: number, z: number) { this.hero = new Climber(place, { x, y, z }, 0); this.waits(.3); }
  get y(): number { return this.hero.pos.y; }
  step(x = 0, z = 0): void { this.pad.now += M.tick; if (x || z) { this.look.yaw = Math.atan2(x, z) + Math.PI; this.pad.world(x, z, this.look); } else this.pad.world(0, 0, this.look); this.hero.tick(this.pad, this.look); rides.tick(this.hero); hero.pos = this.hero.pos; hero.grounded = this.hero.grounded; extra.tick?.(M.tick); place.phys.step(); }
  waits(s: number): void { for (let t = 0; t < s; t += M.tick) this.step(); }
  to(x: number, z: number, s = 6, near = .3): boolean { for (let t = 0; t < s; t += M.tick) { const a = x - this.hero.pos.x, b = z - this.hero.pos.z, d = Math.hypot(a, b); if (d < near) { this.step(); return true; } this.step(a / d * .6, b / d * .6); } return false; }
  /** runs and leaps that way */
  leaps(x: number, z: number, s = 2.5): void { for (let t = 0, n = 0; t < s; t += M.tick, n++) { if (n % 50 === 14 || n % 50 === 30) this.pad.press('jump'); else if (n % 5 === 0) this.pad.release('jump'); this.step(x, z); } this.pad.release('jump'); }
}
const ride = () => rides.rides[0]!;
/** until it stands at that stop */ const goes = (him: Him, stop: number, s = 60): number => { let t = 0; for (; t < s && ride().at !== stop; t += M.tick) him.step(); return t; };
describe('the washers\' lift', () => {
  it('takes him from the road to the terrace in half a minute, and he steps out into the street', () => {
    const him = new Him(188, LOW + .1, 38.2); expect(him.to(183.4, 38.3)).toBe(true); expect(him.to(FOOT.x, FOOT.z)).toBe(true); him.waits(.5); expect(ride().aboard).toBe(0);
    let low = 9; const from = him.y; expect(from).toBeCloseTo(LOW, 1); let t = 0; for (; t < 60 && ride().at !== 1; t += M.tick) { him.step(); low = Math.min(low, him.y - ride().cars[0]!.pose.y); } expect(ride().at).toBe(1); expect(low).toBeGreaterThan(-.1); expect(t).toBeGreaterThan(22); expect(t).toBeLessThan(45);
    him.waits(1.2); expect(him.to(HEAD.x, -87.4)).toBe(true); expect(him.to(178.4, -92)).toBe(true); expect(him.to(178.4, -103)).toBe(true); expect(him.y).toBeCloseTo(HIGH, 1); expect(ride().aboard).toBe(null);
  });
  it('comes for whoever waits at the other landing, faster than with somebody in it', () => { const him = new Him(183.2, LOW + .1, 38.2); expect(ride().at).not.toBe(0); const t = goes(him, 0); expect(ride().at).toBe(0); expect(t).toBeLessThan(24); him.waits(1.2); expect(him.to(FOOT.x, FOOT.z)).toBe(true); });
  it('takes him down again', () => { const him = new Him(178.4, HIGH + .1, -92); expect(him.to(HEAD.x, -87.2)).toBe(true); goes(him, 1); him.waits(1.2); expect(him.to(HEAD.x, HEAD.z)).toBe(true); goes(him, 0); expect(ride().at).toBe(0); him.waits(1.2); expect(him.to(183.4, 38.2)).toBe(true); expect(him.to(188, 38.2)).toBe(true); expect(him.y).toBeCloseTo(LOW, 1); });
  it('lets nobody fall: from the landing, from the terrace, out of the cage on its way', () => {
    for (const [x, z] of [[-1, 0], [0, 1], [0, -1], [-.7, .7], [-.7, -.7]] as const) { const him = new Him(183.4, LOW + .1, 38.2); him.leaps(x, z, 1.6); expect(him.y, `the landing, ${x}, ${z}`).toBeGreaterThan(LOW - .6); }
    for (const [ax, az] of [[164.4, -91], [184.8, -92], [178, -86.4], [165.4, -86.6]] as const) for (const [x, z] of [[-1, 0], [1, 0], [0, 1], [.7, .7], [-.7, .7]] as const) { const him = new Him(ax, HIGH + .1, az); him.leaps(x, z, 1.8); expect(him.y, `the terrace at ${ax}, ${az}, ${x}, ${z}`).toBeGreaterThan(HIGH - 1); }
    const him = new Him(183.2, LOW + .1, 38.2); goes(him, 0); him.waits(1.2); him.to(FOOT.x, FOOT.z); for (let t = 0; t < 8 && ride().at !== null; t += M.tick) him.step(); for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) him.leaps(x, z, 2.5); expect(him.y - ride().cars[0]!.pose.y).toBeGreaterThan(-.2);
  }, 60_000);
  it('has a landing and a terrace that belong to the Kite Roofs, and nobody on it stands in a thing', () => {
    expect(card.partOf).toBe('kite-roofs'); for (const [name, { at }] of Object.entries(card.spots)) expect(groundOf(at), name).toBe('kite-roofs'); const all = stood().filter((b) => b.y > 390); const free = (x: number, z: number, more: number): boolean => !all.some((b) => { const yaw = b.rot ? 2 * Math.atan2(b.rot.y, b.rot.w) : 0, dx = x - b.x, dz = z - b.z; return Math.abs(dx * Math.cos(yaw) - dz * Math.sin(yaw)) <= b.hx + more && Math.abs(dx * Math.sin(yaw) + dz * Math.cos(yaw)) <= b.hz + more; });
    for (const { id, at, role } of people.stands) if (role !== 'sitter') expect(free(at.x, at.z, .2), id).toBe(true); for (const { id, along } of people.rounds) for (const p of along) expect(free(p.x, p.z, .25), id).toBe(true); for (const [name, { at }] of Object.entries(card.spots)) expect(free(at.x, at.z, .25), name).toBe(true);
    expect(SILL.x0 - FOOT.x - CAGE.half).toBeLessThan(.12); let n = 0; const { look } = shapes({ phone: false }); for (const s of [...Object.values(look.shapes), look.green, look.cloth, look.awnings, look.goods, look.wet]) n += s?.triangles ?? 0; expect(n).toBeLessThan(120_000);
  });
});

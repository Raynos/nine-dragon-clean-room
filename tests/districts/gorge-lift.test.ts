// The dyers' lift (W7) ridden with the real body: from the hall through the gap in its railing into the cage, down to the quay and out on it, and up again; it comes for whoever waits; nobody falls off
// the landing or out of the cage who only walks (whoever leaps over the rail has his umbrella); and nobody on the quay stands in a thing.
import { beforeAll, describe, expect, it } from 'vitest';
import type { Extra, Game } from '../../pages/one/types';
import { Physics } from '../../src/core/physics';
import { Place, type Solid } from '../../src/core/place';
import { Rides } from '../../src/core/rides';
import { HALL, Y as FLOOR } from '../../src/districts/dyers-hall/plan';
import { card } from '../../src/districts/gorge-lift/card';
import { people } from '../../src/districts/gorge-lift/people';
import { lift } from '../../src/districts/gorge-lift/ride';
import { ground, shapes, stood } from '../../src/districts/gorge-lift/shapes';
import { CAGE, FOOT, GAP, HIGH, LOW, SILL, Y } from '../../src/districts/gorge-lift/where';
import { M } from '../../src/metrics';
import { CodePad } from '../../src/move/climb-bot';
import { Climber } from '../../src/move/climber';

let place: Place, extra: Extra, rides: Rides; const sounds: string[] = [], hero: { pos: { x: number; y: number; z: number }; grounded: boolean } = { pos: { ...FOOT }, grounded: false };
const box = (tone: Solid['tone'], x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): Solid => ({ tone, x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, hz: (z1 - z0) / 2 });
beforeAll(async () => {
  /* (the hall's edge as it is when the lift stands: its floor, and the railing with the unseen edge over it, but for the gap) */ const rail = [[96, GAP[0]], [GAP[1], 122]].map(([a, b]) => box('wall', HALL.x0 + .13, HALL.x0 + .27, FLOOR - .3, FLOOR + 5, a!, b!));
  place = new Place(await Physics.create(), { solids: [...ground(), box('floor', HALL.x0, -12, FLOOR - .4, FLOOR, 96, 122), ...rail], anchors: [], updrafts: [], labels: [], spawn: { x: -26, y: FLOOR + .1, z: 109 } });
  rides = new Rides(place.phys, []); extra = lift().begin({ fight: { phys: place.phys }, rides, hero, sound: (w: string) => { sounds.push(w); } } as unknown as Game); place.phys.step(); place.phys.refreshQueries();
}, 60_000);
class Him {
  readonly pad = new CodePad(); readonly look = { yaw: 0, pitch: 0 }; readonly hero: Climber;
  constructor(x: number, y: number, z: number) { this.hero = new Climber(place, { x, y, z }, 0); this.waits(.3); }
  get y(): number { return this.hero.pos.y; }
  step(x = 0, z = 0): void { this.pad.now += M.tick; if (x || z) { this.look.yaw = Math.atan2(x, z) + Math.PI; this.pad.world(x, z, this.look); } else this.pad.world(0, 0, this.look); this.hero.tick(this.pad, this.look); rides.tick(this.hero); hero.pos = this.hero.pos; hero.grounded = this.hero.grounded; extra.tick?.(M.tick); place.phys.step(); }
  waits(s: number): void { for (let t = 0; t < s; t += M.tick) this.step(); }
  to(x: number, z: number, s = 8, near = .3): boolean { for (let t = 0; t < s; t += M.tick) { const a = x - this.hero.pos.x, b = z - this.hero.pos.z, d = Math.hypot(a, b); if (d < near) { this.step(); return true; } this.step(a / d * .6, b / d * .6); } return false; }
  leaps(x: number, z: number, s = 2.5): void { for (let t = 0, n = 0; t < s; t += M.tick, n++) { if (n % 50 === 14 || n % 50 === 30) this.pad.press('jump'); else if (n % 5 === 0) this.pad.release('jump'); this.step(x, z); } this.pad.release('jump'); }
}
const ride = () => rides.rides[0]!, goes = (him: Him, stop: number, s = 60): number => { let t = 0; for (; t < s && ride().at !== stop; t += M.tick) him.step(); return t; };
describe('the dyers\' lift', () => {
  it('comes up for him, takes him down to the quay in half a minute, and he walks out to the river bank\'s gate', () => {
    const him = new Him(-26, FLOOR + .1, 108.7); expect(him.to(-30.9, 108.7)).toBe(true); expect(goes(him, 1)).toBeLessThan(20); him.waits(1.2); expect(him.to(FOOT.x, FOOT.z)).toBe(true); him.waits(.5); expect(ride().aboard).toBe(0);
    let low = 9, t = 0; for (; t < 60 && ride().at !== 0; t += M.tick) { him.step(); low = Math.min(low, him.y - ride().cars[0]!.pose.y); } expect(ride().at).toBe(0); expect(low).toBeGreaterThan(-.15); expect(t).toBeGreaterThan(15); expect(t).toBeLessThan(35);
    him.waits(1.2); expect(him.to(-37.2, 108.4)).toBe(true); expect(him.to(-38.6, 105.5)).toBe(true); expect(him.to(-40.4, 105.5)).toBe(true); expect(him.y).toBeCloseTo(Y, 1); expect(ride().aboard).toBe(null);
  });
  it('lets him walk the whole quay, from its northern end to its southern', () => { const him = new Him(-37.4, Y + .1, 93.4); for (const [x, z] of [[-37.4, 98.6], [-37.4, 104.6], [-37.4, 110], [-38, 113], [-36.4, 117], [-36.2, 126]] as const) expect(him.to(x, z, 6, .5), `${x}, ${z}`).toBe(true); });
  it('takes him up again', () => { const him = new Him(-37.2, Y + .1, 108.7); goes(him, 0); him.waits(1.2); expect(him.to(FOOT.x, FOOT.z)).toBe(true); goes(him, 1); expect(ride().at).toBe(1); him.waits(1.2); expect(him.to(-30.8, 108.7)).toBe(true); expect(him.to(-26, 108.7)).toBe(true); expect(him.y).toBeCloseTo(FLOOR, 1); });
  it('lets nobody fall who only walks or runs: off the landing above, or out of the cage on its way', () => {
    for (const [x, z] of [[-1, 0], [-.7, .7], [-.7, -.7], [0, 1], [0, -1]] as const) { const him = new Him(-30.8, HIGH + .1, 108.7); for (let t = 0; t < 1.8; t += M.tick) him.step(x, z); expect(him.y, `${x}, ${z}`).toBeGreaterThan(FLOOR - .6); }
    const him = new Him(-30.8, HIGH + .1, 108.7); goes(him, 1); him.waits(1.2); him.to(FOOT.x, FOOT.z); for (let t = 0; t < 8 && ride().at !== null; t += M.tick) him.step(); for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) him.leaps(x, z, 2.5); expect(him.y - ride().cars[0]!.pose.y).toBeGreaterThan(-.2);
  }, 60_000);
  it('has a quay on which nobody stands in a thing, and costs little', () => {
    const all = stood().filter((b) => b.y < 90 && b.tone !== 'floor'), free = (x: number, z: number, more: number): boolean => !all.some((b) => { const yaw = b.rot ? 2 * Math.atan2(b.rot.y, b.rot.w) : 0, dx = x - b.x, dz = z - b.z; return Math.abs(dx * Math.cos(yaw) - dz * Math.sin(yaw)) <= b.hx + more && Math.abs(dx * Math.sin(yaw) + dz * Math.cos(yaw)) <= b.hz + more; }), bad: string[] = [];
    for (const { id, at, role } of people.stands) if (role !== 'sitter' && !free(at.x, at.z, .2)) bad.push(id); for (const { id, along } of people.rounds) for (const p of along) if (!free(p.x, p.z, .25)) bad.push(`${id} ${p.x}, ${p.z}`); for (const [name, { at }] of Object.entries(card.spots)) if (at.y < 90 && !free(at.x, at.z, .25)) bad.push(name); expect(bad).toEqual([]);
    expect(SILL.x0 - FOOT.x - CAGE.half).toBeLessThan(.12); expect(LOW - Y).toBeLessThan(.05); let n = 0; const { look } = shapes({ phone: false }); for (const s of [...Object.values(look.shapes), look.green, look.cloth, look.awnings, look.goods, look.wet]) n += s?.triangles ?? 0; expect(n).toBeLessThan(150_000);
  });
});

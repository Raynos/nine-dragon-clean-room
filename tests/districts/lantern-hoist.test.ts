// The hoist from the round tower's bridge to the Lantern Terrace, ridden with the real body: from the bridge into the cage, up and out on the boards to the paving, and down again; it comes for whoever waits at
// either end; nobody who only walks or runs falls off the boards, the bridge or out of the cage; and nobody stands in a thing.
import { beforeAll, describe, expect, it } from 'vitest';
import type { Extra, Game } from '../../pages/one/types';
import { Physics } from '../../src/core/physics';
import { Place, type Solid } from '../../src/core/place';
import { Rides } from '../../src/core/rides';
import { card } from '../../src/districts/lantern-hoist/card';
import { card as lanternTerrace } from '../../src/districts/lantern-terrace/card';
import { people } from '../../src/districts/lantern-hoist/people';
import { lift } from '../../src/districts/lantern-hoist/ride';
import { ground, shapes, stood } from '../../src/districts/lantern-hoist/shapes';
import { BRIDGE, FOOT, GAP, HIGH, LOW, over, SILL, TOP, Y } from '../../src/districts/lantern-hoist/where';
import { M } from '../../src/metrics';
import { CodePad } from '../../src/move/climb-bot';
import { Climber } from '../../src/move/climber';

let place: Place, extra: Extra, rides: Rides; const MID = (GAP[0] + GAP[1]) / 2, hero: { pos: { x: number; y: number; z: number }; grounded: boolean } = { pos: { ...FOOT }, grounded: false };
const slab = (x: number, z: number, hx: number, hz: number, y: number, deg = 0): Solid => { const t = deg * Math.PI / 180; return { tone: 'floor', x, y: y - .25, z, hx, hy: .25, hz, rot: { x: 0, y: Math.sin(t / 2), z: 0, w: Math.cos(t / 2) } }; };
beforeAll(async () => {
  // the city's own: the bridge's deck, the platform on the rock, and a piece of the terrace's paving
  const city = [slab(BRIDGE.x, BRIDGE.z, 21.75, 2.5, Y, BRIDGE.turn), slab(-49.4, 153.7, 4.85, 3.5, Y, -23), slab(-31.5, MID, 4.95, 4, TOP)];
  place = new Place(await Physics.create(), { solids: [...ground(), ...city], anchors: [], updrafts: [], labels: [], spawn: { x: -52.6, y: Y + .1, z: 154 } });
  rides = new Rides(place.phys, []); extra = lift().begin({ fight: { phys: place.phys }, rides, hero, sound: () => {} } as unknown as Game); place.phys.step(); place.phys.refreshQueries();
}, 60_000);
class Him {
  readonly pad = new CodePad(); readonly look = { yaw: 0, pitch: 0 }; readonly hero: Climber;
  constructor(x: number, y: number, z: number) { this.hero = new Climber(place, { x, y, z }, 0); this.waits(.3); }
  get y(): number { return this.hero.pos.y; }
  step(x = 0, z = 0): void { this.pad.now += M.tick; if (x || z) { this.look.yaw = Math.atan2(x, z) + Math.PI; this.pad.world(x, z, this.look); } else this.pad.world(0, 0, this.look); this.hero.tick(this.pad, this.look); rides.tick(this.hero); hero.pos = this.hero.pos; hero.grounded = this.hero.grounded; extra.tick?.(M.tick); place.phys.step(); }
  waits(s: number): void { for (let t = 0; t < s; t += M.tick) this.step(); }
  to(x: number, z: number, s = 8, near = .3): boolean { for (let t = 0; t < s; t += M.tick) { const a = x - this.hero.pos.x, b = z - this.hero.pos.z, d = Math.hypot(a, b); if (d < near) { this.step(); return true; } this.step(a / d * .6, b / d * .6); } return false; }
}
const ride = () => rides.rides[0]!, goes = (him: Him, stop: number, s = 60): number => { let t = 0; for (; t < s && ride().at !== stop; t += M.tick) him.step(); return t; };
describe('the hoist to the lanterns', () => {
  it('takes him from the tower\'s bridge up to the terrace, and he walks out on the paving', () => {
    const [bx, bz] = over(BRIDGE.from + .5, 0), him = new Him(bx, Y + .1, bz); expect(him.to(...over(-10, 0), 12, .5)).toBe(true); expect(him.to(...over(8, 0), 14, .5)).toBe(true); expect(him.to(...over(21, 0), 12, .5)).toBe(true); expect(him.to(FOOT.x - 2.8, FOOT.z)).toBe(true); expect(him.y).toBeCloseTo(Y, 1);
    goes(him, 0); him.waits(1.2); expect(him.to(FOOT.x, FOOT.z)).toBe(true); him.waits(.5); expect(ride().aboard).toBe(0); let low = 9, t = 0; for (; t < 60 && ride().at !== 1; t += M.tick) { him.step(); low = Math.min(low, him.y - ride().cars[0]!.pose.y); }
    expect(ride().at).toBe(1); expect(low).toBeGreaterThan(-.15); expect(t).toBeLessThan(25); him.waits(1.2); expect(him.to(SILL.x0 + 1, MID)).toBe(true); expect(him.to(-33, MID, 12)).toBe(true); expect(him.y).toBeCloseTo(TOP, 1); expect(ride().aboard).toBe(null);
  });
  it('comes for whoever waits above, and takes him down', () => {
    const him = new Him(-33, TOP + .1, MID); goes(him, 1, 1); ride().send('platform'); goes(him, 0); expect(him.to(SILL.x0 + .7, MID, 12)).toBe(true); expect(goes(him, 1)).toBeLessThan(20); him.waits(1.2); expect(him.to(FOOT.x, FOOT.z)).toBe(true); goes(him, 0); expect(ride().at).toBe(0); him.waits(1.2);
    expect(him.to(FOOT.x - 3, FOOT.z)).toBe(true); expect(him.y).toBeCloseTo(Y, 1); expect(ride().aboard).toBe(null);
  });
  it('lets nobody fall who only walks: off the boards, the bridge or the platform, or into the shaft while the cage is away', () => {
    const below = new Him(FOOT.x - 5, Y + .1, FOOT.z - 3); goes(below, 0); const above = new Him(SILL.x0 + 5, TOP + .1, MID); ride().send('platform');
    for (const [x, z] of [[0, 1], [0, -1]] as const) { above.to(SILL.x0 + 5, MID, 4, .4); for (let t = 0; t < 1.5; t += M.tick) above.step(x, z); expect(above.y, `boards ${z}`).toBeGreaterThan(TOP - .5); }
    for (const along of [-18, 0, 18]) for (const e of [-1, 1]) { const [x, z] = over(along, 0), [a, c] = over(along, e), him = new Him(x, Y + .1, z); for (let t = 0; t < 1.6; t += M.tick) him.step(a - x, c - z); expect(him.y, `bridge ${along} ${e}`).toBeGreaterThan(Y - .5); }
    for (const [dx, dz] of [[.9, .4], [.4, -.9], [-.4, .9], [.9, -.4]] as const) { const him = new Him(...((): [number, number, number] => { const [x, z] = over(24, -1.4); return [x, Y + .1, z]; })()); for (let t = 0; t < 3; t += M.tick) him.step(dx, dz); expect(him.y, `platform ${dx}, ${dz}`).toBeGreaterThan(Y - .5); }
  }, 60_000);
  it('has nobody who stands in a thing, and costs little', async () => {
    const all = stood().filter((b) => b.tone !== 'floor'), free = (p: { x: number; y: number; z: number }, more: number): boolean => !all.some((b) => { const yaw = b.rot ? 2 * Math.atan2(b.rot.y, b.rot.w) : 0, dx = p.x - b.x, dz = p.z - b.z; return b.y + b.hy > p.y + .3 && b.y - b.hy < p.y + 1.8 && Math.abs(dx * Math.cos(yaw) - dz * Math.sin(yaw)) <= b.hx + more && Math.abs(dx * Math.sin(yaw) + dz * Math.cos(yaw)) <= b.hz + more; });
    expect([...people.stands.map((q) => [q.id, q.at] as const), ...Object.entries(card.spots).map(([n, q]) => [n, q.at] as const)].filter(([, p]) => !free(p, .22)).map(([n]) => n)).toEqual([]); expect(LOW - Y).toBeLessThan(.05); expect(HIGH - TOP).toBeLessThan(.05);
    const { look } = await shapes({ phone: false }); let n = 0; for (const s of [...Object.values(look!.shapes), look!.green, look!.cloth, look!.awnings, look!.goods, look!.wet]) n += s?.triangles ?? 0; console.log('triangles', n); expect(n).toBeLessThan(150_000);
  }, 60_000);
});
it('the terrace, the tower and the hoist know the same ways', () => {
  const there = lanternTerrace.joins!.filter((j) => j.to === card.id), here = card.joins!.filter((j) => j.to === lanternTerrace.id); expect(there).toHaveLength(1); expect(here).toHaveLength(1);
  expect(Math.hypot(there[0]!.at.x - here[0]!.at.x, there[0]!.at.y - here[0]!.at.y, there[0]!.at.z - here[0]!.at.z)).toBeLessThan(1); expect(card.joins!.map((j) => j.to).sort()).toEqual(['lantern-terrace', 'round-tower']);
});

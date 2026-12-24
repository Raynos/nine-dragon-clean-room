// W8, from Temple Street to the Foundry (src/districts/temple-yard, slag-road): the lift ridden with the real body, down and up again; it comes back for whoever waits; nobody falls from the yard, the
// landing or the cage, running and leaping; and nobody stands in a thing. (The city's own ground is not here: it stands in for itself as a plain floor inside the measured rims.)
import { beforeAll, describe, expect, it } from 'vitest';
import type { Extra, Game } from '../../pages/one/types';
import { Physics } from '../../src/core/physics';
import { Place, type Solid } from '../../src/core/place';
import { Rides } from '../../src/core/rides';
import { card as road } from '../../src/districts/slag-road/card';
import { people as roadPeople } from '../../src/districts/slag-road/people';
import * as roadShapes from '../../src/districts/slag-road/shapes';
import { zone as roadZone } from '../../src/districts/slag-road/zone';
import { card as yard } from '../../src/districts/temple-yard/card';
import { people as yardPeople } from '../../src/districts/temple-yard/people';
import { lift } from '../../src/districts/temple-yard/ride';
import * as yardShapes from '../../src/districts/temple-yard/shapes';
import { CRACK, FOOT, HEAD, LOW, RIMS, Y } from '../../src/districts/temple-yard/where';
import { zone as yardZone } from '../../src/districts/temple-yard/zone';
import { M } from '../../src/metrics';
import { CodePad } from '../../src/move/climb-bot';
import { Climber } from '../../src/move/climber';

let place: Place, extra: Extra, rides: Rides; const hero: { pos: { x: number; y: number; z: number }; grounded: boolean } = { pos: { ...HEAD }, grounded: false };
/** the city's ground up here as it was measured: the lane west of the crack and the yard east of it, in slices of half a metre */
const across = (line: readonly (readonly [x: number, z: number])[], z: number): number[] => line.slice(1).flatMap(([bx, bz], i) => { const [ax, az] = line[i]!; return (z - az) * (z - bz) < 0 ? [ax + (bx - ax) * (z - az) / (bz - az)] : []; });
const slab = (x0: number, x1: number, z: number, y = Y): Solid => ({ tone: 'floor', x: (x0 + x1) / 2, y: y - .3, z, hx: (x1 - x0) / 2, hy: .3, hz: .26 });
const rim = (list: typeof RIMS): [number, number][] => list.flatMap(([ax, az, bx, bz]) => [[ax, az], [bx, bz]] as [number, number][]);
const city = (): Solid[] => {
  const out: Solid[] = [], north = rim(RIMS.slice(1, 2)), east = rim(RIMS.slice(2, 6)), south = rim(RIMS.slice(6, 8)), lane = rim(RIMS.slice(9));
  for (let z = 46; z < 98; z += .5) {
    const c = across(CRACK.map(([q, w]) => [w, q] as const), z)[0], e = across(CRACK.map(([q, , w]) => [w, q] as const), z)[0], w = -148 - Math.max(0, z - 46) * .75 - 6, end = c ?? across(lane, z)[0]; if (end !== undefined && z < 95.5) out.push(slab(w, end, z));
    const left = z < 90 ? e : across(south, z)[0], right = across(east, z)[0] ?? (z < 58.4 ? across(north, z)[0] : undefined), from = z < 58.4 && z > 50 ? e : left; if (from !== undefined && right !== undefined && right > from) out.push(slab(from, right, z));
  }
  return [...out, /* the house that closes the lane's end */ { tone: 'wall', x: -184, y: Y + 3, z: 96.4, hx: 3.4, hy: 3, hz: .5 }, { tone: 'floor', x: -160, y: LOW - .58, z: 95, hx: 25, hy: .5, hz: 14 }];
};
beforeAll(async () => {
  place = new Place(await Physics.create(), { solids: [...yardShapes.ground(), ...city()], anchors: [], updrafts: [], labels: [], spawn: { x: -174.8, y: Y + .1, z: 89 } });
  rides = new Rides(place.phys, []); extra = lift().begin({ fight: { phys: place.phys }, rides, hero, sound: () => { /* unheard here */ } } as unknown as Game); place.phys.step(); place.phys.refreshQueries();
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
describe('the brass lift', () => {
  it('takes him from the yard down to the slag road in a quarter of a minute, and he steps out', () => {
    const him = new Him(-174.8, Y + .1, 88.6); expect(him.to(HEAD.x, 92.6)).toBe(true); goes(him, 1); him.waits(1.2); expect(him.to(HEAD.x, HEAD.z)).toBe(true); him.waits(.5); expect(ride().aboard).toBe(0); let low = 9;
    for (let t = 0; t < 60 && ride().at !== 0; t += M.tick) { him.step(); low = Math.min(low, him.y - ride().cars[0]!.pose.y); } expect(ride().at).toBe(0); expect(low).toBeGreaterThan(-.1); him.waits(1.2); expect(him.to(-170, 95.4)).toBe(true); expect(him.y).toBeCloseTo(LOW - .08, 1);
  });
  it('comes for whoever waits above, and goes up again with whoever steps in below', () => {
    const up = new Him(-174.8, Y + .1, 92.4); expect(goes(up, 1)).toBeLessThan(20); expect(ride().at).toBe(1);
    const him = new Him(-170, LOW, 95.4); goes(him, 0); expect(ride().at).toBe(0); him.waits(1.2); expect(him.to(FOOT.x, FOOT.z)).toBe(true); expect(goes(him, 1)).toBeGreaterThan(8); him.waits(1.2); expect(him.to(HEAD.x, 90)).toBe(true); expect(him.to(-172, 87)).toBe(true); expect(him.y).toBeCloseTo(Y, 0);
  });
  it('lets nobody fall: from the rims, from the landing, over the crack, out of the cage on its way', () => {
    for (const [ax, az, bx, bz] of RIMS) { const x = (ax + bx) / 2, z = (az + bz) / 2, l = Math.hypot(bx - ax, bz - az), nx = (bz - az) / l, nz = -(bx - ax) / l; for (const [k, d] of [[0, 1], [.7, .7], [-.7, .7]] as const) { if (az === RIMS[0]![1] && k < 0) continue; /* (that way lies Temple Street, which is not here) */ const him = new Him(x - nx * 1.4, Y + .1, z - nz * 1.4); him.leaps(nx * d + (bx - ax) / l * k, nz * d + (bz - az) / l * k, 1.8); expect(him.y, `the rim at ${x.toFixed(1)}, ${z.toFixed(1)}, ${k}`).toBeGreaterThan(Y - 1); } }
    for (const [x, z] of [[-1, 0], [1, 0], [0, 1], [.7, .7], [-.7, .7]] as const) { const him = new Him(HEAD.x, Y + .1, 92.8); him.leaps(x, z, 1.8); expect(him.y, `the landing, ${x}, ${z}`).toBeGreaterThan(Y - 1); }
    for (const [z, w, e] of CRACK.slice(2)) { const him = new Him(w - 1.5, Y + .1, z); him.to(e + 1.5, z, 4); expect(him.y, `the crack at ${z}`).toBeGreaterThan(Y - .3); }
    const him = new Him(HEAD.x, Y + .1, 92.4); goes(him, 1); him.waits(1.2); him.to(HEAD.x, HEAD.z); for (let t = 0; t < 8 && ride().at !== null; t += M.tick) him.step(); for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) him.leaps(x, z, 1.5); expect(him.y - ride().cars[0]!.pose.y).toBeGreaterThan(-.2);
  });
});
const yawOf = (b: Solid): number => (b.rot ? 2 * Math.atan2(b.rot.y, b.rot.w) : 0), within = (b: Solid, x: number, z: number, more: number): boolean => { const yaw = yawOf(b), dx = x - b.x, dz = z - b.z; return Math.abs(dx * Math.cos(yaw) - dz * Math.sin(yaw)) <= b.hx + more && Math.abs(dx * Math.sin(yaw) + dz * Math.cos(yaw)) <= b.hz + more; };
describe.each([{ card: yard, people: yardPeople, zone: yardZone, made: yardShapes, y: Y }, { card: road, people: roadPeople, zone: roadZone, made: roadShapes, y: 64 }])('$card.id', ({ card, people, zone, made, y }) => {
  const thing = (x: number, z: number, more: number): Solid | undefined => made.stood().find((b) => b.tone !== 'floor' && Math.abs(b.y - b.hy - y) < 1 && within(b, x, z, more));
  it('has nobody and none of its places in a thing', () => {
    for (const s of people.stands) if (s.role !== 'sitter') expect(thing(s.at.x, s.at.z, .2), s.id).toBeUndefined();
    for (const r of people.rounds) r.along.slice(1).forEach((b, i) => { const a = r.along[i]!, n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / .2); for (let k = 0; k <= n; k++) expect(thing(a.x + (b.x - a.x) * k / n, a.z + (b.z - a.z) * k / n, .25), `${r.id} ${i} ${k}`).toBeUndefined(); });
    for (const [name, { at }] of Object.entries(card.spots)) expect(thing(at.x, at.z, .25), name).toBeUndefined(); for (const c of zone.camps) for (const m of c.bands.flat()) expect(thing(m.at.x, m.at.z, .4), `${m.at.x}`).toBeUndefined();
  });
  it('is cheap', () => { const { look, lamps } = made.shapes({ phone: false }); let n = 0; for (const s of [...Object.values(look.shapes), look.green, look.cloth, look.awnings, look.goods, look.wet]) n += s?.triangles ?? 0; console.log(card.id, n, 'triangles,', lamps.length, 'lamps'); expect(n).toBeLessThan(400_000); expect(lamps.length).toBeLessThan(120); });
});

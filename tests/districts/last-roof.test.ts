// Under the Last Roof (Z13c): its rooms lie inside the city's own tower and are cut out of it; the real body goes from the rock through the door up all nine floors, by stairs, belts, boards and rams, and
// out over the roof's edge; the last gate holds while the Governor stands; and nobody and nothing stands inside something.
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { beforeAll, describe, expect, it } from 'vitest';
import { Physics } from '../../src/core/physics';
import { Place, type Solid } from '../../src/core/place';
import { Rides } from '../../src/core/rides';
import { card } from '../../src/districts/last-roof/card';
import { machines, runs, type Machines } from '../../src/districts/last-roof/moving';
import { people } from '../../src/districts/last-roof/people';
import { edge, ground, shapes } from '../../src/districts/last-roof/shapes';
import { CARVED, FLIGHTS, FLOORS, GALLERY, HOLES, LIFTS, PLATES, ROOF, STANDS, lane, x, z } from '../../src/districts/last-roof/where';
import { zone } from '../../src/districts/last-roof/zone';
import { M } from '../../src/metrics';
import { CodePad } from '../../src/move/climb-bot';
import { Climber } from '../../src/move/climber';
import type { Packed } from '../../src/page/city-file';
import { builtCity } from '../../src/page/city-file';
import { carve } from '../../src/zone/city/undress';

let place: Place, rides: Rides, m: Machines, left = 0, tower: Solid[] = []; const W = [-216.1, -182.9, -156.5, -131.9] as const;
beforeAll(async () => {
  const now = JSON.parse(readFileSync('pages/city/now.json', 'utf8')) as { file: string }, file = JSON.parse(gunzipSync(readFileSync(`.vite/films/${now.file.split('/').pop()!}`)).toString()) as Packed & { city: { pieces: Parameters<typeof carve>[0][] } }, raw = file as unknown as { pieces?: Parameters<typeof carve>[0][] }, holder = raw.pieces ? raw : (file.city as typeof raw);
  // (the same cut that the city gets, src/zone/city/undress.ts, for this card alone: it is still shut)
  const before = holder.pieces!.length; for (const b of CARVED) { let n = 0; holder.pieces = holder.pieces!.flatMap((p) => { const q = carve(p, b); if (q) n++; return q ?? [p]; }); left += n === 1 ? 0 : 1; } expect(holder.pieces!.length).toBeGreaterThan(before); (holder as unknown as { counts: { pieces: number } }).counts.pieces = holder.pieces!.length;
  const all = builtCity(file as never, JSON.parse(readFileSync('pages/city/places.json', 'utf8')) as never).geo.solids; tower = all.filter((b) => { const r = Math.hypot(b.hx, b.hz); return b.x + r > W[0] - 4 && b.x - r < W[1] + 2 && b.z + r > W[2] - 9 && b.z - r < W[3] + 2 && b.y + b.hy > 398; });
  place = new Place(await Physics.create(), { solids: [...tower, ...ground()], anchors: [], updrafts: [], labels: [], spawn: { x: -200, y: 401, z: -160 } }); m = machines(place.phys); rides = new Rides(place.phys, []); rides.rides.push(...[...m.lifts, ...m.plates, ...m.rams]); place.phys.step(); place.phys.refreshQueries();
}, 90_000);
class Him {
  readonly pad = new CodePad(); readonly look = { yaw: 0, pitch: 0 }; readonly hero: Climber;
  constructor(a: number, y: number, c: number) { this.hero = new Climber(place, { x: x(a), y: y + .1, z: z(c) }, 0); (this.hero.catches.belts as unknown[]).push(...m.belts); this.waits(.3); }
  get y(): number { return this.hero.pos.y; } get a(): number { return this.hero.pos.x - x(0); } get c(): number { return this.hero.pos.z - z(0); } get at(): string { return `a ${this.a.toFixed(1)}, y ${this.y.toFixed(1)}, c ${this.c.toFixed(1)}`; }
  step(dx = 0, dz = 0): void { this.pad.now += M.tick; if (dx || dz) { this.look.yaw = Math.atan2(dx, dz) + Math.PI; this.pad.world(dx, dz, this.look); } else this.pad.world(0, 0, this.look); this.hero.tick(this.pad, this.look); rides.tick(this.hero); runs(m, this.hero.pos, M.tick); place.phys.step(); }
  waits(s: number): void { for (let t = 0; t < s; t += M.tick) this.step(); }
  until(is: () => boolean, s: number): boolean { for (let t = 0; t < s; t += M.tick) { if (is()) return true; this.step(); } return is(); }
  to(a: number, c: number, s = 9, near = .35): boolean { for (let t = 0; t < s; t += M.tick) { const dx = a - this.a, dz = c - this.c, d = Math.hypot(dx, dz); if (d < near) { this.step(); return true; } this.step(dx / d * .9, dz / d * .9); } return false; }
  way(what: string, y: number, ...all: readonly (readonly [number, number])[]): void { for (const [a, c] of all) expect(this.to(a, c), `${what}: to ${a}, ${c}; he is at ${this.at}`).toBe(true); expect(this.y, `${what}: ${this.at}`).toBeCloseTo(y, 0); }
  climbs(id: string): void { const f = FLIGHTS.find((q) => q.id === id)!, [c0, c1] = lane(f), c = (c0 + c1) / 2, end = f.a + f.way * Math.round((f.y1 - f.y0) / .18) * .28; this.way(`stair ${id}`, f.y1, [f.a - f.way * .7, c], [end + f.way * .7, c]); }
  jumps(dx: number, dz: number): void { this.step(dx, dz); this.pad.press('jump'); this.step(dx, dz); this.step(dx, dz); this.pad.release('jump'); }
}
const [F1, F2, F3, F4, F5, F6, F7, F8, F9, TOP] = FLOORS;
describe('under the last roof', () => {
  it('is cut out of the city\'s own tower, each room and opening out of one block', () => { expect(left).toBe(0); expect(HOLES.length).toBe(9); });
  it('lets him in from the rock and up to the third floor by stairs', () => {
    const him = new Him(13.05, 400.2, -6); him.way('in', F1, [13.05, -2], [13.05, 2], [5, 15]); him.climbs('one'); him.way('through the stores', F2, [18, 9.4], [13, 9.4], [2, 4.4], [1.1, 1.4]); him.climbs('two');
  });
  it('makes him walk against the belts, and carries him up on a board', () => {
    const him = new Him(16, F3, 4); him.way('to the belts', F3, [14, 9.25]); const from = him.a; him.until(() => him.a < 14 - 3 || false, .1); expect(from).toBeGreaterThan(13); expect(him.to(3.6, 9.25, 14), him.at).toBe(true); const still = new Him(9, F3, 5); still.waits(1); expect(still.a).toBeGreaterThan(11);
    him.way('on the board', F3, [2.2, 9.25]); expect(him.until(() => m.lifts[0]!.at === 1, 20)).toBe(true); expect(him.y).toBeCloseTo(F4, 0); him.way('off it', F4, [6, 9.4], [12, 9.4], [22, 14.6], [25.8, 17]); him.climbs('four');
  });
  it('has him cross on four boards that go to and fro, and climb again when he falls', () => {
    const him = new Him(16.6, F5, 3.6); him.climbs('ledge'); him.way('on the gallery', GALLERY.y, [4.4, 9.25]);
    for (const [i, a] of [...PLATES.a, 24].entries()) {
      const c = (): number => (i < PLATES.a.length ? z(0) * -1 + m.plates[i]!.cars[0]!.pose.z : him.c); /* (he waits at the edge until the next one is beside him, and leaps) */
      const beside = him.until(() => { const d = c() - him.c; if (i === 0 && Math.abs(d) > .5) him.step(0, Math.sign(d) * .3); return Math.abs(c() - him.c) < .55; }, 30); expect(beside, `plate ${i}: ${him.at}`).toBe(true);
      const go = a - .2; him.jumps(1, 0); expect(him.until(() => { him.step(him.a < go ? 1 : 0, 0); return him.a >= go - .2 && him.hero.grounded; }, 3), `plate ${i}: ${him.at}`).toBe(true); expect(him.y, `plate ${i}: ${him.at}`).toBeGreaterThan(GALLERY.y - .4); him.waits(.1);
    }
    him.climbs('five'); him.way('to the blades', F6, [11, 14], [14, 9.4], [20, 9.4], [25.6, 4], [25.9, 1.4]); him.climbs('six');
    const fallen = new Him(9.57, GALLERY.y, 15.8); fallen.waits(2); expect(fallen.y).toBeLessThan(F5 + 2.4); fallen.way('back to the stair', F5, [8.4, 13], [8.4, 5], [16.4, 4.6]); fallen.climbs('ledge');
  }, 60_000);
  it('has him get up in the tower when he is beaten in it: a floor below the hall, or else at the door', async () => {
    const { nearest } = await import('../../src/zone/city/marks'), { card } = await import('../../src/districts/last-roof/card'), { rise, hall, stove, lockers, door } = card.spots;
    expect(nearest(hall!.at).at).toEqual(card.spots['rise 2']!.at); for (const m of [stove, lockers, door]) expect(nearest(m!.at).at).toEqual(rise!.at);
  });
  it('has rams that push and never crush, a second board, and the hall', () => {
    const him = new Him(11, F7, 4.4); him.way('before the rams', F7, [13, 9.25]); him.to(15.4, 9.25, 2); him.waits(6); expect(him.y).toBeGreaterThan(F7 - .1); expect(him.y).toBeLessThan(F7 + 3); expect(him.to(23, 9.25, 20), him.at).toBe(true);
    him.way('on the board', F7, [24.9, 9.25]); expect(him.until(() => m.lifts[1]!.at === 1, 20)).toBe(true); him.way('to the stove', F8, [20, 9.25], [18, 14.4], [17.7, 17]); him.climbs('eight'); him.way('through the hall', F9, [4, 14], [6, 11.3], [13, 11.3], [20.5, 11.3], [24, 6], [24.8, 1.4]); him.climbs('roof'); him.way('to the plank', TOP, [6.65, 1.2]);
    for (let t = 0; t < 3; t += M.tick) him.step(0, -1); expect(him.hero.pos.z, him.at).toBeLessThan(W[2] - 1);
  }, 60_000);
  it('has nobody and nothing standing in something', () => {
    const all = [...ground(), ...tower.filter((b) => b.y > TOP && b.hx < 9)], free = (p: { x: number; y: number; z: number }, more: number): Solid | undefined => all.find((b) => !b.rot && b.y + b.hy > p.y + .12 && b.y - b.hy < p.y + 1.7 && Math.abs(p.x - b.x) < b.hx + more && Math.abs(p.z - b.z) < b.hz + more);
    for (const [name, { at }] of Object.entries(card.spots)) expect(free(at, .2), name).toBeUndefined(); for (const c of zone.camps) for (const f of c.bands.flat()) { expect(free(f.at, .4), `${c.id} ${f.own?.name}`).toBeUndefined(); expect(f.at.x > c.box.min.x && f.at.x < c.box.max.x && f.at.z > c.box.min.z && f.at.z < c.box.max.z, c.id).toBe(true); } for (const p of people.stands) if (p.role !== 'sitter') expect(free(p.at, .15), p.id).toBeUndefined();
    for (const [i, a0, a1, c0, c1] of STANDS) for (const h of HOLES.filter((q) => q.i === i)) expect(a1 < h.a0 || a0 > h.a1 || c1 < h.c0 || c0 > h.c1, `${i}: ${a0}`).toBe(true); expect(LIFTS.length + ROOF).toBe(11);
  });
  it('has no railing of the kit\'s, and the kit takes that', async () => { expect((await edge.railing()).things).toEqual([]); });
  it('is drawn from few triangles', () => { const { look } = shapes({ phone: false }); let n = 0; for (const s of [...Object.values(look.shapes), look.green, look.cloth, look.awnings, look.goods, look.wet]) n += s?.triangles ?? 0; expect(n).toBeGreaterThan(3000); expect(n).toBeLessThan(200_000); });
});

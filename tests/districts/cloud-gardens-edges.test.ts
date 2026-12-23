// Nobody leaves Cloud Gardens over a railing by a jump: tried with the real body on the garden's own solids, running, with one leap and with two, at every
// metre of every railing over the drop. From the upper landing down into the garden he may.
import { beforeAll, expect, it } from 'vitest';
import { Physics } from '../../src/core/physics';
import { Place, type Solid } from '../../src/core/place';
import { DROPS } from '../../src/districts/cloud-gardens/rails';
import { shapes } from '../../src/districts/cloud-gardens/shapes';
import { STAIR, TOP, Y } from '../../src/districts/cloud-gardens/where';
import { M } from '../../src/metrics';
import { CodePad } from '../../src/move/climb-bot';
import { Climber } from '../../src/move/climber';

const OUT = { east: [1, 0], west: [-1, 0], north: [0, 1], south: [0, -1] } as const;
const box = (tone: Solid['tone'], x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): Solid => ({ tone, x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, hz: (z1 - z0) / 2 });
/** the city's own under it: the garden's slab, the pier and the landing on it, the half landing, both flights with their steps and railings, the tea house */
const city = (): Solid[] => [
  box('floor', 205.92, 235.4, 411.4, Y, -143.52, -117), box('wall', 228.3, 235.3, 411.4, 421, -122.22, -116.82), box('floor', 227.7, 235.9, 421, TOP, -122.82, -117.74), box('floor', 233.1, 235.3, Y, 416.8, -132.49, -130.59), box('wall', 226.8, 232.8, Y, Y + 4, -131.62, -122.62),
  ...STAIR.flights.flatMap(({ z: [a, b], y: [low, high], n }) => Array.from({ length: n }, (_, i): Solid[] => { const z0 = a + (b - a) * i / n, z1 = a + (b - a) * (i + 1) / n, y = low + (high - low) * (i + 1) / n; return [box('floor', STAIR.rail[0], STAIR.rail[1], y - .3, y, z0, z1), ...STAIR.rail.map((x) => box('wall', x - .05, x + .05, y - .1, y + .95, z0, z1))]; }).flat()),
];
/** how high the floor is where he starts */
const floorAt = (x: number, z: number): number => { if (x > 233.2) for (const { z: [a, b], y: [low, high] } of STAIR.flights) if (z > a && z < b) return low + (high - low) * (z - a) / (b - a); return x > 233.1 && z > -132.6 && z < -130.5 ? 416.8 : z > -122.6 && z < -117.8 && x > 227.7 ? TOP : Y; };
/** every metre: where he leaps, and which way */
const TRIES = DROPS.flatMap(({ from: [a, b], to: [c, d], out }, k) => { const long = Math.hypot(c - a, d - b), n = Math.max(1, Math.round(long)); return Array.from({ length: n }, (_, i) => { const t = (i + .5) / n; return { k, x: a + (c - a) * t, z: b + (d - b) * t, out: OUT[out] }; }); });
const places: Place[] = [];
beforeAll(async () => { const mine = shapes({ phone: false }).ground!.solids as Solid[]; for (const own of [false, true]) { const p = new Place(await Physics.create(), { solids: [...city(), ...mine.filter((q) => own || !q.edge)], anchors: [], updrafts: [], labels: [], spawn: { x: 216, y: Y, z: -124 } }); p.phys.step(); p.phys.refreshQueries(); places.push(p); } }, 60_000);
/** where he ends, after running from `x, z` towards `out` and jumping once, or `twice` */
function ends(place: Place, x: number, y: number, z: number, out: readonly [number, number], twice: boolean, secs = 2.4, jumps = true): { x: number; y: number; z: number; low: number } {
  const h = new Climber(place, { x, y: y + .05, z }, 0), pad = new CodePad(), look = { yaw: Math.atan2(out[0], out[1]) + Math.PI, pitch: 0 }; let low = y;
  for (let t = 0, n = 0; t < secs; t += M.tick, n++) { pad.now += M.tick; if (n > 10) pad.world(out[0], out[1], look); if (jumps && (n % 60 === 16 || (twice && n % 60 === 34))) pad.press('jump'); else if (n % 5 === 0) pad.release('jump'); h.tick(pad, look); place.phys.step(); low = Math.min(low, h.pos.y); if (h.pos.y < Y - 5) break; }
  return { x: h.pos.x, y: h.pos.y, z: h.pos.z, low };
}
it('a leap at a railing does not take him over it, and without the edge it does', () => {
  const back = (t: (typeof TRIES)[number]): number => (t.out[0] > 0 && t.z < -122.6 && t.x > 235 ? 1 : /* (the strip behind the pier is narrow) */ t.out[1] > 0 && t.z > -116 && t.x > 228 ? .75 : 2.2);
  const over = (place: Place): string[] => TRIES.flatMap((t) => [false, true].filter((twice) => { const x = t.x - t.out[0] * back(t), z = t.z - t.out[1] * back(t); return ends(place, x, floorAt(x, z), z, t.out, twice).low < Y - 1; }).map((twice) => `${t.k}: ${t.x.toFixed(1)}, ${t.z.toFixed(1)}${twice ? ', twice' : ''}`));
  const free = over(places[0]!); console.log(TRIES.length, 'places; over without the edge:', free.length, 'at railings', [...new Set(free.map((q) => q[0]))].join(' '));
  expect(over(places[1]!)).toEqual([]); expect(free.length).toBeGreaterThan(20);
}, 110_000);
it('from the upper landing he may jump west and south, and comes down in the garden', () => {
  for (const twice of [false, true]) for (const [x, z, out] of [[230.4, -120.2, OUT.west], [230.6, -120.4, OUT.south]] as const) { const e = ends(places[1]!, x, TOP, z, out, twice, 4); expect(e.y, JSON.stringify(e)).toBeLessThan(TOP - 2); expect(e.low, JSON.stringify(e)).toBeGreaterThan(Y - .2); }
});
it('on foot there is no way behind the pier, and who gets over the wall by kicks does not fall there', () => {
  const e = ends(places[1]!, 226.6, Y, -116.4, OUT.east, false, 3, false); expect(e.x).toBeLessThan(228.1);
  for (const twice of [false, true]) expect(ends(places[1]!, 226.6, Y, -116.4, OUT.east, twice, 8).low).toBeGreaterThan(Y - .2);
});

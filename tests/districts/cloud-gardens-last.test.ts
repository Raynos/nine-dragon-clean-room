// The footbridge and the last lawn of Cloud Gardens, tried with the real body on their own solids and the city's slabs: nobody leaves them over an edge, by one leap or
// by two, and on foot he comes from the landing over the bridge to the pool.
import { beforeAll, expect, it } from 'vitest';
import { Physics } from '../../src/core/physics';
import { Place, type Solid } from '../../src/core/place';
import { LINE, RAILINGS, footSolids } from '../../src/districts/cloud-gardens/foot';
import { BACK, FRONT, MIDDLE, POOL, inCity, lastSolids } from '../../src/districts/cloud-gardens/last';
import { steps, wades } from '../../src/districts/cloud-gardens/pool';
import { zone } from '../../src/districts/cloud-gardens/zone';
import { ground } from '../../src/districts/tea-terraces/shapes';
import { STANDS } from '../../src/districts/tea-terraces/stands';
import { GridNav } from '../../src/foes/nav';
import { TOP, type XZ } from '../../src/districts/cloud-gardens/where';
import { M } from '../../src/metrics';
import { CodePad } from '../../src/move/climb-bot';
import { Climber } from '../../src/move/climber';

const slab = (x: number, top: number, z: number, long: number, high: number, wide: number, turn: number): Solid => ({ tone: 'floor', x, y: top - high / 2, z, hx: long / 2, hy: high / 2, hz: wide / 2, rot: { x: 0, y: Math.sin(turn * Math.PI / 360), z: 0, w: Math.cos(turn * Math.PI / 360) } });
/** the city's own: both lengths of steel, the pillar's head, the large slab and the five before it, the landing */
const city: readonly Solid[] = [
  slab(228.59, TOP, -104.64, 25.95, 2.2, 2.2, -95.1), slab(233.3, TOP, -75.9, 27.7, 2.2, 2.2, -67.3), slab(227.3, TOP, -90.1, 2.6, 2.2, 2.6, -81), slab(231.8, TOP, -120.3, 8.2, .6, 5.1, 0),
  slab(MIDDLE.x, MIDDLE.y, MIDDLE.z, 35.6, .6, 12.4, MIDDLE.turn), ...([[231.41, -30.55], [230.21, -37.24], [229.01, -43.93], [227.81, -50.62], [226.61, -57.32]] as const).map(([x, z]) => slab(x, MIDDLE.y, z, 6.82, .6, 6.88, MIDDLE.turn)),
];
interface Try { name: string; at: XZ; y: number; out: XZ }
const n = (from: XZ, to: XZ): XZ => { const l = Math.hypot(to[0] - from[0], to[1] - from[1]); return [(to[0] - from[0]) / l, (to[1] - from[1]) / l]; };
/** every metre and a half of the bridge's railings, from the middle of the way outward; and round the lawn from 2 m inside */
const TRIES: readonly Try[] = [
  ...RAILINGS.flatMap((r, k) => { const [ux, uz] = n(r.from, r.to), out: XZ = [-uz * r.side, ux * r.side], many = Math.floor(r.long / 1.5); return Array.from({ length: many }, (_, i): Try => { const t = (i + .5) / many * r.long; return { name: `railing ${k}, ${t.toFixed(1)} m`, at: [r.from[0] + ux * t - out[0] * 1.2, r.from[1] + uz * t - out[1] * 1.2], y: TOP, out }; }); }),
  ...Array.from({ length: 22 }, (_, i): Try => { const x = FRONT.x0 + 1 + i * 1.52; return { name: `valley, x ${x.toFixed(1)}`, at: inCity(x, FRONT.z0 + 2.2), y: MIDDLE.y, out: n(inCity(0, 0), inCity(0, -1)) }; }),
  ...[-1, 1].flatMap((e) => Array.from({ length: 12 }, (_, i): Try => { const z = -12.3 + i * 1.5, end = (z < -6.2 ? FRONT : BACK)[e < 0 ? 'x0' : 'x1']; return { name: `${e < 0 ? 'north' : 'south'} end, z ${z.toFixed(1)}`, at: inCity(end - e * 2.4, z), y: MIDDLE.y, out: n(inCity(0, 0), inCity(e, 0)) }; })),
];
const places: Place[] = [];
beforeAll(async () => { for (const own of [false, true]) { const p = new Place(await Physics.create(), { solids: [...city, ...[...footSolids(), ...lastSolids(), /* (what begins behind its north end) */ ...(STANDS ? ground() : [])].filter((q) => own || !q.edge)], anchors: [], updrafts: [], labels: [], spawn: { x: 230, y: TOP, z: -120 } }); p.phys.step(); p.phys.refreshQueries(); places.push(p); } }, 60_000);
/** the lowest he gets, running from there towards `out` and leaping once, or twice */
function lowest(place: Place, { at: [x, z], y, out }: Try, twice: boolean): number {
  const h = new Climber(place, { x, y: y + .05, z }, 0), pad = new CodePad(), look = { yaw: Math.atan2(out[0], out[1]) + Math.PI, pitch: 0 }; let low = y;
  for (let t = 0, k = 0; t < 2.4; t += M.tick, k++) { pad.now += M.tick; if (k > 8) pad.world(out[0], out[1], look); if (k % 60 === 14 || (twice && k % 60 === 32)) pad.press('jump'); else if (k % 5 === 0) pad.release('jump'); h.tick(pad, look); place.phys.step(); low = Math.min(low, h.pos.y); if (low < y - 4) break; }
  return low;
}
it('no leap takes him over an edge, and without the unseen edges some do', () => {
  const over = (place: Place): string[] => TRIES.flatMap((t) => [false, true].filter((twice) => lowest(place, t, twice) < t.y - 1).map((twice) => t.name + (twice ? ', twice' : '')));
  const free = over(places[0]!); console.log(TRIES.length, 'places; over without the edges:', free.length); expect(over(places[1]!)).toEqual([]); expect(free.length).toBeGreaterThan(20);
}, 110_000);
it('as he is in the city, where nothing unseen holds him, he runs through no railing: the drawn stone stops him. Only the pool is open, where it ends in the sky', () => {
  const through = TRIES.filter((t) => !(t.name.startsWith('valley') && Math.abs(Number(t.name.split('x ')[1])) < POOL.x1 + POOL.rim + .8)).filter(({ at: [x, z], y, out }) => {
    const h = new Climber(places[1]!, { x, y: y + .05, z }, 0), pad = new CodePad(), look = { yaw: Math.atan2(out[0], out[1]) + Math.PI, pitch: 0 }; h.roams = true; let low = y;
    for (let k = 0; k < 2 / M.tick; k++) { pad.now += M.tick; if (k > 8) pad.world(out[0], out[1], look); h.tick(pad, look); places[1]!.phys.step(); low = Math.min(low, h.pos.y); } return low < y - 1;
  }).map((t) => t.name);
  expect(through).toEqual([]);
}, 60_000);
it('on foot he comes from the landing over the bridge and along the lawn to the pool, and through the water', () => {
  // (five times, stepping onto the steel at another place each time: between the city's landing and its steel is a gap)
  for (const x0 of [229, 229.4, 229.7, 229.9, 230.4]) {
  const place = places[1]!, h = new Climber(place, { x: x0, y: TOP + .05, z: -119.6 }, 0), pad = new CodePad(), way: XZ[] = [...LINE.slice(0, 2), inCity(16.4, 3.1), inCity(0, 3.2), inCity(0, POOL.z1 + 1), inCity(0, POOL.z0 + 1.5)]; let t = 0;
  for (const [x, z] of way) { const until = t + 20; while (Math.hypot(h.pos.x - x, h.pos.z - z) > .5 && t < until) { const d = n([h.pos.x, h.pos.z], [x, z]), look = { yaw: Math.atan2(d[0], d[1]) + Math.PI, pitch: 0 }; pad.now += M.tick; pad.world(d[0], d[1], look); h.tick(pad, look); place.phys.step(); t += M.tick; } expect(Math.hypot(h.pos.x - x, h.pos.z - z), `to ${x.toFixed(1)}, ${z.toFixed(1)}: he stands at ${h.pos.x.toFixed(1)}, ${h.pos.y.toFixed(1)}, ${h.pos.z.toFixed(1)}`).toBeLessThan(.6); }
  expect(h.pos.y).toBeCloseTo(MIDDLE.y, 0);
  }
}, 60_000);
it('whoever wades makes a ring for every step, and who stands beside the pool or leaps over it makes none', () => {
  const rings: number[] = [], walk = steps({ ring: (_x, _z, s = 1) => { rings.push(s); } }), at = (x: number, z: number, up = 0): { x: number; y: number; z: number } => { const [a, b] = inCity(x, z); return { x: a, y: MIDDLE.y + up, z: b }; };
  expect(wades(at(0, POOL.z1 - .3))).toBe(true); expect(wades(at(0, POOL.z1 + .3))).toBe(false); for (let i = 0; i <= 60; i++) walk(1 / 60, at(-4 + i * .05, -7)); expect(rings.length).toBe(4); expect(Math.max(...rings.slice(1))).toBeLessThanOrEqual(1);
  rings.length = 0; for (let i = 0; i <= 60; i++) walk(1 / 60, at(-1 + i * .05, -7, .8)); expect(rings).toEqual([]);
});
it('the head gardener and his guards have floor under all of their round, and nothing stands in it', () => {
  const place = places[1]!, camp = zone.camps.find((c) => c.walks)!, nav = new GridNav(place.phys, camp.roof!), { by } = camp.walks!; expect(Math.hypot(by.x, by.z)).toBeGreaterThan(12); expect(by.y).toBe(0);
  for (const f of camp.bands.flat()) for (let k = 0; k <= 1; k += .02) {
    const p = { x: f.at.x + by.x * k, y: f.at.y, z: f.at.z + by.z * k }, { min, max } = camp.box; expect(p.x > min.x + 1 && p.x < max.x - 1 && p.z > min.z + 1 && p.z < max.z - 1).toBe(true);
    for (const q of lastSolids()) { const c = q.rot ? 1 - 2 * q.rot.y ** 2 : 1, w = q.rot ? 2 * q.rot.y * q.rot.w : 0, dx = p.x - q.x, dz = p.z - q.z; expect(Math.abs(dx * c - dz * w) < q.hx + .45 && Math.abs(dx * w + dz * c) < q.hz + .45, `${k.toFixed(2)} of the way, at ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`).toBe(false); }
  }
  const one = camp.bands[0]![0]!.at; expect(nav.path(one, { x: one.x + by.x, y: one.y, z: one.z + by.z })).toBeTruthy();
});

// The way over the southern bridge: a flight of steps along the bank on either side, and beyond the river the small landing it comes down to, between the
// bank and the fences of the back yards. From there the way goes on south along the water (src/districts/river-bank).
import type { Solid } from '../../core/place';
import { WARM, lantern, rail } from '../../look/parts/parts';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { dice } from '../../look/stand/street';
import { BANK, OUT, STREET, by } from './where';

const RAD = 180 / Math.PI, DECK = 67.8, N = 22, RUN = 0.32, HALF = 0.92, RISE = (DECK - STREET) / N;
/** each flight: the middle of its head at the deck's edge, and the way it goes down (0: to the south). The western one keeps to the bank, which slants */
const FLIGHTS = [{ x: -59.12, z: -80.02, down: -0.262 }, { x: -41.15, z: -80.02, down: 0 }] as const;
/** The eastern flight's side toward the yards ends six steps before its foot, with one broad step beside it: between its end and the first house are 50 cm, and behind them the way to the floating market */
const SIDE = { steps: 16, wide: .5, high: .35, to: 6.75 } as const, sideOf = (down: number, k: number): number => (down === 0 && k > 0 ? SIDE.steps : N);
/** where the bridge's southern parapet is open for them, and how far its end reaches over its last pier, so that one can turn there */
export const OPEN = [[-60.1, -58.1], [-42.15, -40.1]] as const, ENDS = { west: -60.3, east: -39.9 } as const;
/** the landing: from the fence in the north to the way out, whose shutter or gate spans it from the river to the first house */
const LAND = { north: -86.2, south: OUT.at.z, east: -38.3 } as const, HOUSE = { x: -39.5, z: -73.6 } as const, shore = (z: number): number => { let at = z; for (let i = 0; i < 6; i++) at += z - by(at, -BANK - 0.1).z; return by(at, -BANK - 0.1).x; };

const STONE: Paint = { scan: 'concrete-stained', tint: [0.7, 0.66, 0.58], grime: 0.9, wet: 0.6 }, WET: Paint = { scan: 'concrete-stained', tint: [0.34, 0.38, 0.28], grime: 1, wet: 0.9 }, IRON: Paint = { scan: 'metal-flaking', tint: [0.42, 0.4, 0.38], grime: 0.8, wet: 0.5 }, WOOD: Paint = { scan: 'wood-dark', tint: [1, 0.74, 0.5], grime: 0.6, wet: 0.3 };
/** in the eastern fence, the way to the floating market */ const GAP = { from: -78.6, to: -75.6 } as const;
/** the fences: along the north, and along the east as far as the first house, but for that gap */
const FENCES: readonly Run[] = [[[-42.1, LAND.north], [LAND.east, LAND.north]], [[LAND.east, LAND.north], [LAND.east, GAP.from]], [[LAND.east, GAP.to], [LAND.east, HOUSE.z]], [[LAND.east, HOUSE.z], [HOUSE.x, HOUSE.z]]];
/** a fence's height */ export const TALL = 2.7;

export function crossingPaving(wet: Shape): void {
  const r = dice(83), deep = 0.92, n = Math.ceil((LAND.south - LAND.north) / deep), y = STREET + 0.03; const under: Paint = { scan: 'plain', tint: [0.012, 0.01, 0.009], wet: 0.5 }; /* (row by row: the bank bends, and one quad reached out over the water) */ for (let i = 0; i < n; i++) { const z0 = LAND.north + i * deep, z1 = Math.min(LAND.south, z0 + deep); wet.quad([shore(z1), y - 0.02, z1], [LAND.east, y - 0.02, z1], [LAND.east, y - 0.02, z0], [shore(z0), y - 0.02, z0], under); }
  for (let i = 0; i < n; i++) { const z0 = LAND.north + i * deep, z1 = Math.min(LAND.south, z0 + deep - 0.012), w0 = shore(z0), w1 = shore(z1); for (let k = 0; k < 5; k++) { const at = (w: number, j: number): number => w + ((LAND.east - w) * Math.min(5, Math.max(0, j + (i % 2 && j > 0 && j < 5 ? 0.5 : 0)))) / 5, t = 0.7 + r() * 0.45; wet.quad([at(w1, k) + 0.012, y, z1], [at(w1, k + 1), y, z1], [at(w0, k + 1), y, z0], [at(w0, k) + 0.012, y, z0], { scan: 'paving-granite', tint: [2.1 * t, 1.62 * t, 1.2 * t], wet: r() < 0.12 ? 0.8 : 0.12 + r() * 0.2, grime: 0.5 + r() * 0.35 }, { u0: r() * 4, v0: r() * 4 }); } }
}
type Run = readonly [a: readonly [number, number], b: readonly [number, number]];
/** one run of board fence on the valley's floor, from `a` to `b` */
export function boards(s: Shape, [[ax, az], [bx, bz]]: Run, r: () => number): void { const l = Math.hypot(bx - ax, bz - az), n = Math.round(l / 0.21); s.at([ax, STREET, az], Math.atan2(bx - ax, bz - az) * RAD - 90, () => { for (let i = 0; i < n; i++) { const a = (i * l) / n, k = 0.6 + r() * 0.6, h = TALL - 0.25 + r() * 0.4; s.box([a + 0.006, 0.03, -0.012], [a + l / n - 0.006, h, 0.014], { scan: 'wood-planks', tint: [1.05 * k, 0.76 * k, 0.52 * k], grime: 0.6, wet: 0.3 }, { bevel: 0.005 }); } for (const y of [0.55, 2]) for (const z of [-0.06, 0.05]) s.box([0, y, z - 0.03], [l, y + 0.1, z + 0.03], WOOD); for (let a = 0; a <= l + 0.1; a += l / Math.max(1, Math.round(l / 2.2))) s.box([a - 0.06, 0, -0.1], [a + 0.06, TALL + 0.2, 0.06], WOOD, { bevel: 0.01 }); }); }
export function crossing(s: Shape): void {
  for (const { x, z, down } of FLIGHTS) s.at([x, 0, z], down * RAD, () => {
    for (let i = 0; i < N; i++) s.box([-HALF, STREET - 0.05, i * RUN], [HALF, DECK - (i + 1) * RISE + (i === N - 1 ? 0.03 : 0), (i + 1) * RUN + 0.03], STONE, { bevel: 0.02, skip: 'yz' });
    // a stringer of cut stone along each side, and an iron rail on it
    for (const k of [-1, 1]) { const steps = sideOf(down, k), end = steps * RUN, u = k * (HALF + 0.05), a: V3 = [u, DECK + 0.02, 0], b: V3 = [u, DECK + 0.02 + (STREET + 0.18 - DECK) * steps / N, end], foot = b[1] - 0.2; for (const [p, q, side] of [[-0.09, 0.09, 1]] as const) { const y0 = a[1] + 0.12, y1 = b[1] + 0.12; s.quad([u + p, y1, b[2]], [u + q, y1, b[2]], [u + q, y0, 0], [u + p, y0, 0], STONE); s.quad([u + q, y1 - 0.5, b[2]], [u + q, y0 - 0.5, 0], [u + q, y0, 0], [u + q, y1, b[2]], STONE); s.quad([u + p, y0 - 0.5, 0], [u + p, y1 - 0.5, b[2]], [u + p, y1, b[2]], [u + p, y0, 0], STONE); s.quad([u + p, STREET, b[2] + 0.001 * side], [u + q, STREET, b[2] + 0.001], [u + q, y1, b[2] + 0.001], [u + p, y1, b[2] + 0.001], STONE); } rail(s, [[u, DECK + 0.13, 0.08], [u, b[1] + 0.13, end - 0.06]], { high: 0.92, paint: IRON }); s.box([u - 0.17, STREET, end - 0.02], [u + 0.17, foot + 1.35, end + (steps < N ? 0.12 : 0.32)], STONE, { bevel: 0.04, skip: 'y' }); if (steps < N) s.box([HALF - 0.02, STREET - 0.05, end + 0.12], [HALF + SIDE.wide, STREET + SIDE.high, SIDE.to], STONE, { bevel: 0.025, skip: 'y' }); }
  });
  // the deck's two ends over their piers, a parapet round each, and a lamp on the corner
  for (const [k, from, to] of [[-1, ENDS.west, -59.4], [1, -40.6, ENDS.east]] as const) {
    s.box([from, DECK - 0.42, -84], [to, DECK + 0.03, -80], STONE, { bevel: 0.02 }); const x = k < 0 ? ENDS.west : ENDS.east; s.box([x - 0.14, DECK, -84], [x + 0.14, DECK + 0.82, -80], STONE, { bevel: 0.03, skip: 'y' }); s.box([Math.min(x, x - k * 0.5), STREET - 0.1, -83.8], [Math.max(x, x - k * 0.5), DECK - 0.4, -80.2], WET, { bevel: 0.05, skip: 'y' });
    for (const z of [-83.82, -80.18]) s.box([x - 0.2, DECK, z - 0.2], [x + 0.2, DECK + 1.02, z + 0.2], STONE, { bevel: 0.04, skip: 'y' });
    s.at([x, DECK + 1, -83.82], k < 0 ? 90 : -90, () => { s.tube([[0, 0, 0], [0, 1.7, 0], [0, 1.9, 0.2], [0, 1.9, 0.75]], 0.035, IRON, 8); s.at([0, 1.78, 0.72], 0, () => lantern(s, { size: 0.19, colour: WARM })); s.lamp({ at: [0, 1.35, 0.72], colour: WARM, power: 26, reach: 11, kind: 'lamp' }); });
  }
  // the fences: boards of all lengths on two rails, some of them doors once, and what somebody has leant against them
  const r = dice(47); for (const f of FENCES) boards(s, f, r);
  // the bank's kerb
  for (let z = LAND.north; z < LAND.south; z += 1.42) { const a = shore(z), b = shore(z + 1.42), t = Math.atan2(b - a, 1.42); s.at([(a + b) / 2, STREET, z + 0.71], t * RAD, () => s.box([-0.28, -0.5, -0.72], [0.28, 0.14, 0.72], STONE, { bevel: 0.03, skip: 'y' })); }
}
/** what he stands on and what holds him: the steps, the two ends, their parapets, the stringers and the fences */
export function crossingSolids(): Solid[] {
  const out: Solid[] = [], put = (tone: Solid['tone'], x: number, y0: number, y1: number, z: number, hx: number, hz: number, a = 0): void => { out.push({ tone, x, y: (y0 + y1) / 2, z, hx, hy: (y1 - y0) / 2, hz, ...(a ? { rot: { x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) } } : {}) }); };
  for (const { x, z, down } of FLIGHTS) { const on = (u: number, v: number): [number, number] => [x + u * Math.cos(down) + v * Math.sin(down), z - u * Math.sin(down) + v * Math.cos(down)]; for (let i = 0; i < N - 1; i++) { const [px, pz] = on(0, (i + 0.5) * RUN), top = DECK - (i + 1) * RISE; put('floor', px, STREET, top, pz, HALF, RUN / 2, down); for (const k of [-1, 1]) { if (i >= sideOf(down, k)) continue; const [qx, qz] = on(k * (HALF + 0.05), (i + 0.5) * RUN); put('wall', qx, STREET, top + 0.95, qz, 0.09, RUN / 2, down); } } if (down === 0) { const from = SIDE.steps * RUN + 0.12; put('floor', x + HALF + SIDE.wide / 2, STREET, STREET + SIDE.high, z + (from + SIDE.to) / 2, SIDE.wide / 2, (SIDE.to - from) / 2); } }
  for (const [a, b, x] of [[ENDS.west, -59.4, ENDS.west], [-40.6, ENDS.east, ENDS.east]] as const) { put('floor', (a + b) / 2, DECK - 0.42, DECK, -82, (b - a) / 2, 2); put('wall', x, DECK - 0.42, DECK + 0.9, -82, 0.14, 2); }
  // (the city's bank ends a step before the water; the paving goes on to the kerb)
  for (let z = LAND.north; z < LAND.south; z += 1.02) { const x0 = Math.min(shore(z), shore(z + 1.02)); put('floor', (x0 + LAND.east) / 2, STREET - 0.4, STREET, z + 0.51, (LAND.east - x0) / 2, 0.51); }
  for (const [[ax, az], [bx, bz]] of FENCES) put('wall', (ax + bx) / 2, STREET, STREET + TALL, (az + bz) / 2, Math.max(0.05, Math.abs(bx - ax) / 2), Math.max(0.05, Math.abs(bz - az) / 2));
  return out;
}

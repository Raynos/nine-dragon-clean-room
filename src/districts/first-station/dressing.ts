// What a town that has eaten here for years has left on the First Station's piers: soot up to where hands and backs reach, coats on hooks, pots, pipes,
// old plates and warnings from when it was a power station, and the hours of its trains and wheels on enamel. Nothing here is solid: it hangs on the stone.
import type * as THREE from 'three/webgpu';
import { hash2 } from '../../core/rng';
import { pipes } from '../../look/parts/parts';
import type { Set4 } from '../../one/m4/build';
import { P, type Paint, type V3 } from '../../one/m4/paints';
import { signs, type Hung, type SignId } from '../../one/m5-signs';
import { DIAL_AXLE, HAND_AXLE, type FirstStationName } from '../../look/catalogue/first-station';
import type { StoreName } from '../../look/catalogue/store';
import { FLOOR as F, HALF, HALL, PIERS, ROOF, ROWS, SHOPS, STORES, TABLE } from './where';

const RAD = Math.PI / 180;
const SOOT: Paint = { scan: 'concrete-cast', tint: [0.2, 0.165, 0.13], wet: 0.3, grime: 1 }, LINE: Paint = { ...SOOT, tint: [0.3, 0.09, 0.06] };
const ENAMEL: Paint = { scan: 'plain', tint: [0.5, 0.46, 0.35], wet: 0.45 }, GREEN: Paint = { scan: 'plain', tint: [0.03, 0.09, 0.07], wet: 0.45 }, INK: Paint = { scan: 'plain', tint: [0.05, 0.045, 0.04], wet: 0.2 }, RUST: Paint = { ...P.iron, tint: [0.42, 0.24, 0.14] };

/** a face of a pier: the middle of its foot, how it is turned (deg, 0 looks to +z), and what hangs on it */
interface Face { at: V3; turn: number; kind: number; seed: number }
const KINDS = 5, FACES: readonly Face[] = ROWS.flatMap((x, r) => PIERS.flatMap((z, i) => ([[0, 1, 0], [90, 0, 1], [180, -1, 0], [-90, 0, -1]] as const).flatMap(([turn, dz, dx], k) => {
  // (the board with the tags has a face of its own: the east row's fifth pier, to the tables)
  if (r === 1 && i === 4 && turn === -90) return []; return [{ at: [x + dx * HALF, F, z + dz * HALF] as V3, turn, kind: (i * 3 + k + r * 2) % KINDS, seed: r * 100 + i * 10 + k }];
})));

/** a shelf over the coats, with what doesn't hang (the coats, pots and bowls are out of the set: HUNG) */
function coats(s: Set4, seed: number): void {
  s.shape.box([-1.35, 2.05, 0], [1.35, 2.09, 0.3], P.wood, { bevel: 0.01 }); for (let i = 0; i < 6; i++) { const x = -1.15 + i * 0.44, r = hash2(i, seed + 3); if (r > 0.35) s.shape.tube([[x, 2.09, 0.16], [x, 2.15 + 0.16 * r, 0.16]], 0.09 + 0.05 * r, r > 0.7 ? P.wood : P.brass, 10); }
}
const pots = (): void => {};
/** the hours of trains and wheels: enamel, its lines too worn to be read */
function hours(s: Set4, seed: number): void {
  s.shape.box([-1.05, 1.25, 0], [1.05, 2.75, 0.035], P.iron, { bevel: 0.01 }); s.shape.box([-1.01, 1.29, 0.035], [1.01, 2.71, 0.045], ENAMEL, { bevel: 0.006 }); s.shape.box([-1.01, 2.45, 0.045], [1.01, 2.71, 0.05], GREEN);
  for (let row = 0; row < 11; row++) { const y = 2.34 - row * 0.097; s.shape.box([-0.95, y - 0.05, 0.045], [0.95, y - 0.046, 0.0475], GREEN); for (let k = 0; k < 6; k++) { const r = hash2(row * 7 + k, seed), x = -0.93 + k * 0.32; if (r > 0.16) s.shape.box([x, y - 0.02, 0.045], [x + 0.08 + 0.15 * r, y + 0.018, 0.0475], INK); } }
  for (const [x, y, w] of [[0.8, 1.42, 0.16], [-0.86, 2.6, 0.1], [0.3, 1.36, 0.12]] as const) s.shape.box([x - w, y - w * 0.6, 0.047], [x + w * 0.7, y + w * 0.6, 0.051], RUST, { bevel: 0.01 });
}
function plumbing(s: Set4, seed: number): void {
  s.shape.at([-1.1, 0, 0], 0, () => pipes(s.shape, { from: 0.1, to: 14 + 6 * hash2(seed, 1), count: 3, radius: 0.085, paint: RUST })); s.shape.tube([[-0.55, 1.1, 0.12], [0.5, 1.1, 0.12], [0.62, 1.1, 0.12], [0.62, 0.95, 0.12]], 0.05, P.brass, 8);
  const ring: V3[] = Array.from({ length: 13 }, (_, i) => [0.1 + 0.15 * Math.cos((i / 6) * Math.PI), 1.36 + 0.15 * Math.sin((i / 6) * Math.PI), 0.24]); s.shape.tube(ring, 0.016, P.red, 6); s.shape.tube([[0.1, 1.1, 0.12], [0.1, 1.36, 0.14], [0.1, 1.36, 0.24]], 0.022, P.iron, 6); for (const a of [0, 1.57]) s.shape.tube([[0.1 - 0.15 * Math.cos(a), 1.36 - 0.15 * Math.sin(a), 0.24], [0.1 + 0.15 * Math.cos(a), 1.36 + 0.15 * Math.sin(a), 0.24]], 0.01, P.red, 5);
  // the tap runs into a tub
  s.shape.tube([[0.62, 0, 0.36], [0.62, 0.42, 0.36]], 0.3, P.wood, 14, true); s.shape.tube([[0.62, 0.3, 0.36], [0.62, 0.32, 0.36]], 0.28, INK, 14);
}
/** notices, one over the other */
function notices(s: Set4, seed: number): void {
  s.shape.box([-1.1, 1.05, 0], [1.1, 2.35, 0.03], P.planks, { bevel: 0.01 });
  for (let i = 0; i < 17; i++) { const r = hash2(seed, i), q = hash2(i, seed + 1), x = -0.92 + 1.75 * r, y = 1.2 + 0.85 * q, w = 0.1 + 0.08 * hash2(i, 5), h = w * 1.4, d = 0.031 + i * 0.0012, red = i % 6 === 2; s.shape.box([x - w, y, d], [Math.min(1.08, x + w), Math.min(2.33, y + h), d + 0.001], { scan: 'plain', tint: red ? [0.32, 0.045, 0.03] : [0.42 + 0.12 * q, 0.37 + 0.1 * q, 0.25 + 0.06 * r] }); if (!red) for (let k = 0; k < 4; k++) s.shape.box([x - w * 0.7, y + h * (0.2 + k * 0.18), d + 0.001], [x + w * (0.1 + 0.6 * hash2(k, i)), y + h * (0.25 + k * 0.18), d + 0.0016], INK); }
}
const HANGS = [coats, hours, pots, plumbing, notices] as const;

/** the faces along the tables, and which of the piers it is */
const INNER = FACES.filter((f) => (f.turn === 90 && f.at[0] < -70) || (f.turn === -90 && f.at[0] > -65)), pierOf = (f: Face): number => Math.floor((f.seed % 100) / 10) + (f.seed >= 100 ? 1 : 0);
/** the old power house's lamps: on every second face along the tables, where no plate hangs */
const LAMPS = INNER.filter((f) => Math.floor((f.seed % 100) / 10) % 2 === 1), FREE: readonly Standing[] = [['stool-stack', [-73.4, F, -7.4], 0], ['sacks-baskets', [-61.6, F, -7.36], 0], ['locker-row', [-69.98, F, -52.6], 90], ['generator-cover', [-41.5, F, -57.4], 0]];
export function dress(s: Set4): void {
  for (const f of LAMPS) { const c = Math.sin(f.turn * RAD); s.shape.lamp({ at: [f.at[0] + c * 1.05, F + 4.05, f.at[2]], colour: [1, 0.6, 0.31], power: 11, reach: 8, kind: 'lamp' }); }
  // (the big things on the floor stop him)
  for (const [x, z, hx, high, hz] of [[-73.4, -7.4, 0.47, 0.78, 0.24], [-61.6, -7.36, 0.79, 0.74, 0.29], [-69.72, -52.6, 0.26, 2.19, 0.9], [-41.5, -57.4, 1.2, 1.4, 0.81]] as const) s.solids.push({ x, y: F + high / 2, z, hx, hy: high / 2, hz, tone: 'wall' });
  // a chain from the roof, and the hook on it
  s.shape.tube([[-67.5, F + 15.5, -21.6], [-67.5, ROOF, -21.6]], 0.035, RUST, 6);
  for (const { at, turn, kind, seed } of FACES) s.shape.at(at, turn, () => {
    // soot up to the shoulder, where an old painted line runs round every pier
    s.shape.box([-HALF, 0.34, 0], [HALF, 1.5, 0.006], SOOT); s.shape.box([-HALF, 1.5, 0], [HALF, 1.56, 0.008], LINE);
    HANGS[kind]!(s, seed);
  });
  // a lamp for every four who eat, low on the tables, so that it lights their faces
  for (const x of TABLE.rows) for (const [a, b] of TABLE.lengths) for (const z of [a + (b - a) * 0.22, a + (b - a) * 0.78]) { const y = F + TABLE.high; s.shape.tube([[x, y, z], [x, y + 0.09, z]], 0.07, P.brass, 10); s.shape.tube([[x, y + 0.09, z], [x, y + 0.27, z]], 0.045, { scan: 'plain', tint: [1, 0.6, 0.31], glow: 0.35 }, 10); s.shape.tube([[x, y + 0.27, z], [x, y + 0.31, z]], 0.05, P.brass, 10); s.shape.lamp({ at: [x, y + 0.42, z], colour: [1, 0.6, 0.31], power: 7, reach: 4, kind: 'lamp' }); }
}

type Standing = readonly [name: FirstStationName, at: V3, turn: number, near?: 1];
const up = (f: Face, y: number, off = 0): V3 => [f.at[0] + Math.sin(f.turn * RAD) * off, F + y, f.at[2] + Math.cos(f.turn * RAD) * off];
/** out of the station's set: at eye height, on the piers, high up and on the floor */
export const HUNG = (): readonly Standing[] => [
  ...FACES.flatMap((f): Standing[] => (f.kind === 0 ? [[f.seed % 2 ? 'coat-rail-a' : 'coat-rail-b', up(f, 1.9, 0.02), f.turn]] : f.kind === 2 ? [['pot-rail', up(f, 2.55, 0.01), f.turn], ['bowl-shelf', up(f, 1.02, 0.01), f.turn]] : [])),
  ...FACES.flatMap((f): Standing[] => [['iron-band', up(f, 5.35), f.turn, 1], ['iron-band', up(f, 11), f.turn, 1]]), ...LAMPS.map((f): Standing => ['bracket-lamp', up(f, 4), f.turn]),
  ...INNER.flatMap((f): Standing[] => { const k = pierOf(f) % 3; return k === 0 ? [['long-banner', up(f, 17.4), f.turn, 1]] : k === 1 ? [['high-dial', up(f, 12), f.turn, 1], ['dial-hand', up(f, 12 + DIAL_AXLE[1] - HAND_AXLE[1], DIAL_AXLE[2]), f.turn, 1]] : [['insulators', up(f, 9.2), f.turn, 1], ['pipe-valve', up(f, 5.7), f.turn, 1], ['pipe-up', up(f, 12), f.turn, 1]]; }),
  ['crane-hook', [-67.5, F + 15.5, -21.6], 20, 1], ['key-board', [HALL.x1 - 0.01, F + 1.25, -19.95], -90], ['wall-clock', [HALL.x1 - 0.01, F + 2.3, -19.95], -90], ...FREE,
];
/** the wire over each row of tables, from pier to pier, and the lamp in the middle of every length: its cord is 3 m, its shade hangs a man's height over the floor */
const WIRE = 4.8, MIDDLES = TABLE.rows.flatMap((x) => TABLE.lengths.map(([a, b]): readonly [number, number] => [x, (a + b) / 2]));
export function lines(s: Set4): void {
  for (const x of TABLE.rows) s.shape.tube([[x, F + WIRE + 0.05, -43.4], ...MIDDLES.filter(([a]) => a === x).map(([, z]): V3 => [x, F + WIRE, z]), [x, F + WIRE + 0.05, -8.6]], 0.01, RUST, 4);
  for (const [x, z] of MIDDLES) s.shape.box([x - 0.05, F + WIRE - 2.99, z - 0.05], [x + 0.05, F + WIRE - 2.9, z + 0.05], { scan: 'plain', tint: [1, 0.6, 0.31], glow: 0.8 }, { bevel: 0.03 });
  // (what is solid of the bench and the scale)
  s.solids.push({ x: BENCH[0], y: F + 0.4, z: BENCH[1], hx: 0.25, hy: 0.4, hz: 0.75, tone: 'wall' }, { x: SCALE[0], y: F + 0.6, z: SCALE[1], hx: 0.35, hy: 0.6, hz: 0.28, tone: 'wall' });
}
/** the mender sits by the third pier of the west aisle, in the light of its bulb; the scale stands between the two stores */
const BENCH = [-75.46, -33] as const, SCALE = [-56.6, -36.6] as const;
/** out of the store's set: the rice that somebody sits on, and what is weighed and mended */
export const STORED = (): readonly (readonly [name: StoreName, at: V3, turn: number])[] => [
  ...STORES.shut.flatMap((i): [StoreName, V3, number][] => { const [z] = SHOPS.east[i]!, x = HALL.x1 - 0.45, e = i % 2 ? 1 : -1; return [['rice-pile-a', [x, F, z + e * 1.08], -90], ['rice-pile-b', [x, F, z - e * 1.12], -90]]; }),
  ['rice-pile-a', [-62, F, 4.2], 180], ['rice-sack', [-60.35, F, 4.25], 172], ['mender-bench', [BENCH[0], F, BENCH[1]], -90], ['platform-scale', [SCALE[0], F, SCALE[1]], -90],
  ...MIDDLES.map(([x, z]): [StoreName, V3, number] => ['low-lamp', [x, F + WIRE, z], 0]),
];
const on = (f: Face, y: number, k: number, off = 0.06): Hung => ({ at: [f.at[0] + Math.sin(f.turn * RAD) * off, F + y, f.at[2] + Math.cos(f.turn * RAD) * off], yaw: f.turn * RAD, k });
/** the station's own plates and warnings, from mission 5's set: the name on every second pier over the tables, and over the front door */
export function plates(): THREE.Object3D[] {
  const to = (turn: number): Face[] => FACES.filter((f) => f.turn === turn), over = [...to(90).slice(0, PIERS.length), ...to(-90).slice(PIERS.length - 1)].filter((f, i) => i % 2 === 0 && Math.abs(f.at[0] + 67.5) < 5), warn = (id: SignId, n: number, y: number, k: number): THREE.Object3D => signs(id, FACES.filter((f) => f.seed % 3 === n && f.kind !== 1).map((f) => on(f, y, k)));
  return [signs('plate-first-station', [...over.map((f) => on(f, 4.35, 5)), { at: [-75, 17.2, 6.55], yaw: Math.PI, k: 10.4 }]), warn('danger', 0, 3.1, 1.6), warn('line', 1, 2.85, 1.3), warn('rubber', 2, 2.8, 1.3)];
}

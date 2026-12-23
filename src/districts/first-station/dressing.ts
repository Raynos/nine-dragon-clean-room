// What a town that has eaten here for years has left on the First Station's piers: soot up to where hands and backs reach, coats on hooks, pots, pipes,
// old plates and warnings from when it was a power station, and the hours of its trains and wheels on enamel. Nothing here is solid: it hangs on the stone.
import type * as THREE from 'three/webgpu';
import { hash2 } from '../../core/rng';
import { pipes } from '../../look/parts/parts';
import type { Set4 } from '../../one/m4/build';
import { P, type Paint, type V3 } from '../../one/m4/paints';
import { signs, type Hung, type SignId } from '../../one/m5-signs';
import { FLOOR as F, HALF, PIERS, ROWS, TABLE } from './where';

const SOOT: Paint = { scan: 'concrete-cast', tint: [0.2, 0.165, 0.13], wet: 0.3, grime: 1 }, LINE: Paint = { ...SOOT, tint: [0.3, 0.09, 0.06] };
const ENAMEL: Paint = { scan: 'plain', tint: [0.5, 0.46, 0.35], wet: 0.45 }, GREEN: Paint = { scan: 'plain', tint: [0.03, 0.09, 0.07], wet: 0.45 }, INK: Paint = { scan: 'plain', tint: [0.05, 0.045, 0.04], wet: 0.2 }, RUST: Paint = { ...P.iron, tint: [0.42, 0.24, 0.14] };
const WOOL: readonly V3[] = [[0.06, 0.07, 0.09], [0.11, 0.08, 0.055], [0.07, 0.085, 0.06], [0.16, 0.12, 0.08], [0.17, 0.05, 0.035]];

/** a face of a pier: the middle of its foot, how it is turned (deg, 0 looks to +z), and what hangs on it */
interface Face { at: V3; turn: number; kind: number; seed: number }
const KINDS = 5, FACES: readonly Face[] = ROWS.flatMap((x, r) => PIERS.flatMap((z, i) => ([[0, 1, 0], [90, 0, 1], [180, -1, 0], [-90, 0, -1]] as const).flatMap(([turn, dz, dx], k) => {
  // (the board with the tags has a face of its own: the east row's fifth pier, to the tables)
  if (r === 1 && i === 4 && turn === -90) return []; return [{ at: [x + dx * HALF, F, z + dz * HALF] as V3, turn, kind: (i * 3 + k + r * 2) % KINDS, seed: r * 100 + i * 10 + k }];
})));

function coats(s: Set4, seed: number): void {
  s.shape.box([-1.3, 1.78, 0], [1.3, 1.9, 0.04], P.wood, { bevel: 0.015 }); s.shape.box([-1.35, 2.05, 0], [1.35, 2.09, 0.3], P.wood, { bevel: 0.01 });
  for (let i = 0; i < 8; i++) {
    const x = -1.13 + i * 0.32, r = hash2(seed, i), t = WOOL[Math.floor(hash2(i, seed) * WOOL.length)]!, cloth: Paint = { ...P.cloth, tint: t }, long = 0.75 + 0.4 * r; s.shape.tube([[x, 1.84, 0.04], [x, 1.83, 0.12], [x, 1.88, 0.14]], 0.009, P.iron, 5); if (r < 0.2) continue;
    // collar, shoulders, body and a wider skirt, each a little askew, and two sleeves
    const sway = (r - 0.6) * 0.05, y0 = 1.8 - long; s.shape.box([x - 0.05, 1.74, 0.05], [x + 0.05, 1.83, 0.13], cloth, { bevel: 0.025 }); s.shape.box([x - 0.14, 1.52, 0.04], [x + 0.14, 1.77, 0.15], cloth, { bevel: 0.05 }); s.shape.box([x - 0.125 + sway, y0 + long * 0.38, 0.035], [x + 0.125 + sway, 1.6, 0.14], cloth, { bevel: 0.04 }); s.shape.box([x - 0.155 + sway, y0, 0.03], [x + 0.145 + sway, y0 + long * 0.46, 0.16], cloth, { bevel: 0.045 });
    for (const e of [-1, 1]) s.shape.tube([[x + e * 0.115, 1.7, 0.1], [x + e * 0.15, 1.5, 0.12], [x + e * 0.14 + sway, 1.2, 0.15]], 0.036, cloth, 6);
  }
  for (let i = 0; i < 6; i++) { const x = -1.15 + i * 0.44, r = hash2(i, seed + 3); if (r > 0.35) s.shape.tube([[x, 2.09, 0.16], [x, 2.15 + 0.16 * r, 0.16]], 0.09 + 0.05 * r, r > 0.7 ? P.wood : P.brass, 10); }
}
function pots(s: Set4, seed: number): void {
  s.shape.tube([[-1.25, 2.1, 0.1], [1.25, 2.1, 0.1]], 0.018, P.iron, 6); for (const x of [-1.2, 0, 1.2]) s.shape.box([x - 0.03, 2.06, 0], [x + 0.03, 2.14, 0.12], P.iron);
  for (let i = 0; i < 7; i++) {
    const x = -1.05 + i * 0.35, r = hash2(seed, i + 9), size = 0.1 + 0.07 * r, y = 2.1 - 0.16 - size, metal: Paint = r > 0.55 ? { scan: 'plain', tint: [0.3, 0.13, 0.05], metal: 0.8, wet: 0.5 } : P.black;
    s.shape.tube([[x, 2.1, 0.1], [x, y + size, 0.09]], 0.012, P.iron, 5); s.shape.tube([[x, y, 0.03], [x, y, 0.1 + 0.05 * r]], size, metal, 14, true); if (r < 0.4) s.shape.box([x - 0.02, y - size - 0.24, 0.05], [x + 0.02, y - size, 0.07], P.wood);
  }
  s.shape.box([-1.2, 1.28, 0], [1.2, 1.32, 0.26], P.wood, { bevel: 0.01 }); for (let i = 0; i < 9; i++) { const x = -1.08 + i * 0.27, r = hash2(i, seed); s.shape.tube([[x, 1.32, 0.14], [x, 1.4 + 0.18 * r, 0.14]], 0.06 + 0.04 * r, r > 0.5 ? P.counter : P.brass, 9); }
}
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

export function dress(s: Set4): void {
  for (const { at, turn, kind, seed } of FACES) s.shape.at(at, turn, () => {
    // soot up to the shoulder, where an old painted line runs round every pier
    s.shape.box([-HALF, 0.34, 0], [HALF, 1.5, 0.006], SOOT); s.shape.box([-HALF, 1.5, 0], [HALF, 1.56, 0.008], LINE);
    HANGS[kind]!(s, seed);
  });
  // a lamp for every four who eat, low on the tables, so that it lights their faces
  for (const x of TABLE.rows) for (const [a, b] of TABLE.lengths) for (const z of [a + (b - a) * 0.22, a + (b - a) * 0.78]) { const y = F + TABLE.high; s.shape.tube([[x, y, z], [x, y + 0.09, z]], 0.07, P.brass, 10); s.shape.tube([[x, y + 0.09, z], [x, y + 0.27, z]], 0.045, { scan: 'plain', tint: [1, 0.6, 0.31], glow: 0.35 }, 10); s.shape.tube([[x, y + 0.27, z], [x, y + 0.31, z]], 0.05, P.brass, 10); s.shape.lamp({ at: [x, y + 0.42, z], colour: [1, 0.6, 0.31], power: 7, reach: 4, kind: 'lamp' }); }
}

const RAD = Math.PI / 180, on = (f: Face, y: number, k: number, off = 0.06): Hung => ({ at: [f.at[0] + Math.sin(f.turn * RAD) * off, F + y, f.at[2] + Math.cos(f.turn * RAD) * off], yaw: f.turn * RAD, k });
/** the station's own plates and warnings, from mission 5's set: the name on every second pier over the tables, and over the front door */
export function plates(): THREE.Object3D[] {
  const to = (turn: number): Face[] => FACES.filter((f) => f.turn === turn), over = [...to(90).slice(0, PIERS.length), ...to(-90).slice(PIERS.length - 1)].filter((f, i) => i % 2 === 0 && Math.abs(f.at[0] + 67.5) < 5), warn = (id: SignId, n: number, y: number, k: number): THREE.Object3D => signs(id, FACES.filter((f) => f.seed % 3 === n && f.kind !== 1).map((f) => on(f, y, k)));
  return [signs('plate-first-station', [...over.map((f) => on(f, 4.35, 5)), { at: [-75, 17.2, 6.55], yaw: Math.PI, k: 10.4 }]), warn('danger', 0, 3.1, 1.6), warn('line', 1, 2.85, 1.3), warn('rubber', 2, 2.8, 1.3)];
}

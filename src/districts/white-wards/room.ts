// What stands in the rooms of the White Wards: beds, breathing machines, the dentist's chair. Each is drawn round the middle of its foot, front to +z.
// The bellows of every machine rise and fall together: their discs are one shape of its own that goes up and down (`Moves.discs`, look.ts).
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { W } from './paint';
import { aside } from './where';

/** m that a disc goes up with a breath */ export const LIFT = 0.17;
export interface Moves { discs: Shape }
const white = { scan: 'plain', tint: [1, 1, 1] } as const;

/** the room behind a front: tiles, a lamp of two tubes, a back wall `deep` metres in. `glow` takes the tubes */
export function bare(s: Shape, glow: Shape, o: { deep: number; high?: number; lit?: number; warm?: boolean }): void {
  const h = o.high ?? 3.36, a = aside(-0.3), b = aside(-o.deep), z0 = -0.3, z1 = -o.deep, y = 0.025;
  s.quad([-a, y, z0], [a, y, z0], [b, y, z1], [-b, y, z1], W.floor); s.quad([-b, h, z1], [b, h, z1], [a, h, z0], [-a, h, z0], W.under);
  const wall = (p: V3, q: V3): void => { const at = (v: V3, k: number): V3 => [v[0], k, v[2]]; s.quad(at(p, y), at(q, y), at(q, 1.3), at(p, 1.3), W.jade, { v0: 0 }); s.quad(at(p, 1.36), at(q, 1.36), at(q, h), at(p, h), W.tile, { v0: 1.36 }); s.quad(at(p, 1.3), at(q, 1.3), at(q, 1.36), at(p, 1.36), W.line); };
  // (each from its left end to its right, as one sees it from inside)
  wall([-a, 0, z0], [-b, 0, z1]); wall([-b, 0, z1], [b, 0, z1]); wall([b, 0, z1], [a, 0, z0]);
  for (const z of [z1 * 0.32, z1 * 0.74]) { s.box([-0.85, h - 0.09, z - 0.07], [0.85, h - 0.03, z + 0.07], W.enamel, { bevel: 0.01 }); glow.tube([[-0.78, h - 0.115, z], [0.78, h - 0.115, z]], 0.02, white, 6, true); s.lamp({ at: [0, h - 0.4, z], colour: o.warm ? [1, 0.8, 0.58] : [0.84, 0.95, 1], power: 26 * (o.lit ?? 1), reach: 7, kind: 'room' }); }
}
/** head to the wall behind it, 2 m long */
export function bed(s: Shape, o: { full?: boolean; seed?: number } = {}): void {
  for (const x of [-0.45, 0.45]) for (const z of [-0.98, 0.98]) { s.tube([[x, 0.1, z], [x, z < 0 ? 1.08 : 0.92, z]], 0.02, W.enamel, 7); s.tube([[x - 0.02, 0.055, z], [x + 0.02, 0.055, z]], 0.055, W.rubber, 10, true); }
  for (const [z, h] of [[-0.98, 1.08], [0.98, 0.92]] as const) { s.tube([[-0.45, h, z], [0.45, h, z]], 0.02, W.enamel, 7); for (const y of [0.45, h - 0.2]) s.tube([[-0.45, y, z], [0.45, y, z]], 0.012, W.enamel, 5); for (const x of [-0.22, 0, 0.22]) s.tube([[x, 0.45, z], [x, h, z]], 0.01, W.enamel, 5); }
  s.box([-0.46, 0.42, -0.97], [0.46, 0.48, 0.97], W.enamel, { bevel: 0.01 }); s.box([-0.44, 0.48, -0.95], [0.44, 0.62, 0.95], W.sheet, { bevel: 0.05 }); s.box([-0.31, 0.6, -0.9], [0.31, 0.74, -0.52], W.sheet, { bevel: 0.06 });
  if (o.full) { s.box([-0.23, 0.6, -0.42], [0.23, 0.82, 0.86], W.blanket, { bevel: 0.1 }); s.box([-0.47, 0.44, -0.3], [0.47, 0.655, 0.9], W.blanket, { bevel: 0.05 }); s.box([-0.475, 0.5, -0.42], [0.475, 0.665, -0.28], W.sheet, { bevel: 0.03 }); } else s.box([-0.45, 0.58, 0.3], [0.45, 0.66, 0.88], W.blanket, { bevel: 0.03 });
}
/** Somebody asleep in a bed of the art set, turned to the wall: what the blanket shows, and the back of a head. Head at -x, the mattress' top at .68 */
export function sleeper(s: Shape, seed = 0): void {
  const y = 0.68, hair: Paint = { scan: 'plain', tint: seed % 3 ? [0.035, 0.03, 0.028] : [0.42, 0.41, 0.39], wet: 0.15 };
  s.box([-0.96, y - 0.02, -0.28], [-0.56, y + 0.09, 0.28], W.sheet, { bevel: 0.05 }); s.tube([[-0.8, y + 0.17, -0.02], [-0.66, y + 0.17, 0.0]], 0.1, hair, 14, true); s.box([-0.88, y + 0.08, -0.1], [-0.6, y + 0.27, 0.1], hair, { bevel: 0.09 });
  s.box([-0.5, y - 0.02, -0.25], [0.12, y + 0.25, 0.22], W.blanket, { bevel: 0.11 }); s.box([0.05, y - 0.02, -0.2], [0.9, y + 0.17, 0.24], W.blanket, { bevel: 0.08 }); s.box([-0.52, y - 0.2, -0.485], [0.98, y + 0.035, 0.485], W.blanket, { bevel: 0.035 }); s.box([-0.6, y - 0.14, -0.49], [-0.42, y + 0.045, 0.49], W.sheet, { bevel: 0.03 });
}
/** the breathing machine: a cream cabinet, a glass with a black bellows in it, two hoses to the bed at its side (+x) */
export function machine(s: Shape, m: Moves, glow: Shape, o: { hose?: boolean; plain?: boolean } = {}): void {
  s.box([-0.25, 0.1, -0.21], [0.25, 0.78, 0.21], W.cream, { bevel: 0.03 }); s.box([-0.27, 0.78, -0.23], [0.27, 0.81, 0.23], W.chrome, { bevel: 0.008 }); if (!o.plain) for (const x of [-0.19, 0.19]) for (const z of [-0.15, 0.15]) s.tube([[x - 0.015, 0.05, z], [x + 0.015, 0.05, z]], 0.05, W.rubber, 8, true);
  // the glass: four rods and a cap; the disc inside is what moves, and the folds under it stand still for the eye
  s.tube([[0, 0.81, 0], [0, 0.85, 0]], 0.17, W.chrome, 16, true); s.tube([[0, 1.28, 0], [0, 1.32, 0]], 0.17, W.chrome, 16, true); for (let k = 0; k < 4; k++) { const a = k * 1.571 + 0.78; s.tube([[Math.cos(a) * 0.155, 0.84, Math.sin(a) * 0.155], [Math.cos(a) * 0.155, 1.29, Math.sin(a) * 0.155]], 0.007, W.chrome, 4); }
  for (let k = 0; k < 4; k++) m.discs.tube([[0, 0.87 + k * 0.055, 0], [0, 0.9 + k * 0.055, 0]], k % 2 ? 0.105 : 0.13, W.rubber, 14, true); m.discs.tube([[0, 1.075, 0], [0, 1.1, 0]], 0.135, { scan: 'plain', tint: [0.1, 0.5, 0.42], wet: 0.5 }, 16, true);
  // two dials, a switch, and the one small lamp
  for (const [x, r] of [[-0.12, 0.075], [0.08, 0.055]] as const) { s.tube([[x, 0.62, 0.2], [x, 0.62, 0.225]], r, W.chrome, 14, true); s.tube([[x, 0.62, 0.22], [x, 0.62, 0.23]], r * 0.84, W.sheet, 14, true); s.tube([[x, 0.62, 0.233], [x + r * 0.5, 0.62 + r * 0.4, 0.233]], 0.004, W.red, 4); }
  glow.tube([[0.18, 0.62, 0.21], [0.18, 0.62, 0.235]], 0.014, white, 8, true); s.box([-0.16, 0.32, 0.2], [0.16, 0.46, 0.215], W.chrome, { bevel: 0.006 });
  if (o.hose) for (const q of [0, 1]) s.tube(Array.from({ length: 9 }, (_, i): V3 => { const t = i / 8; return [0.17 + t * 0.62, 1.0 - 0.18 * q - 0.5 * Math.sin(t * Math.PI) * 0.55 - t * 0.12 + q * 0.12 * t, 0.1 - q * 0.1 + t * (0.02 - 0.1 * q)]; }), 0.019, W.rubber, 6);
}
export function drip(s: Shape): void {
  s.tube([[0, 0.06, 0], [0, 1.95, 0]], 0.013, W.chrome, 6); for (let k = 0; k < 5; k++) { const a = k * 1.2566; s.tube([[0, 0.12, 0], [Math.cos(a) * 0.26, 0.05, Math.sin(a) * 0.26]], 0.013, W.chrome, 5); } s.tube([[-0.13, 1.88, 0], [0, 1.95, 0], [0.13, 1.88, 0]], 0.008, W.chrome, 5);
  s.box([-0.18, 1.58, -0.02], [-0.07, 1.84, 0.03], { scan: 'plain', tint: [0.6, 0.74, 0.7], wet: 0.8 }, { bevel: 0.02 }); s.tube([[-0.125, 1.58, 0], [-0.125, 1.2, 0.02], [0.1, 0.95, 0.16], [0.35, 0.86, 0.1]], 0.005, W.sheet, 4);
}
/** glass doors, bottles brown and green, a row of enamel boxes */
export function cabinet(s: Shape, o: { wide?: number; high?: number } = {}): void {
  const w = (o.wide ?? 1.1) / 2, h = o.high ?? 1.9, n = Math.round((h - 0.35) / 0.36); s.box([-w, 0.08, -0.36], [w, h, -0.32], W.enamel); for (const x of [-w, w - 0.03]) s.box([x, 0, -0.36], [x + 0.03, h, 0], W.enamel, { bevel: 0.006 }); s.box([-w, h - 0.03, -0.37], [w, h, 0.01], W.enamel, { bevel: 0.006 }); s.box([-w, 0.1, -0.34], [w, 0.3, -0.01], W.enamel);
  for (let k = 0; k < n; k++) { const y = 0.33 + k * 0.36; s.box([-w + 0.03, y - 0.015, -0.33], [w - 0.03, y, -0.04], W.enamel); const m = Math.floor((w * 2 - 0.15) / 0.095); for (let i = 0; i < m; i++) { const q = Math.abs(Math.sin((i + 1) * 12.9 + k * 78.2) * 43758) % 1; if (q < 0.16) continue; const x = -w + 0.11 + i * 0.095, t = 0.1 + q * 0.14, r = 0.026 + q * 0.012;
      s.tube([[x, y, -0.17], [x, y + t, -0.17]], r, { scan: 'plain', tint: q < 0.45 ? [0.26, 0.1, 0.025] : q < 0.7 ? [0.07, 0.26, 0.16] : [0.66, 0.68, 0.62], wet: 0.8 }, 7, true); s.tube([[x, y + t, -0.17], [x, y + t + 0.035, -0.17]], r * 0.5, q < 0.6 ? W.rubber : W.chrome, 6, true); } }
  s.box([-0.01, 0.3, -0.03], [0.01, h - 0.03, 0], W.enamel); s.box([0.03, 0.95, 0], [0.045, 1.1, 0.02], W.chrome);
}
/** three seats on one iron foot, facing +z */
export function bench(s: Shape): void {
  for (const x of [-0.75, 0.75]) { s.box([x - 0.03, 0, -0.24], [x + 0.03, 0.03, 0.24], W.frame, { bevel: 0.01 }); s.box([x - 0.025, 0, -0.03], [x + 0.025, 0.4, 0.03], W.frame); } s.box([-0.92, 0.36, -0.04], [0.92, 0.41, 0.04], W.frame, { bevel: 0.01 });
  for (const x of [-0.62, 0, 0.62]) { s.box([x - 0.28, 0.41, -0.22], [x + 0.28, 0.46, 0.24], W.wood, { bevel: 0.02 }); s.box([x - 0.28, 0.6, -0.27], [x + 0.28, 0.92, -0.23], W.wood, { bevel: 0.02 }); for (const q of [-0.2, 0.2]) s.box([x + q - 0.012, 0.42, -0.25], [x + q + 0.012, 0.9, -0.22], W.frame); }
}
/** three shelves of steel for batteries, all of them gone but the marks they left */
export function rack(s: Shape): void {
  for (const x of [-0.6, 0.6]) for (const z of [-0.2, 0.2]) s.box([x - 0.02, 0, z - 0.02], [x + 0.02, 1.8, z + 0.02], W.iron, { bevel: 0.006 }); for (const y of [0.22, 0.8, 1.38]) { s.box([-0.6, y - 0.03, -0.2], [0.6, y, 0.2], W.iron); for (const x of [-0.38, 0, 0.38]) { s.box([x - 0.15, y, -0.12], [x + 0.15, y + 0.003, 0.12], W.rubber); for (const q of [-0.07, 0.07]) s.tube([[x + q, y + 0.42, -0.19], [x + q, y + 0.24, -0.1], [x + q * 1.4, y + 0.16, 0.02]], 0.009, q > 0 ? W.red : W.rubber, 5); } }
}
/** the chair with its lamp on an arm and the drill's cord over its wheels; the patient's feet are at +z */
export function chair(s: Shape, glow: Shape): void {
  s.tube([[0, 0, 0], [0, 0.07, 0]], 0.34, W.enamel, 18, true); s.tube([[0, 0.05, 0], [0, 0.5, 0]], 0.09, W.chrome, 12); const pad = (z0: number, y0: number, z1: number, y1: number, w: number, t = 0.1): void => { const l = Math.hypot(z1 - z0, y1 - y0), u = [(z1 - z0) / l, (y1 - y0) / l] as const, at = (x: number, k: number, d: number): V3 => [x, y0 + u[1] * k + u[0] * d, z0 + u[0] * k - u[1] * d];
    for (const [d, turn] of [[t, false], [0, true]] as const) { const q: V3[] = [at(-w, l, d), at(w, l, d), at(w, 0, d), at(-w, 0, d)]; if (turn) s.quad(q[1]!, q[0]!, q[3]!, q[2]!, W.leather); else s.quad(q[0]!, q[1]!, q[2]!, q[3]!, W.leather); } for (const x of [-w, w]) s.tube([at(x, 0, t / 2), at(x, l, t / 2)], t / 2, W.leather, 8, true); for (const k of [0, l]) s.tube([at(-w, k, t / 2), at(w, k, t / 2)], t / 2, W.leather, 8, true); };
  pad(-0.25, 0.52, 0.28, 0.56, 0.24); pad(-0.72, 1.12, -0.27, 0.56, 0.23); pad(0.33, 0.54, 0.95, 0.3, 0.2, 0.07); pad(-0.92, 1.36, -0.76, 1.2, 0.12, 0.09); for (const x of [-0.33, 0.33]) { s.box([x - 0.035, 0.76, -0.24], [x + 0.035, 0.8, 0.2], W.leather, { bevel: 0.015 }); s.tube([[x, 0.76, -0.1], [x, 0.56, -0.1], [x * 0.6, 0.54, -0.1]], 0.014, W.chrome, 5); }
  const [x, z] = [0.62, -0.5]; s.tube([[x, 0, z], [x, 2.1, z]], 0.03, W.enamel, 9, true); s.tube([[x, 0, z], [x, 0.05, z]], 0.22, W.enamel, 14, true); s.tube([[x, 2.05, z], [0.5, 2.2, 0], [0.12, 1.95, 0.1]], 0.016, W.chrome, 6); s.tube([[0.12, 2.0, 0.1], [0.06, 1.86, 0.06]], 0.15, W.enamel, 16, true); glow.tube([[0.062, 1.862, 0.062], [0.057, 1.85, 0.057]], 0.12, white, 16, true); s.lamp({ at: [0, 1.6, 0], colour: [1, 0.96, 0.86], power: 14, reach: 3.5, kind: 'lamp' });
  s.tube([[x, 1.7, z], [0.75, 1.95, -0.15], [0.86, 1.4, 0.1], [0.72, 1.02, 0.12]], 0.008, W.rubber, 5); s.box([0.5, 0.95, -0.06], [0.88, 0.98, 0.28], W.chrome, { bevel: 0.008 }); s.tube([[x, 0.96, z], [0.69, 0.96, 0.1]], 0.014, W.chrome, 5); s.tube([[-0.55, 0.55, -0.12], [-0.55, 0.92, -0.12]], 0.05, W.enamel, 8); s.tube([[-0.55, 0.92, -0.12], [-0.55, 0.98, -0.12]], 0.14, W.enamel, 14, true);
}
export function trolley(s: Shape): void {
  for (const x of [-0.33, 0.33]) for (const z of [-0.2, 0.2]) { s.tube([[x, 0.08, z], [x, 0.86, z]], 0.012, W.chrome, 5); s.tube([[x - 0.01, 0.04, z], [x + 0.01, 0.04, z]], 0.04, W.rubber, 8, true); } for (const y of [0.3, 0.8]) s.box([-0.34, y, -0.21], [0.34, y + 0.02, 0.21], W.chrome, { bevel: 0.006 });
  s.box([-0.28, 0.82, -0.12], [0.02, 0.86, 0.12], W.enamel, { bevel: 0.012 }); s.tube([[0.18, 0.82, 0.02], [0.18, 0.92, 0.02]], 0.08, W.enamel, 12, true); s.box([-0.24, 0.32, -0.14], [0.22, 0.44, 0.14], W.sheet, { bevel: 0.03 }); for (let k = 0; k < 4; k++) s.tube([[-0.25 + k * 0.06, 0.868, -0.09], [-0.24 + k * 0.06, 0.868, 0.08]], 0.004, W.chrome, 4);
}

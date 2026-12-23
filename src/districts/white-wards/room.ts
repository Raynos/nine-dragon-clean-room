// The empty room behind a front of the White Wards, and whoever sleeps in one of its beds. The beds themselves are out of the art set (props.ts).
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { W } from './paint';
import { aside } from './where';

const white = { scan: 'plain', tint: [1, 1, 1] } as const;

/** the ceiling is a shade darker than the walls, so that one still sees the tubes themselves, one behind the other into the depth */
const CEILING: Paint = { scan: 'plain', tint: [0.42, 0.52, 0.49], grime: 0.25, glow: 0.05 };
/** the room behind a front: tiles, narrow tubes under a dark ceiling, a back wall `deep` metres in. `glow` takes the tubes */
export function bare(s: Shape, glow: Shape, o: { deep: number; high?: number; lit?: number; warm?: boolean; /** m: its floor lies that much higher */ lift?: number }): void {
  const h = o.high ?? 3.36, a = aside(-0.3), b = aside(-o.deep), z0 = -0.3, z1 = -o.deep, y = 0.025 + (o.lift ?? 0), band = 1.3 + (o.lift ?? 0) * 0.6;
  s.quad([-a, y, z0], [a, y, z0], [b, y, z1], [-b, y, z1], W.floor); s.quad([-b, h, z1], [b, h, z1], [a, h, z0], [-a, h, z0], CEILING);
  const wall = (p: V3, q: V3): void => { const at = (v: V3, k: number): V3 => [v[0], k, v[2]]; s.quad(at(p, y), at(q, y), at(q, band), at(p, band), W.jade, { v0: 0 }); s.quad(at(p, band + 0.06), at(q, band + 0.06), at(q, h), at(p, h), W.tile, { v0: 1.36 }); s.quad(at(p, band), at(q, band), at(q, band + 0.06), at(p, band + 0.06), W.line); };
  // (each from its left end to its right, as one sees it from inside)
  wall([-a, 0, z0], [-b, 0, z1]); wall([-b, 0, z1], [b, 0, z1]); wall([b, 0, z1], [a, 0, z0]);
  for (let z = o.deep > 4 ? -1.6 : -1.1; z > z1 + 0.8; z -= 1.25) { s.box([-0.92, h - 0.07, z - 0.04], [0.92, h - 0.02, z + 0.04], W.frame); glow.tube([[-0.9, h - 0.095, z], [0.9, h - 0.095, z]], 0.018, white, 6, true); }
  for (const z of [Math.max(-1.5, z1 * 0.4), z1 * 0.58]) s.lamp({ at: [0, h - 0.95, z], colour: o.warm ? [1, 0.8, 0.58] : [0.64, 1, 0.92], power: (o.warm ? 8 : 12.5) * (o.lit ?? 1), reach: 5.2, kind: 'room', inside: true });
}
const SHEET: Paint = { scan: 'plain', tint: [0.085, 0.29, 0.33] }, WOOL: Paint = { scan: 'plain', tint: [0.56, 0.58, 0.46] }, SKINS = [[0.44, 0.27, 0.18], [0.32, 0.18, 0.11], [0.52, 0.35, 0.25]] as const;
/** Somebody in a bed of the art set, on his back, a rubber mask over the face: a blue-green sheet, a folded blanket over the feet. Head at -x, the mattress' top at .68 */
export function sleeper(s: Shape, seed = 0): void {
  const y = 0.68, skin: Paint = { scan: 'plain', tint: SKINS[seed % 3]!, wet: 0.2 }, hair: Paint = { scan: 'plain', tint: seed % 3 ? [0.035, 0.03, 0.028] : [0.42, 0.41, 0.39], wet: 0.15 };
  s.box([-0.96, y - 0.02, -0.28], [-0.56, y + 0.09, 0.28], W.sheet, { bevel: 0.05 }); s.box([-0.86, y + 0.07, -0.085], [-0.61, y + 0.25, 0.085], skin, { bevel: 0.075 }); s.box([-0.91, y + 0.06, -0.095], [-0.77, y + 0.235, 0.095], hair, { bevel: 0.07 });
  s.tube([[-0.69, y + 0.2, 0], [-0.69, y + 0.3, 0]], 0.055, W.rubber, 10, true); s.tube([[-0.71, y + 0.16, -0.098], [-0.7, y + 0.24, 0], [-0.71, y + 0.16, 0.098]], 0.011, W.rubber, 5);
  s.box([-0.54, y - 0.02, -0.25], [0.12, y + 0.25, 0.25], SHEET, { bevel: 0.11 }); s.box([0.05, y - 0.02, -0.21], [0.92, y + 0.18, 0.21], SHEET, { bevel: 0.08 }); s.box([-0.52, y - 0.24, -0.485], [0.98, y + 0.035, 0.485], SHEET, { bevel: 0.035 }); s.box([-0.6, y - 0.14, -0.49], [-0.42, y + 0.045, 0.49], W.sheet, { bevel: 0.03 });
  s.box([0.52, y - 0.3, -0.5], [0.9, y + 0.2, 0.5], WOOL, { bevel: 0.03 });
}
/** m: the top of a machine, where its bellows stand */
export const CABINET = 1.25;
const ENAMEL: Paint = { scan: 'plain', tint: [0.34, 0.42, 0.34], wet: 0.5, grime: 0.35 }, CREAM: Paint = { scan: 'plain', tint: [0.46, 0.42, 0.31], wet: 0.25 };
/** a machine that breathes for one: a cabinet of enamel, its door below, three knobs, and a round glass that lights up with every breath */
export function cabinet(s: Shape, air: Shape): void {
  s.box([-0.275, 0.05, -0.225], [0.275, CABINET, 0.225], ENAMEL, { bevel: 0.035 }); s.box([-0.24, 0, -0.19], [0.24, 0.06, 0.19], W.black); s.box([-0.215, 0.12, 0.22], [0.215, 0.62, 0.236], W.frame, { bevel: 0.01 }); s.box([-0.195, 0.14, 0.23], [0.195, 0.6, 0.246], ENAMEL, { bevel: 0.01 }); s.box([0.12, 0.34, 0.246], [0.15, 0.44, 0.27], W.chrome, { bevel: 0.006 });
  for (const x of [-0.14, 0, 0.14]) s.tube([[x, 0.7, 0.225], [x, 0.7, 0.255]], 0.026, W.black, 10, true);
  s.tube([[0, 0.96, 0.22], [0, 0.96, 0.25]], 0.19, W.chrome, 24, true); air.tube([[0, 0.96, 0.245], [0, 0.96, 0.258]], 0.16, white, 24, true);
  for (let i = 0; i < 7; i++) { const a = ((i - 3) * 42 * Math.PI) / 180, x = Math.sin(a), y = Math.cos(a); s.tube([[x * 0.115, 0.96 + y * 0.115, 0.262], [x * 0.143, 0.96 + y * 0.143, 0.262]], 0.006, W.black, 4); }
  s.tube([[-0.03, 0.93, 0.264], [0.085, 1.045, 0.264]], 0.008, W.black, 4); s.tube([[0, 0.96, 0.258], [0, 0.96, 0.272]], 0.02, W.black, 8, true);
}
/** the ribbed hose from a machine to the mask of whoever lies beside it, in the bed's own metres */
export function hose(s: Shape): void {
  const p = [[-1.57, 1.02], [-1.3, 0.66], [-0.86, 1.5], [-0.69, 0.98]] as const, at = (t: number): V3 => { const u = 1 - t, k = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t], f = (n: 0 | 1): number => p.reduce((sum, q, i) => sum + q[n] * k[i]!, 0); return [f(0), f(1), 0]; };
  s.tube(Array.from({ length: 13 }, (_, i) => at(i / 12)), 0.042, CREAM, 8); for (let i = 0; i < 17; i++) s.tube([at((i + 0.25) / 17.5), at((i + 0.75) / 17.5)], 0.056, CREAM, 8, true);
}

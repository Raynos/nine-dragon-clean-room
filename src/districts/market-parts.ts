// What the Night Market's own parts outside its great floor are made of, the stair to the New Tower and the halls under it: their paints, paper lanterns, paving in slabs, and dyed cloth that
// hangs to dry. City metres. (The great floor itself is told in the hall's metres and has its own, src/night/parts.ts.)
import type { Paint, Shape, V3 } from '../look/parts/shape';
import { turned } from '../look/things/make';

export const RAW: Paint = { scan: 'concrete-stained', tint: [0.95, 0.93, 0.9], wet: 0.6, grime: 0.9 }, IRON: Paint = { scan: 'metal-flaking', tint: [0.8, 0.74, 0.7], wet: 0.8, grime: 0.9 }, DARK: Paint = { scan: 'concrete-stained', tint: [0.46, 0.4, 0.37], wet: 0.6, grime: 0.95 };
export const RED: Paint = { scan: 'plaster-pink', tint: [1.05, 0.18, 0.11], wet: 0.9, grime: 0.5 }, GOLD: Paint = { scan: 'plaster-pink', tint: [1.1, 0.62, 0.16], wet: 0.8, grime: 0.5 }, WOOD: Paint = { scan: 'wood-planks', tint: [0.62, 0.42, 0.26], wet: 0.5, grime: 0.5 }, CORD: Paint = { scan: 'plain', tint: [0.3, 0.03, 0.02], wet: 0.2 };
export const SLABS: Paint = { scan: 'paving-slabs', tint: [1.12, 1.05, 1], wet: 0.8, grime: 0.45 }, PALE: Paint = { scan: 'paving-slabs', tint: [1.3, 1.3, 1.24], wet: 0.7, grime: 0.2 }, TILES: Paint = { scan: 'roof-tiles', tint: [0.35, 0.62, 0.5], wet: 0.5, grime: 0.5 };
export const WARM: V3 = [1, 0.66, 0.34], ROSE: V3 = [1, 0.2, 0.06], SUN: V3 = [1, 0.5, 0.08], JADE: V3 = [0.05, 0.85, 0.5];
export const flat = (tint: V3, glow = 0): Paint => ({ scan: 'plain', tint, wet: 0.2, ...(glow && { glow }) });

/** a lantern of paper, so wide, its lower end there */
export function paper(s: Shape, [x, y, z]: V3, wide: number, tint: V3): void { turned(s, [x, y, z], Array.from({ length: 8 }, (_, i) => { const a = (0.08 + 0.84 * i / 7) * Math.PI; return [Math.sin(a) * wide / 2, (0.43 - Math.cos(a) * 0.43) * wide] as const; }), flat(tint, 0.1), 11); s.box([x - wide * 0.15, y + wide * 0.84, z - wide * 0.15], [x + wide * 0.15, y + wide * 0.9, z + wide * 0.15], CORD); }
/** paving in slabs of about 2 m */
export function paved(wet: Shape, x0: number, x1: number, z0: number, z1: number, y: number, by: Paint): void { const nx = Math.max(1, Math.round((x1 - x0) / 2.6)), nz = Math.max(1, Math.round((z1 - z0) / 2.6)), dx = (x1 - x0) / nx, dz = (z1 - z0) / nz; for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) { const a = x0 + dx * i, d = z0 + dz * k, t = 0.93 + ((i * 7 + k * 5) % 4) * 0.035; wet.quad([a, y + 0.012, d + dz], [a + dx, y + 0.012, d + dz], [a + dx, y + 0.012, d], [a, y + 0.012, d], { ...by, tint: [by.tint![0]! * t, by.tint![1]! * t, by.tint![2]! * t] }); } }
/** a bolt of cloth hung from a beam, `turn` degrees round: its middle above, how wide, down to `low`. It hangs in soft folds, its hem swung out a little */
export function hung(s: Shape, [x, y, z]: V3, turn: number, wide: number, low: number, dye: V3, seed: number): void {
  const a = turn * Math.PI / 180, c = Math.cos(a), n = Math.sin(a), ROWS = 7, COLS = Math.max(4, Math.round(wide * 4)), at = (u: number, v: number): V3 => { const out = Math.sin(u * wide * 6 + seed) * (0.03 + 0.08 * v) + 0.3 * v * v * Math.sin(seed * 2.1 + 0.6), along = (u - 0.5) * wide; return [x + c * along + n * out, y + (low - y) * v, z - n * along + c * out]; };
  for (let r = 0; r < ROWS; r++) for (let k = 0; k < COLS; k++) { const u = (k + 0.5) / COLS, t = (0.78 + 0.14 * Math.sin(u * wide * 6 + seed) + 0.08 * Math.sin(u * 31 + seed * 2.3 + r * 0.3)) * (r === ROWS - 1 ? 0.8 : 1), p: Paint = { scan: 'plain', tint: [dye[0] * t, dye[1] * t, dye[2] * t], wet: 0.12, glow: 0.012 }, q = [at(k / COLS, (r + 1) / ROWS), at((k + 1) / COLS, (r + 1) / ROWS), at((k + 1) / COLS, r / ROWS), at(k / COLS, r / ROWS)] as const; s.quad(q[0], q[1], q[2], q[3], p); s.quad(q[1], q[0], q[3], q[2], p); }
}

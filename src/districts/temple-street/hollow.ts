// The hollow itself, in the city's own scans: its columns black with soot, ribs and ceiling, the paved floor under its ash, and the wall of stone doors.
// The columns and the floor are solid already; what is new and solid stands in SOLID.
import type { Solid } from '../../core/place';
import { hash2 } from '../../core/rng';
import { P, type Paint, type Shape, type V3 } from '../../one/m4/paints';
import { BACK, BURIAL, CEILING, COLUMN, FRONT, HOUSES, PIECE, RIB, edge } from './where';
import { pipes, rail } from '../../look/parts/parts';
import { EMBER_LIGHT } from './coils';

const STONE: Paint = { scan: 'concrete-cast', tint: [0.62, 0.58, 0.52], grime: 0.8, wet: 0 }, SOOT: Paint = { scan: 'concrete-dark', tint: [0.62, 0.58, 0.54], grime: 1, wet: 0 }, HIGH: Paint = { scan: 'concrete-boards', tint: [0.3, 0.28, 0.26], grime: 1, wet: 0 }, ROCK: Paint = { scan: 'rock-dark', tint: [0.6, 0.55, 0.5], grime: 0.9, wet: 0 };
const ASH: Paint = { scan: 'plain', tint: [0.17, 0.175, 0.185], wet: 0 }, BRONZE: Paint = { scan: 'metal-flaking', tint: [0.75, 0.56, 0.3], grime: 0.6, wet: 0.2 }, STICK: Paint = { scan: 'plain', tint: [0.35, 0.03, 0.02], wet: 0 }, TIP: Paint = { scan: 'plain', tint: [1, 0.3, 0.06], glow: 1, wet: 0 };

/** ash that has gathered: a low heap, flat at its rim */
function heap(s: Shape, x: number, z: number, wide: number, deep: number, high: number, seed: number): void {
  const n = 14, m = 4, at = (k: number, j: number): V3 => { const a = (k / n) * Math.PI * 2, u = j / m, w = 1 + (hash2(seed, k % n) - 0.5) * 0.4; return [x + Math.cos(a) * wide * u * w, 0.018 + high * (1 - u * u) ** 1.5, z + Math.sin(a) * deep * u * w]; };
  for (let j = 0; j < m; j++) for (let k = 0; k < n; k++) s.quad(at(k + 1, j + 1), at(k, j + 1), at(k, j), at(k + 1, j), ASH);
}
/** three sticks of incense, or more, in a tin on the floor or on a sill */
export function sticks(s: Shape, x: number, y: number, z: number, n: number, seed: number, tin = true): void {
  if (tin) { s.tube([[x, y, z], [x, y + 0.13, z]], 0.055, P.brass, 9, true); }
  for (let i = 0; i < n; i++) { const a = hash2(seed, i) * 6.28, k = 0.02 + hash2(seed, i + 30) * 0.06, h = 0.26 + hash2(seed, i + 60) * 0.12, p: V3 = [x + Math.cos(a) * k, y + h, z + Math.sin(a) * k]; s.tube([[x + Math.cos(a) * k * 0.4, y + 0.05, z + Math.sin(a) * k * 0.4], p], 0.0035, STICK, 3); s.tube([p, [p[0], p[1] + 0.018, p[2]]], 0.005, TIP, 4, true); }
}
const PAPERS: readonly Paint[] = [[0.22, 0.02, 0.012], [0.3, 0.17, 0.035], [0.26, 0.23, 0.17], [0.2, 0.03, 0.02]].map(([r, g, b]) => ({ scan: 'plain', tint: [r!, g!, b!], wet: 0 }));
/** One side of a column, 3.2 m wide, front at z = 0: a frame sunk into it, long strips of red paper, old bills, a pipe */
function panel(s: Shape, seed: number): void {
  const r = (k: number): number => hash2(seed + 700, k), l = COLUMN.half - 0.3; for (const k of [-1, 1]) s.box([k * l - 0.07, 0.7, 0], [k * l + 0.07, 2.62, 0.05], STONE, { bevel: 0.015, skip: 'z' }); s.box([-l, 2.5, 0], [l, 2.64, 0.05], STONE, { bevel: 0.015, skip: 'z' });
  for (const k of [-1, 1]) if (r(k + 2) < 0.75) { const x = k * (0.92 + r(k + 4) * 0.1), y = 3.4 + r(k + 6) * 0.3, h = 2.3 + r(k + 8) * 0.8; for (let i = 0; i < 4; i++) { const a = y + (h * i) / 4, b = y + (h * (i + 1)) / 4, d = (i: number): number => 0.012 + (i === 0 ? 0.07 : 0) + 0.012 * (i % 2); s.quad([x - 0.19, a, d(i)], [x + 0.19, a, d(i)], [x + 0.19, b, d(i + 1)], [x - 0.19, b, d(i + 1)], PAPERS[0]!); } }
  for (let i = 0; i < 8; i++) { const x = (r(i + 20) - 0.5) * 1.9, y = 1.25 + r(i + 30) * 0.9, w = 0.05 + r(i + 40) * 0.045, h = w * 1.7; if (i < 3) s.bill(Math.floor(r(i + 50) * 12), [x, y, 0.012 + i * 0.002], 0.34 + r(i + 60) * 0.2); else s.quad([x - w, y - h, 0.006 + i * 0.002], [x + w, y - h + 0.02, 0.006 + i * 0.002], [x + w, y + h, 0.006 + i * 0.002], [x - w, y + h - 0.02, 0.03], PAPERS[i % 4]!); }
  if (r(70) < 0.6) s.at([l + 0.12, 0, 0], 0, () => pipes(s, { from: 0.5, to: 21, count: 2, radius: 0.045, paint: P.iron }));
}
function columns(s: Shape): void {
  for (const [i, [q, z, turn]] of [...FRONT, ...BACK].entries()) s.at([q, 0, z], turn, () => {
    const h = COLUMN.half, front = i < FRONT.length;
    s.box([-h - 0.02, 0, -h - 0.02], [h + 0.02, 0.5, h + 0.02], STONE, { bevel: 0.05, skip: 'yY' }); s.box([-h, 0.45, -h], [h, 7.2, h], SOOT, { bevel: 0.07, skip: 'yY' }); s.box([-h, 7.2, -h], [h, COLUMN.high, h], HIGH, { bevel: 0.07, skip: 'yY' });
    for (const y of [2.9, 7.2, 13.4]) s.box([-h - 0.04, y - 0.09, -h - 0.04], [h + 0.04, y + 0.09, h + 0.04], P.iron, { bevel: 0.02 });
    // rungs for whoever hangs the coils
    const side = front ? -1 : 1; for (let y = 3.3; y < 19; y += 0.42) s.tube([[side * h, y, 0.7], [side * (h + 0.16), y, 0.7], [side * (h + 0.16), y, 1.15], [side * h, y, 1.15]], 0.014, P.iron, 5);
    for (const [k, turn] of [0, 180, front ? 90 : -90].entries()) s.at(k === 2 ? [front ? h : -h, 0, 0] : [0, 0, k ? -h : h], turn, () => panel(s, i * 3 + k));
    // a small iron shelf with sticks, black above it from the smoke of years
    const f = side * h; s.box([Math.min(f, f + side * 0.2), 1.02, -0.45], [Math.max(f, f + side * 0.2), 1.05, 0.25], P.iron); for (const k of [-0.3, 0.05]) sticks(s, f + side * 0.1, 1.05, k, 4, i * 3 + (k > 0 ? 1 : 0));
    s.quad(...((side > 0 ? [[f + 0.008, 1.06, 0.3], [f + 0.008, 1.06, -0.5], [f + 0.008, 2.7, -0.28], [f + 0.008, 2.7, 0.12]] : [[f - 0.008, 1.06, -0.5], [f - 0.008, 1.06, 0.3], [f - 0.008, 2.7, 0.12], [f - 0.008, 2.7, -0.28]]) as [V3, V3, V3, V3]), { scan: 'concrete-dark', tint: [0.13, 0.12, 0.11], grime: 1, wet: 0 });
  });
}
function roof(s: Shape): void {
  for (let i = 0; i < FRONT.length; i++) {
    const [q0, z0] = BACK[i]!, [q1, z1] = FRONT[i]!, turn = FRONT[i]![2]; s.at([(q0 + q1) / 2 - 1.1, 0, (z0 + z1) / 2], turn, () => s.box([-7.5, RIB, -0.9], [7.5, CEILING, 0.9], HIGH, { bevel: 0.08, skip: 'Y' }));
    if (i + 1 === FRONT.length) continue; const m = (z1 + FRONT[i + 1]![1]) / 2; for (const q of [-9.7, -5, -0.2]) s.box([q - 1, 24.2, z1 + 0.5], [q + 1, CEILING, FRONT[i + 1]![1] - 0.5], HIGH, { bevel: 0.06, skip: 'YzZ' });
    s.box([-12.6, CEILING, m - 4.2], [0.95, CEILING + 0.3, m + 4.2], HIGH, { skip: 'Y' });
  }
}
/** Granite flags, each a little different, with a trodden line down the middle and ash wherever nobody walks */
function floor(s: Shape): void {
  for (let z = PIECE[0] - 1.6; z < PIECE[1] + 0.6; z += 0.92) s.quad([-11.4, 0.009, z + 0.92], [edge(z + 0.92), 0.009, z + 0.92], [edge(z), 0.009, z], [-11.4, 0.009, z], { scan: 'plain', tint: [0.035, 0.032, 0.03], wet: 0 });
  for (let i = 0, z = PIECE[0] - 1.6; z < PIECE[1] + 0.6; i++, z += 0.92) for (let q = -11.4 + (i % 2) * 0.62, k = 0; q < Math.min(edge(z), edge(z + 0.92)) - 0.5; k++, q += 1.24) {
    const v = 0.5 + hash2(i, k + 200) * 0.18, trod = Math.max(0, 1 - Math.abs(q + 2) / 2.4), y = 0.022 + hash2(i, k + 300) * 0.01; s.box([q + 0.012, 0.004, z + 0.012], [Math.min(edge(z) - 0.3, edge(z + 0.92) - 0.3, q + 1.228), y, z + 0.908], { scan: 'paving-granite', tint: [v * 1.02, v * 0.97, v * 0.92], grime: 0.85 - trod * 0.5, wet: trod * 0.18 }, { skip: 'yxXzZ' });
  }
  for (const [i, [q, z]] of [...FRONT, ...BACK].entries()) for (let k = 0; k < 3; k++) heap(s, q + (hash2(i, k + 9) - 0.5) * 3.4, z + (k % 2 ? 1.75 : -1.75), 0.75 + hash2(i, k) * 0.5, 0.35, 0.05 + hash2(i, k + 5) * 0.06, i * 5 + k);
  for (let k = 0; k < 9; k++) heap(s, -10.6 + hash2(k, 3) * 0.5, 10 + k * 1.25, 0.5, 0.7, 0.08, 80 + k);
}
/** The wall of names, without a single one: stone doors an arm wide, fourteen rows high. Behind the houses it is only rock */
const DOOR = { wide: 0.78, high: 0.82 } as const;
function doors(s: Shape): void {
  const q = BURIAL.q - 0.42; s.box([q - 1, 0, PIECE[0] - 2], [q, RIB + 4, PIECE[1] + 1], ROCK, { skip: 'yYx' });
  for (let row = 0; row < 14; row++) for (let z = PIECE[0] - 0.4, k = 0; z < PIECE[1] - 0.2; z += DOOR.wide, k++) {
    const y = 0.35 + row * DOOR.high, m = z + DOOR.wide / 2; if (y < 5.6 && Math.abs(m - BURIAL.s) < 2.6 || y < 9 && HOUSES.some((h) => Math.abs(m - h.s) < h.half - 0.4)) continue;
    const r = hash2(row + 500, k), v = 0.5 + r * 0.32; s.box([q, y + 0.035, z + 0.035], [q + 0.07 + r * 0.03, y + DOOR.high - 0.035, z + DOOR.wide - 0.035], { ...STONE, tint: [v, v * 0.95, v * 0.87] }, { bevel: 0.022, skip: 'x' });
    s.tube([[q + 0.09, y + 0.41, z + DOOR.wide - 0.16], [q + 0.14, y + 0.38, z + DOOR.wide - 0.16], [q + 0.09, y + 0.35, z + DOOR.wide - 0.16]], 0.008, P.iron, 4);
    if (row < 4 && hash2(row + 520, k) < 0.2) sticks(s, q + 0.17, y + 0.02, m, 3, row * 40 + k);
  }
  // the ledge under each fourth row, where the sticks stand and the ladders lean
  for (const row of [0, 4, 8, 12]) s.box([q, 0.27 + row * DOOR.high, PIECE[0] - 0.4], [q + 0.24, 0.35 + row * DOOR.high, PIECE[1]], STONE, { bevel: 0.015 });
}
/** Two leaves of stone under a lintel, as blank as the rest */
function burial(s: Shape): void {
  s.at([BURIAL.q, 0, BURIAL.s], 90, () => {
    const w = BURIAL.wide / 2, h = BURIAL.high; for (const k of [-1, 1]) { s.box([k > 0 ? w : -w - 1.1, 0, -0.42], [k > 0 ? w + 1.1 : -w, 5.4, 0.36], STONE, { bevel: 0.05, skip: 'yz' }); s.box([k > 0 ? 0.012 : -w, 0.02, -0.16], [k > 0 ? w : -0.012, h, 0], { ...STONE, tint: [0.44, 0.42, 0.39] }, { bevel: 0.03, skip: 'yz' }); s.tube([[k * 0.22, 1.32, 0.02], [k * 0.22, 1.24, 0.09], [k * 0.22, 1.1, 0.09], [k * 0.22, 1.02, 0.02]], 0.018, P.iron, 6); }
    s.box([-w - 0.001, h, -0.42], [w + 0.001, 5.4, 0.36], STONE, { bevel: 0.03, skip: 'xXz' }); s.box([-w - 1.3, 5.4, -0.42], [w + 1.3, 5.72, 0.55], STONE, { bevel: 0.05, skip: 'z' }); s.box([-w - 0.3, 0, 0], [w + 0.3, 0.1, 0.75], STONE, { bevel: 0.03, skip: 'y' });
    for (const k of [-1, 1]) sticks(s, k * (w + 0.35), 0.1, 0.62, 7, 700 + k); s.lamp({ at: [0, 1.1, 1.5], colour: EMBER_LIGHT, power: 7, reach: 5, kind: 'lamp' });
  });
}
/** The urn for whoever has no wall to put a stick at: bronze, full of ash, between two columns with the gorge behind it */
export const URN = { q: -0.2, s: 15.5, r: 0.78 } as const;
function urn(s: Shape): void {
  const rows = [[0, 0.5], [0.08, 0.56], [0.14, 0.4], [0.3, 0.36], [0.42, 0.58], [0.66, 0.76], [0.86, 0.74], [0.96, 0.7], [1.02, 0.78], [1.07, 0.78], [1.07, 0.68], [0.98, 0.64]] as const, n = 24, at = (i: number, k: number): V3 => { const a = (k / n) * Math.PI * 2; return [URN.q + Math.cos(a) * rows[i]![1], rows[i]![0], URN.s + Math.sin(a) * rows[i]![1]]; };
  for (let i = 0; i + 1 < rows.length; i++) for (let k = 0; k < n; k++) s.quad(at(i + 1, k), at(i + 1, k + 1), at(i, k + 1), at(i, k), BRONZE);
  s.at([URN.q, 0.97, URN.s], 0, () => heap(s, 0, 0, 0.62, 0.62, 0.07, 990)); for (const k of [-1, 1]) s.tube([[URN.q, 0.82, URN.s + k * 0.7], [URN.q, 0.98, URN.s + k * 0.98], [URN.q, 1.24, URN.s + k * 0.98], [URN.q, 1.3, URN.s + k * 0.84]], 0.045, BRONZE, 8, true);
  for (let i = 0; i < 26; i++) { const a = hash2(i, 991) * 6.28, r = Math.sqrt(hash2(i, 992)) * 0.5; sticks(s, URN.q + Math.cos(a) * r, 0.95, URN.s + Math.sin(a) * r, 1, 993 + i, false); }
  s.lamp({ at: [URN.q, 1.6, URN.s], colour: EMBER_LIGHT, power: 4, reach: 5, kind: 'lamp' });
}
/** a rail where the floor ends, the gorge under it */
const RAIL = Array.from({ length: 9 }, (_, i): V3 => { const z = PIECE[0] - 1.4 + (i * (PIECE[1] - PIECE[0] + 1.6)) / 8; return [edge(z) - 0.42, 0.16, z]; });
export function hollow(s: Shape): void {
  rail(s, RAIL, { high: 0.95, paint: P.iron, every: 1.6 }); s.sweep([[-0.2, -0.5], [0.22, -0.5], [0.22, 0], [-0.2, 0]], RAIL, STONE);
  floor(s); columns(s); roof(s); doors(s); burial(s); urn(s); }
/** in the hollow's metres, x across and z along it. The burial door stays shut: its stair is a mission's */
export const SOLID: readonly Solid[] = [
  { x: URN.q, y: 0.55, z: URN.s, hx: 0.62, hy: 0.55, hz: 0.62, tone: 'wall' }, { x: BURIAL.q, y: BURIAL.high / 2, z: BURIAL.s, hx: 0.3, hy: BURIAL.high / 2, hz: BURIAL.wide / 2, tone: 'wall' },
];

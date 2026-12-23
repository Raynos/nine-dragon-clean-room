// What the living hang up for the dead, all of it folded and glued: votive papers on the columns, without a word on them, and strings of small gifts high
// before the stone doors: houses, boats, shirts, lanterns.
import { hash2 } from '../../core/rng';
import { P, type Paint, type Shape, type V3 } from '../../one/m4/paints';

const paper = (r: number, g: number, b: number): Paint => ({ scan: 'plain', tint: [r, g, b], wet: 0 }), RED = paper(0.34, 0.026, 0.016), GOLD = paper(0.42, 0.2, 0.035), STRAW = paper(0.36, 0.28, 0.16), OLD = paper(0.22, 0.15, 0.075);
const LEAF: Paint = { scan: 'plain', tint: [0.95, 0.62, 0.16], metal: 1, wet: 0.45 }, LIT = [[1, 0.13, 0.05], [1, 0.52, 0.13]].map(([r, g, b]): Paint => ({ scan: 'plain', tint: [r!, g!, b!], glow: 0.55, wet: 0 })), KINDS = [RED, STRAW, GOLD, OLD, RED, STRAW] as const;

/** 36 papers in three uneven groups on a wall at z = 0, 3 m wide: one over the other, each a little crooked, their lower ends curling off the wall */
export function votives(s: Shape, seed: number): void {
  const r = (k: number): number => hash2(seed + 1300, k); let n = 0;
  for (const [cx, cy, many, wide, high] of [[-0.62, 2.05, 14, 0.85, 0.75], [0.7, 1.72, 11, 0.62, 0.62], [-0.3, 1.12, 11, 0.95, 0.38]] as const) for (let i = 0; i < many; i++, n++) {
    const x = cx + (r(n) - 0.5) * wide, y = cy + (r(n + 50) - 0.5) * high, h = 0.075 + r(n + 100) ** 2 * 0.12, w = h * (0.42 + r(n + 150) * 0.24), t = (r(n + 200) - 0.5) * 0.24, z = 0.006 + n * 0.0016, c = Math.cos(t), d = Math.sin(t), at = (u: number, v: number, out: number): V3 => [x + u * c - v * d, y + u * d + v * c, z + out], curl = 0.012 + r(n + 250) * 0.035;
    s.quad(at(-w, -h * 0.4, 0), at(w, -h * 0.4, 0), at(w, h, 0), at(-w, h, 0), KINDS[Math.floor(r(n + 300) * 6)]!); s.quad(at(-w, -h, curl), at(w, -h, curl * 0.6), at(w, -h * 0.4, 0), at(-w, -h * 0.4, 0), KINDS[Math.floor(r(n + 300) * 6)]!);
    if (r(n + 350) < 0.36) { const g = w * 0.52; s.quad(at(-g, h * 0.05, 0.001), at(g, h * 0.05, 0.001), at(g, h * 0.05 + g * 2, 0.001), at(-g, h * 0.05 + g * 2, 0.001), LEAF); }
  }
}
const both = (s: Shape, a: V3, b: V3, c: V3, d: V3, p: Paint): void => { s.quad(a, b, c, d, p); s.quad(b, a, d, c, p); };
/** a gift, hung by the middle of its top at 0 */
function gift(s: Shape, what: number, k: number): void {
  const main = k < 0.4 ? STRAW : k < 0.7 ? GOLD : RED, other = main === RED ? GOLD : RED;
  if (what === 0) { s.box([-0.14, -0.42, -0.11], [0.14, -0.17, 0.11], main); for (const z of [-1, 1]) both(s, [-0.18, -0.19, z * 0.16], [0.18, -0.19, z * 0.16], [0.18, -0.02, 0], [-0.18, -0.02, 0], other); s.box([-0.035, -0.42, 0.11], [0.035, -0.27, 0.114], other, { skip: 'z' }); } else if (what === 1) {
    for (const z of [-1, 1]) both(s, [-0.13, -0.32, 0], [0.13, -0.32, 0], [0.25, -0.17, z * 0.075], [-0.25, -0.17, z * 0.075], main); both(s, [-0.1, -0.22, 0], [0.1, -0.22, 0], [0, -0.02, 0], [0, -0.02, 0], other);
  } else { both(s, [-0.12, -0.45, 0], [0.12, -0.45, 0.02], [0.11, -0.05, 0.02], [-0.11, -0.05, 0], main); for (const x of [-1, 1]) both(s, [x * 0.1, -0.2, 0.01], [x * 0.26, -0.27, 0.03], [x * 0.24, -0.12, 0.02], [x * 0.1, -0.05, 0.01], main); s.quad([-0.02, -0.42, 0.025], [0.02, -0.42, 0.025], [0.02, -0.06, 0.025], [-0.02, -0.06, 0.025], other); }
}
export function lantern(s: Shape, k: number): void {
  const R = [0.05, 0.1, 0.125, 0.125, 0.1, 0.05], at = (j: number, i: number): V3 => { const a = (i / 9) * Math.PI * 2; return [Math.cos(a) * R[j]!, -0.36 + j * 0.056, Math.sin(a) * R[j]!]; }; for (let j = 0; j < 5; j++) for (let i = 0; i < 9; i++) s.quad(at(j, i + 1), at(j, i), at(j + 1, i), at(j + 1, i + 1), LIT[k < 0.5 ? 0 : 1]!);
  for (const y of [-0.375, -0.085]) s.tube([[0, y, 0], [0, y + 0.02, 0]], 0.055, P.black, 8, true); s.tube([[0, -0.52, 0], [0, -0.37, 0]], 0.012, RED, 5);
}
/** Where paper gifts are sold: a table under a red cloth on four bamboo poles, front to +z, `STALL` wide and deep. Gold bundles in uneven stacks, two lanterns */
export const STALL = { wide: 2.1, deep: 0.6 } as const;
export function stall(s: Shape): void {
  const w = STALL.wide / 2, d = STALL.deep / 2, r = (k: number): number => hash2(1700, k), cloth = paper(0.3, 0.035, 0.022), pole = paper(0.3, 0.2, 0.09); s.box([-w, 0.8, -d], [w, 0.84, d], P.planks);
  // the cloth over the table falls in folds, and the roof hangs through between its poles
  const n = 16, fold = (i: number): number => d + 0.02 + (i % 2 ? 0.035 : 0); for (let i = 0; i < n; i++) { const a = -w + (i / n) * w * 2, b = -w + ((i + 1) / n) * w * 2; s.quad([a, 0.12 + r(i) * 0.05, fold(i)], [b, 0.12 + r(i + 1) * 0.05, fold(i + 1)], [b, 0.85, d], [a, 0.85, d], cloth); } s.quad([-w, 0.846, d], [w, 0.846, d], [w, 0.846, -d], [-w, 0.846, -d], cloth);
  const m = 8, top = (i: number, j: number): V3 => { const u = i / m, v = j / 4; return [(u * 2 - 1) * (w + 0.22), 2.62 - v * 0.36 - 0.1 * 4 * u * (1 - u), -0.45 + v * 1.35]; };
  for (let i = 0; i < m; i++) { for (let j = 0; j < 4; j++) both(s, top(i, j + 1), top(i + 1, j + 1), top(i + 1, j), top(i, j), cloth); const [a, b] = [top(i, 4), top(i + 1, 4)], down = 0.2 + (i % 2) * 0.05; both(s, [a[0], a[1] - down, a[2] + 0.02], [b[0], b[1] - down, b[2] + 0.02], b, a, i % 2 ? GOLD : cloth); }
  for (const x of [-1, 1]) { s.tube([[x * (w + 0.12), 0, -0.4], [x * (w + 0.12), 2.66, -0.4]], 0.028, pole, 6); s.tube([[x * (w + 0.12), 0, 0.82], [x * (w + 0.12), 2.3, 0.82]], 0.028, pole, 6); }
  for (let i = 0; i < 9; i++) { const x = -w + 0.17 + i * 0.22, high = 1 + Math.floor(r(i + 20) * 3); for (let k = 0; k < high; k++) { const o = (r(i * 4 + k + 30) - 0.5) * 0.05; s.box([x - 0.085 + o, 0.85 + k * 0.075, -0.16], [x + 0.085 + o, 0.918 + k * 0.075, 0.1], i % 4 === 3 ? RED : GOLD, { bevel: 0.01 }); s.box([x - 0.088 + o, 0.853 + k * 0.075, -0.055], [x + 0.088 + o, 0.92 + k * 0.075, -0.01], RED); } }
  for (const [i, x] of [-0.8, 0.72].entries()) s.at([x, 2.2 - i * 0.05, 0.72], i * 40, () => lantern(s, 0.8)); for (const [i, x] of [-0.45, -0.05, 0.35].entries()) s.at([x, 2.2, 0.5 - i * 0.12], i * 25 - 20, () => gift(s, i, r(i + 60)));
  s.lamp({ at: [0, 1.75, 0.75], colour: [1, 0.55, 0.22], power: 7, reach: 4, kind: 'lamp' });
}
/** Three cables between two columns, one behind the other, each hanging through; no two gifts as far apart, or as low, as the next two. `half`: from the middle to a column */
export function strings(s: Shape, seed: number, half: number): void {
  const r = (k: number): number => hash2(seed + 1500, k);
  for (const [i, [y0, z, sag]] of ([[7.5, 0, 0.5], [6.7, 0.75, 0.72], [6.1, 1.45, 0.42]] as const).entries()) {
    const tilt = (r(i) - 0.5) * 0.5, y = (x: number): number => y0 + (tilt * x) / half - sag * (1 - (x / half) ** 2); s.tube(Array.from({ length: 13 }, (_, k): V3 => { const x = (k / 6 - 1) * half; return [x, y(x), z]; }), 0.009, P.black, 4);
    let x = -half + 0.35 + r(i + 5) * 0.3; for (let k = 0; x < half - 0.25; k++, x += 0.34 + r(i * 20 + k + 60) * 0.34) { if (r(i * 20 + k + 90) < 0.1) continue; const drop = 0.03 + r(i * 20 + k + 120) ** 2 * 0.3; s.tube([[x, y(x), z], [x, y(x) - drop - 0.04, z]], 0.003, P.black, 3); s.at([x, y(x) - drop, z], (r(i * 20 + k + 180) - 0.5) * 70, () => { const what = [0, 1, 3, 2, 1, 0, 2, 3][(k + i * 3) % 8]!; if (what === 3) lantern(s, r(k + 210 + i)); else gift(s, what, r(i * 20 + k + 240)); }); }
  }
}

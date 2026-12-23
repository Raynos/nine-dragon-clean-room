// The hollow itself, in the city's own scans: its columns black with soot, ribs and ceiling, the paved floor under its ash, and the wall of stone doors.
// The columns and the floor are solid already; what is new and solid stands in SOLID.
import type { Solid } from '../../core/place';
import { turned } from './round';
import { hash2 } from '../../core/rng';
import { P, type Paint, type Shape, type V3 } from '../../look/hall/paints';
import { BACK, BURIAL, CEILING, COLUMN, FRONT, HOUSES, PIECE, RIB, URN, edge } from './where';
import { pipes, rail } from '../../look/parts/parts';
import { EMBER_LIGHT } from './coils';
import { strings, votives } from './paper';

const STONE: Paint = { scan: 'concrete-cast', tint: [0.6, 0.62, 0.65], grime: 0.8, wet: 0 }, SOOT: Paint = { scan: 'concrete-dark', tint: [0.52, 0.55, 0.6], grime: 1, wet: 0 }, HIGH: Paint = { scan: 'concrete-boards', tint: [0.25, 0.27, 0.32], grime: 1, wet: 0 }, ROCK: Paint = { scan: 'rock-dark', tint: [0.6, 0.55, 0.5], grime: 0.9, wet: 0 };
const BRONZE: Paint = { scan: 'metal-flaking', tint: [0.75, 0.56, 0.3], grime: 0.6, wet: 0.2 }, STICK: Paint = { scan: 'plain', tint: [0.35, 0.03, 0.02], wet: 0 }, TIP: Paint = { scan: 'plain', tint: [1, 0.3, 0.06], glow: 1, wet: 0 };

/** ash on the floor, warmer and darker than on the ledges: from its rim, where the stone shows through, to its middle */
const DRIFT: readonly Paint[] = [[0.105, 0.09, 0.074], [0.15, 0.13, 0.108], [0.21, 0.18, 0.15]].map(([r, g, b]) => ({ scan: 'plain', tint: [r!, g!, b!], wet: 0 }));
/** ash that has gathered: a low heap, flat at its rim */
function heap(s: Shape, x: number, z: number, wide: number, deep: number, high: number, seed: number): void {
  const n = 14, m = 4, at = (k: number, j: number): V3 => { const a = (k / n) * Math.PI * 2, u = j / m, w = 1 + (hash2(seed, k % n) - 0.5) * 0.4; return [x + Math.cos(a) * wide * u * w, 0.018 + high * (1 - u * u) ** 1.5, z + Math.sin(a) * deep * u * w]; };
  for (let j = 0; j < m; j++) for (let k = 0; k < n; k++) s.quad(at(k + 1, j + 1), at(k, j + 1), at(k, j), at(k + 1, j), DRIFT[Math.min(2, m - 1 - j)]!);
}
/** ash that has gone out: cold grey, for the coils above colour it warm enough */
const COLD: Paint = { scan: 'plain', tint: [0.085, 0.072, 0.066], wet: 0 }, FLAKES: readonly Paint[] = [[0.2, 0.24, 0.28], [0.13, 0.155, 0.18], [0.075, 0.085, 0.095]].map(([r, g, b]) => ({ scan: 'plain', tint: [r!, g!, b!], wet: 0 }));
/** Ash along the edge of a ledge, from `a` to `b` of the one axis: low pieces of uneven length, height and grey with bare stone between them. One even strip looked like a white line drawn round every wall.
 *  `side`: the way out; `out`: how far out the edge lies; `deep`: from there inwards */
function laid(s: Shape, along: 'x' | 'z', a: number, b: number, y: number, out: number, side: 1 | -1, deep: number, seed: number): void {
  for (let u = a, i = 0; u < b; i++) {
    const f = (k: number): number => hash2(seed + i * 3, k + 40), long = Math.min(0.14 + f(0) * 0.5, b - u), high = 0.004 + 0.009 * f(1), from = out - f(2) * 0.035, lo = Math.min(side * from, side * (from - deep)), hi = Math.max(side * from, side * (from - deep));
    if (f(3) > 0.3) s.box(along === 'x' ? [u, y, lo] : [lo, y, u], along === 'x' ? [u + long, y + high, hi] : [hi, y + high, u + long], FLAKES[f(4) < 0.35 ? 0 : f(4) < 0.75 ? 1 : 2]!, { skip: 'y' }); u += long + f(5) * 0.12;
  }
}
/** Ash that was spilt round a foot: small torn flakes, close together near it and few further out, with two gaps where people walk. No rim and no rings: lit from the side
 *  those looked like a target painted on the floor */
function spilt(s: Shape, x: number, z: number, from: number, to: number, seed: number): void {
  for (let i = 0; i < 330; i++) {
    const f = (k: number): number => hash2(seed + i * 7, k), a = f(0) * 6.283, d = from + (to - from) * f(1) ** 1.9; if ((Math.abs(((a + 9.1) % 6.283) - 3.14) < 0.34 || Math.abs(((a + 6.4) % 6.283) - 3.14) < 0.24) && d > from + 0.12) continue;
    const big = (0.016 + 0.052 * f(2) ** 2) * (1.25 - 0.6 * f(1)), n = 5, y = 0.034 + (i % 5) * 0.0012, p = (k: number): V3 => { const b = (k / n) * 6.283 + f(3) * 3, r = big * (0.55 + 0.75 * f(4 + (k % n))); return [x + Math.cos(a) * d + Math.cos(b) * r * 1.5, y, z + Math.sin(a) * d + Math.sin(b) * r]; }, paint = FLAKES[Math.min(2, Math.floor(f(10) * 2.4 + (f(1) < 0.3 ? 0.8 : 0)))]!;
    s.quad(p(3), p(2), p(1), p(0), paint); s.quad(p(4), p(3), p(0), p(0), paint);
  }
}
/** three sticks of incense, or more, in a tin on the floor or on a sill */
export function sticks(s: Shape, x: number, y: number, z: number, n: number, seed: number, tin = true): void {
  if (tin) { s.tube([[x, y, z], [x, y + 0.13, z]], 0.055, P.brass, 9, true); }
  for (let i = 0; i < n; i++) { const a = hash2(seed, i) * 6.28, k = 0.02 + hash2(seed, i + 30) * 0.06, h = 0.26 + hash2(seed, i + 60) * 0.12, p: V3 = [x + Math.cos(a) * k, y + h, z + Math.sin(a) * k]; s.tube([[x + Math.cos(a) * k * 0.4, y + 0.05, z + Math.sin(a) * k * 0.4], p], 0.0035, STICK, 3); s.tube([p, [p[0], p[1] + 0.018, p[2]]], 0.005, TIP, 4, true); }
}
const PAPERS: readonly Paint[] = [[0.075, 0.012, 0.009], [0.3, 0.17, 0.035], [0.26, 0.23, 0.17], [0.2, 0.03, 0.02]].map(([r, g, b]) => ({ scan: 'plain', tint: [r!, g!, b!], wet: 0 }));
const DARK: Paint = { scan: 'plain', tint: [0.012, 0.012, 0.014], wet: 0 }, LACQUER: Paint = { ...P.red, tint: [1.2, 0.22, 0.16], wet: 0.3 }, GILT: Paint = { scan: 'plain', tint: [0.8, 0.5, 0.14], metal: 1, wet: 0.5 }, FRUIT: Paint = { scan: 'plain', tint: [0.62, 0.22, 0.02], wet: 0.3 };
/** fruit */
function ball(s: Shape, [x, y, z]: V3, r: number, paint: Paint): void { const at = (j: number, k: number): V3 => { const b = (j / 5) * Math.PI, a = (k / 8) * Math.PI * 2; return [x + Math.sin(b) * Math.cos(a) * r, y - Math.cos(b) * r, z + Math.sin(b) * Math.sin(a) * r]; }; for (let j = 0; j < 5; j++) for (let k = 0; k < 8; k++) s.quad(at(j + 1, k), at(j + 1, k + 1), at(j, k + 1), at(j, k), paint); }
/** A niche on a wall at z = 0, 1.7 m wide: an altar frame with small tablets in two rows, all of them blank, fruit, sticks and a flame. `x`, `y`: its lower middle */
export function niche(s: Shape, x: number, y: number, seed: number): void {
  const r = (k: number): number => hash2(seed + 400, k), w = 0.85, h = 1.25; s.at([x, y, 0], 0, () => {
    s.quad([-w, 0, 0.012], [w, 0, 0.012], [w, h, 0.012], [-w, h, 0.012], DARK); for (const k of [-1, 1]) s.box([k * w - 0.07, -0.06, 0], [k * w + 0.07, h + 0.1, 0.27], LACQUER, { bevel: 0.015, skip: 'z' });
    s.box([-w - 0.2, h, 0], [w + 0.2, h + 0.13, 0.36], LACQUER, { bevel: 0.02, skip: 'z' }); laid(s, 'x', -w - 0.2, w + 0.2, h + 0.13, 0.355, 1, 0.3, Math.round(w * 90 + h * 31)); s.box([-w - 0.12, -0.12, 0], [w + 0.12, 0, 0.42], LACQUER, { bevel: 0.015, skip: 'z' }); s.box([-w + 0.07, 0.42, 0], [w - 0.07, 0.46, 0.17], LACQUER, { skip: 'z' });
    for (const [row, n, z] of [[0.46, 6, 0.09], [0, 5, 0.14]] as const) for (let i = 0; i < n; i++) if (r(i + row * 90) < 0.88) { const u = ((i + 0.5) / n - 0.5) * (w * 1.8), tall = 0.3 + r(i + 20) * 0.08, body = r(i + 30) < 0.4 ? WOODEN : LACQUER; s.box([u - 0.075, row, z - 0.035], [u + 0.075, row + 0.045, z + 0.035], WOODEN, { bevel: 0.01, skip: 'yz' }); s.box([u - 0.058, row + 0.045, z - 0.014], [u + 0.058, row + tall, z + 0.01], GILT, { bevel: 0.006, skip: 'yz' }); s.box([u - 0.046, row + 0.06, z], [u + 0.046, row + tall - 0.02, z + 0.016], body, { skip: 'yz' }); s.box([u - 0.066, row + tall, z - 0.02], [u + 0.066, row + tall + 0.028, z + 0.02], body, { bevel: 0.01, skip: 'z' }); }
    s.tube([[0.5, 0, 0.3], [0.5, 0.03, 0.3]], 0.13, STONE, 10, true); for (const [u, v, k] of [[-0.05, 0.03, 0], [0.05, 0.03, 0], [0, -0.055, 0], [0, 0.002, 1]] as const) ball(s, [0.5 + u, 0.068 + k * 0.066, 0.3 + v], 0.044, FRUIT);
    sticks(s, -0.45, 0, 0.32, 5, seed + 60); for (const u of [-0.05, 0.18]) { s.tube([[u, 0, 0.33], [u, 0.16 + r(u > 0 ? 50 : 51) * 0.1, 0.33]], 0.018, LACQUER, 6, true); const y = 0.17 + r(u > 0 ? 50 : 51) * 0.1; s.tube([[u, y, 0.33], [u, y + 0.05, 0.33]], 0.012, TIP, 5, true); }
  });
}
const WOODEN: Paint = { ...P.wood, tint: [0.42, 0.33, 0.26] };
/** One side of a column, 3.2 m wide, front at z = 0: a niche, long strips of red paper beside and over it, a pipe */
function panel(s: Shape, seed: number, holds: boolean): void {
  const r = (k: number): number => hash2(seed + 700, k), l = COLUMN.half - 0.3; if (holds) niche(s, (r(90) - 0.5) * 0.5, 0.98, seed);
  for (const k of [-1, 1]) if (holds && r(k + 2) < 0.85) { const x = k * (1.12 + r(k + 4) * 0.08), y = 1.2, h = 1.35 + r(k + 8) * 0.3; for (let i = 0; i < 4; i++) { const a = y + (h * i) / 4, b = y + (h * (i + 1)) / 4, d = (i: number): number => 0.012 + (i === 0 ? 0.05 : 0) + 0.01 * (i % 2); s.quad([x - 0.12, a, d(i)], [x + 0.12, a, d(i)], [x + 0.12, b, d(i + 1)], [x - 0.12, b, d(i + 1)], PAPERS[0]!); } }
  if (!holds) votives(s, seed);
  if (r(70) < 0.4) s.at([l + 0.14, 0, 0], 0, () => pipes(s, { from: 0.5, to: 21, count: 2, radius: 0.045, paint: P.iron }));
}
function columns(s: Shape): void {
  for (const [i, [q, z, turn]] of [...FRONT, ...BACK].entries()) s.at([q, 0, z], turn, () => {
    const h = COLUMN.half, front = i < FRONT.length;
    s.box([-h - 0.02, 0, -h - 0.02], [h + 0.02, 0.5, h + 0.02], STONE, { bevel: 0.05, skip: 'yY' }); s.box([-h, 0.45, -h], [h, 7.2, h], SOOT, { bevel: 0.025, skip: 'yY' }); s.box([-h, 7.2, -h], [h, COLUMN.high, h], HIGH, { bevel: 0.025, skip: 'yY' });
    for (const y of [2.9, 7.2, 13.4]) s.box([-h - 0.04, y - 0.09, -h - 0.04], [h + 0.04, y + 0.09, h + 0.04], P.iron, { bevel: 0.02 });
    // rungs for whoever hangs the coils
    const side = front ? -1 : 1; for (let y = 3.3; y < 19; y += 0.42) s.tube([[side * h, y, 0.7], [side * (h + 0.16), y, 0.7], [side * (h + 0.16), y, 1.15], [side * h, y, 1.15]], 0.014, P.iron, 5);
    for (const [k, turn] of [0, 180, front ? 90 : -90].entries()) s.at(k === 2 ? [front ? h : -h, 0, 0] : [0, 0, k ? -h : h], turn, () => panel(s, i * 3 + k, k === 2 ? !front : hash2(i, k + 640) < 0.72));
    // a small iron shelf with sticks, on the way's side
    const f = side * h; if (front) { s.box([Math.min(f, f + side * 0.2), 1.02, -0.45], [Math.max(f, f + side * 0.2), 1.05, 0.25], P.iron); for (const k of [-0.3, 0.05]) sticks(s, f + side * 0.1, 1.05, k, 4, i * 3 + (k > 0 ? 1 : 0)); }
    // ash lies on every ledge
    for (const [y, o] of [[0.5, 0.02], [2.99, 0.04], [7.29, 0.04]] as const) for (const side of [1, -1] as const) for (const along of ['x', 'z'] as const) laid(s, along, -h - o + 0.01, h + o - 0.01, y, h + o - 0.004, side, 0.3, Math.round(y * 17) + (along === 'x' ? 5 : 11) + side);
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
  // the bare strip outside the rail, under old ash
  for (let z = PIECE[0] - 1.6; z < PIECE[1] - 0.4; z += 0.92) s.quad([edge(z + 0.92) - 0.1, 0.011, z + 0.92], [edge(z + 0.92) + 1.4, 0.011, z + 0.92], [edge(z) + 1.4, 0.011, z], [edge(z) - 0.1, 0.011, z], { ...STONE, tint: [0.42, 0.44, 0.48] });
  for (let i = 0, z = PIECE[0] - 1.6; z < PIECE[1] + 0.6; i++, z += 0.92) for (let q = -11.4 + (i % 2) * 0.62, k = 0; q < Math.min(edge(z), edge(z + 0.92)) - 0.5; k++, q += 1.24) {
    const v = 0.5 + hash2(i, k + 200) * 0.18, trod = Math.max(0, 1 - Math.abs(q + 2) / 2.4), y = 0.022 + hash2(i, k + 300) * 0.01; s.box([q + 0.012, 0.004, z + 0.012], [Math.min(edge(z) - 0.3, edge(z + 0.92) - 0.3, q + 1.228), y, z + 0.908], { scan: 'paving-granite', tint: [v * (1.25 - trod * 0.35), v * (1.3 - trod * 0.4), v * (1.36 - trod * 0.42)], grime: 0.5 - trod * 0.3, wet: trod * 0.18 }, { skip: 'yxXzZ' });
  }
  for (const [i, [q, z]] of [...FRONT, ...BACK].entries()) for (let k = 0; k < 3; k++) heap(s, q + (hash2(i, k + 9) - 0.5) * 3.4, z + (k % 2 ? 1.75 : -1.75), 0.75 + hash2(i, k) * 0.5, 0.35, 0.05 + hash2(i, k + 5) * 0.06, i * 5 + k);
  for (let k = 0; k < 40; k++) { const z = PIECE[0] + k * 1.3; if (Math.abs(z - BURIAL.s) > 1.8) heap(s, -10.6 + hash2(k, 3) * 0.5, z, 0.5, 0.8, 0.09, 80 + k); }
  for (let k = 0; k < 34; k++) { const z = PIECE[0] + k * 1.45; heap(s, edge(z) - 0.95, z, 0.4 + hash2(k, 5) * 0.4, 0.95, 0.06, 180 + k); }
}
/** The wall of names, without a single one: stone doors an arm wide, fourteen rows high. Behind the houses it is only rock */
const DOOR = { wide: 0.78, high: 0.82 } as const;
function doors(s: Shape): void {
  const q = BURIAL.q - 0.42; s.box([q - 1, 0, PIECE[0] - 2], [q, RIB + 4, PIECE[1] + 1], ROCK, { skip: 'yYx' });
  for (let row = 0; row < 14; row++) for (let z = PIECE[0] - 0.4, k = 0; z < PIECE[1] - 0.2; z += DOOR.wide, k++) {
    const y = 0.35 + row * DOOR.high, m = z + DOOR.wide / 2; if (y < 5.6 && Math.abs(m - BURIAL.s) < 2.6 || y < 9 && HOUSES.some((h) => Math.abs(m - h.s) < h.half - 0.4)) continue;
    const r = hash2(row + 500, k), /* (the higher, the darker and the colder: the light is made below) */ up = Math.min(1, row / 8), v = (0.44 + r * 0.26) * (1 - 0.62 * up); s.box([q, y + 0.035, z + 0.035], [q + 0.07 + r * 0.03, y + DOOR.high - 0.035, z + DOOR.wide - 0.035], { ...STONE, tint: [v * (1 - 0.14 * up), v * 0.95, v * (0.87 + 0.3 * up)] }, { bevel: 0.022, skip: 'x' });
    s.tube([[q + 0.09, y + 0.41, z + DOOR.wide - 0.16], [q + 0.14, y + 0.38, z + DOOR.wide - 0.16], [q + 0.09, y + 0.35, z + DOOR.wide - 0.16]], 0.008, P.iron, 4);
    if (row < 4 && hash2(row + 520, k) < 0.2) sticks(s, q + 0.17, y + 0.02, m, 3, row * 40 + k);
  }
  // the ledge under each fourth row, where the sticks stand and the ladders lean
  for (const row of [0, 4, 8, 12]) s.box([q, 0.27 + row * DOOR.high, PIECE[0] - 0.4], [q + 0.24, 0.35 + row * DOOR.high, PIECE[1]], STONE, { bevel: 0.015 });
  for (const row of [0, 4, 8, 12]) laid(s, 'z', PIECE[0] - 0.4, PIECE[1], 0.35 + row * DOOR.high, q + 0.228, 1, 0.22, 700 + row * 40);
}
/** the masonry round it, black with a hundred years of smoke */
const FRAME: Paint = { ...STONE, tint: [0.27, 0.255, 0.24] };
/** Two leaves of stone under a lintel, as blank as the rest */
function burial(s: Shape): void {
  s.at([BURIAL.q, 0, BURIAL.s], 90, () => {
    const w = BURIAL.wide / 2, h = BURIAL.high; for (const k of [-1, 1]) { s.box([k > 0 ? w : -w - 1.1, 0, -0.42], [k > 0 ? w + 1.1 : -w, 5.4, 0.36], FRAME, { bevel: 0.05, skip: 'yz' }); s.box([k > 0 ? 0.012 : -w, 0.02, -0.16], [k > 0 ? w : -0.012, h, 0], { ...STONE, tint: [0.44, 0.42, 0.39] }, { bevel: 0.03, skip: 'yz' }); s.tube([[k * 0.22, 1.32, 0.02], [k * 0.22, 1.24, 0.09], [k * 0.22, 1.1, 0.09], [k * 0.22, 1.02, 0.02]], 0.018, P.iron, 6); }
    s.box([-w - 0.001, h, -0.42], [w + 0.001, 5.4, 0.36], FRAME, { bevel: 0.03, skip: 'xXz' }); s.box([-w - 1.3, 5.4, -0.42], [w + 1.3, 5.72, 0.55], STONE, { bevel: 0.05, skip: 'z' }); s.box([-w - 0.3, 0, 0], [w + 0.3, 0.1, 0.75], STONE, { bevel: 0.03, skip: 'y' });
    for (const k of [-1, 1]) sticks(s, k * (w + 0.35), 0.1, 0.62, 7, 700 + k); s.lamp({ at: [0, 1.1, 1.5], colour: EMBER_LIGHT, power: 4, reach: 4, kind: 'lamp' });
  });
}
function urn(s: Shape): void {
  const rows = [[0, 0.5], [0.08, 0.56], [0.14, 0.4], [0.3, 0.36], [0.42, 0.58], [0.66, 0.76], [0.86, 0.74], [0.96, 0.7], [1.02, 0.78], [1.07, 0.78], [1.07, 0.68], [0.98, 0.64]] as const;
  s.at([URN.q, 0, URN.s], /* (the seam of its metal to the rock) */ 160, () => turned(s, rows.map(([y, r]) => [r, y] as const), BRONZE, 30));
  s.at([URN.q, 0.97, URN.s], 0, () => turned(s, [[0.65, 0], [0.5, 0.045], [0.28, 0.07], [0, 0.078]], COLD, 24)); for (const k of [-1, 1]) s.tube([[URN.q, 0.82, URN.s + k * 0.7], [URN.q, 0.98, URN.s + k * 0.98], [URN.q, 1.24, URN.s + k * 0.98], [URN.q, 1.3, URN.s + k * 0.84]], 0.045, BRONZE, 8, true);
  for (let i = 0; i < 26; i++) { const a = hash2(i, 991) * 6.28, r = Math.sqrt(hash2(i, 992)) * 0.5; sticks(s, URN.q + Math.cos(a) * r, 0.95, URN.s + Math.sin(a) * r, 1, 993 + i, false); }
  spilt(s, URN.q, URN.s, 0.52, 1.5, 996);
  // embers under the ash, along the rim
  s.tube(Array.from({ length: 25 }, (_, k): V3 => { const a = (k / 24) * Math.PI * 2; return [URN.q + Math.cos(a) * 0.63, 1.0, URN.s + Math.sin(a) * 0.63]; }), 0.008, { ...TIP, glow: 0.6 }, 5);
  s.lamp({ at: [URN.q, 1.5, URN.s], colour: [1, 0.36, 0.12], power: 2.8, reach: 2.1, kind: 'lamp' });
}
/** a rail where the floor ends, the gorge under it */
const RAIL = Array.from({ length: 18 }, (_, i): V3 => { const z = PIECE[0] - 1.4 + i * 3.2; return [edge(z) - 0.42, 0.16, z]; });
/** the evening comes in between the columns, blue */
function evening(s: Shape): void {
  // and a little of it high up at the back, on ribs and doors
  for (let i = 0; i + 1 < BACK.length; i++) s.lamp({ at: [-8.4, 11.5, (BACK[i]![1] + BACK[i + 1]![1]) / 2], colour: [0.24, 0.42, 1], power: 34, reach: 11, kind: 'lamp' });
  for (let i = 0; i + 1 < FRONT.length; i++) { const z = (FRONT[i]![1] + FRONT[i + 1]![1]) / 2; s.lamp({ at: [edge(z) - 0.2, 5.2, z], colour: [0.3, 0.5, 1], power: 13, reach: 9, kind: 'lamp' }); } }
export function hollow(s: Shape): void {
  evening(s); for (const i of [1, 3]) { const [q, a] = BACK[i]!, [, b] = BACK[i + 1]!; s.at([q + 0.9, 0, (a + b) / 2], 90, () => strings(s, i * 7, (b - a) / 2 - COLUMN.half)); }
  rail(s, RAIL, { high: 0.95, paint: P.iron, every: 1.6 }); s.sweep([[-0.2, -0.5], [0.22, -0.5], [0.22, 0], [-0.2, 0]], RAIL, STONE);
  floor(s); columns(s); roof(s); doors(s); burial(s); urn(s); }
/** in the hollow's metres, x across and z along it. The burial door stays shut: its stair is a mission's */
export const SOLID: readonly Solid[] = [
  ...RAIL.slice(1).map(([x, y, z], i): Solid => { const [a, , c] = RAIL[i]!, h = Math.atan2(x - a, z - c) / 2; return { x: (x + a) / 2, y: y + 0.45, z: (z + c) / 2, hx: 0.1, hy: 0.6, hz: Math.hypot(x - a, z - c) / 2, rot: { x: 0, y: Math.sin(h), z: 0, w: Math.cos(h) }, tone: 'wall' }; }),
  { x: URN.q, y: 0.55, z: URN.s, hx: 0.62, hy: 0.55, hz: 0.62, tone: 'wall' }, { x: BURIAL.q, y: BURIAL.high / 2, z: BURIAL.s, hx: 0.3, hy: BURIAL.high / 2, hz: BURIAL.wide / 2, tone: 'wall' },
  // the wall of stone doors stands before the city's rock: without this he walks into it up to his hat
  { x: BURIAL.q - 0.92, y: 9, z: (PIECE[0] + PIECE[1]) / 2, hx: 0.74, hy: 9, hz: (PIECE[1] - PIECE[0]) / 2 + 0.5, tone: 'wall' },
];

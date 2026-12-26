// Things rooms have that no list of furniture has: a window with the street's light in it, and what only a tailor has. A card names them like any other thing (`it: windowOf(...)`).
import { robe } from '../../look/doors/insides';
import type { Shape, V3 } from '../../look/parts/shape';
import { BARE, BLACK, BRASS, CLOTHS, PAPER, RED_WOOD, STEEL, WOOD, between, cloth, dye, dyed, hung, plain, turned, type RGB } from '../../look/things/make';
import type { Look } from '../../look/things/thing';

const own = (name: string, size: readonly [number, number, number], draw: Look['draw']): Look => ({ kind: 'own', name, taste: [], use: 'none', size, draw });
/** What hangs across the street, as old glass shows it: a tall sign of that colour with dark strokes in it, its light on the wet wall round it, a warm window and a cold one farther off. x from -1 to 1, y from 0 to 1 */
function across(x: number, y: number, c: RGB): RGB {
  const far = (px: number, py: number, w: number, h: number, soft: number): number => { const d = Math.hypot(Math.max(0, Math.abs(x - px) - w), Math.max(0, Math.abs(y - py) - h) * 1.1) / soft; return Math.exp(-d * d); };
  const strokes = 1 - 0.55 * (far(0.3, 0.72, 0.16, 0.012, 0.07) + far(0.3, 0.56, 0.12, 0.012, 0.07) + far(0.32, 0.36, 0.17, 0.012, 0.07) + far(0.24, 0.24, 0.02, 0.07, 0.06)), sign = far(0.3, 0.48, 0.17, 0.3, 0.1) * Math.max(0.3, strokes), round = far(0.3, 0.48, 0.2, 0.3, 0.55), warm = far(-0.62, 0.7, 0.07, 0.06, 0.09), cold = far(-0.5, 0.22, 0.1, 0.03, 0.12);
  return [0, 1, 2].map((k) => [0.012, 0.014, 0.03][k]! + (c[k]! * 0.8 + 0.12) * sign * 0.4 + c[k]! * round * 0.09 + [0.75, 0.42, 0.14][k]! * warm * 0.3 + [0.08, 0.42, 0.45][k]! * cold * 0.26) as unknown as RGB;
}
/** A window on a wall, its foot at `up`: small panes of old glass set deep between their bars, each a little askew, and behind them a sign of the street, blurred. Put a `bare` lamp of its colour before it */
export const windowOf = (colour: RGB, wide = 0.9, high = 1): Look => own('window on the street', [wide, 0.1, high], (s, r: () => number) => {
  const w = wide / 2, rows = 3, f = 0.05, bar = 0.028, tall = (high - f * 2 - bar * (rows - 1)) / rows, broad = w - f - bar / 2, N = 12;
  for (let row = 0; row < rows; row++) for (const k of [-1, 1]) {
    const x0 = k < 0 ? -w + f : bar / 2, y0 = f + row * (tall + bar), ax = between(r, -0.07, 0.07), ay = between(r, -0.04, 0.04), old = between(r, 0.75, 1.1), ids: number[] = [];
    /* (darker along its edges: the bars stand before it) */ for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const u = i / N, v = j / N, edge = Math.min(1, 0.35 + 5 * Math.min(u, 1 - u, v, (1 - v) * 0.7)), x = x0 + broad * u, y = y0 + tall * v, c = across(x / w + ax, y / high + ay, colour), by = old * edge; ids.push(s.point([x, y, -0.05], [0, 0, 1], x, y, plain([c[0] * by, c[1] * by, c[2] * by], { glow: 0.22 }))); }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = ids[j * (N + 1) + i]!, b = ids[j * (N + 1) + i + 1]!, c = ids[(j + 1) * (N + 1) + i + 1]!, d = ids[(j + 1) * (N + 1) + i]!; s.tri(a, b, c); s.tri(a, c, d); }
  }
  for (const x of [-w, w - f]) s.box([x, 0, -0.06], [x + f, high, 0.045], WOOD, { bevel: 0.006 }); for (const y of [0, high - f]) s.box([-w, y, -0.06], [w, y + f, 0.045], WOOD, { bevel: 0.006 });
  s.box([-bar / 2, f, -0.055], [bar / 2, high - f, 0.012], WOOD, { bevel: 0.006 }); for (let row = 1; row < rows; row++) { const y = f + row * (tall + bar) - bar; s.box([-w + f, y, -0.055], [w - f, y + bar, 0.008], WOOD, { bevel: 0.006 }); } s.box([-w - 0.05, -0.03, -0.06], [w + 0.05, 0.005, 0.11], WOOD, { bevel: 0.006 });
});
/** a board along a wall, full of bolts of cloth with their ends to the room, two and three high */
export const boltShelf = (wide: number): Look => own('shelf of cloth', [wide, 0.42, 0.5], (s, r) => {
  const w = wide / 2; s.box([-w, 0, -0.21], [w, 0.03, 0.2], WOOD); for (let x = -w + 0.2; x < w; x += 0.85) s.box([x, -0.2, -0.21], [x + 0.03, 0, 0.1], WOOD);
  for (let row = 0; row < 3; row++) for (let x = -w + 0.08 + row * 0.07; x < w - 0.06 - row * 0.07; x += 0.142) { if (row === 2 && r() < 0.35) continue; const c = CLOTHS[Math.floor(r() * CLOTHS.length)]!, z = between(r, 0.13, 0.2), y = 0.1 + row * 0.122; s.tube([[x, y, -0.19], [x, y, z]], 0.066, dye(dyed(c, { wet: 0.1 }), 1.5), 16, true); s.tube([[x, y, z], [x, y, z + 0.012]], 0.017, WOOD, 12, true); }
});
/** paper patterns on nails: a back, a sleeve, a front, with the chalk lines on them */
export const patterns = (wide: number): Look => own('paper patterns', [wide, 0.05, 0.9], (s, r: () => number) => {
  const w = wide / 2, n = 4, step = wide / n;
  for (let i = 0; i < n; i++) { const x = -w + step * (i + 0.5), tall = between(r, 0.6, 0.85), b = step * 0.4, top = 0.88, z = -0.02 + i % 2 * 0.006, paper = dye(PAPER, between(r, 0.8, 1.35)), sleeve = i % 2 === 1; piece(s, x, top, b, tall, z, paper, sleeve); s.box([x - 0.006, top - 0.03, z], [x + 0.006, top - 0.018, z + 0.02], STEEL); for (const u of [0.3, 0.55, 0.8]) s.box([x - b * 0.6, top - tall * u, z + 0.001], [x + b * 0.6, top - tall * u + 0.004, z + 0.002], plain([0.3, 0.06, 0.05]), { skip: 'z' }); }
});
function piece(s: Shape, x: number, top: number, b: number, tall: number, z: number, paper: ReturnType<typeof dye>, sleeve: boolean): void {
  const line: readonly (readonly [number, number])[] = sleeve ? [[0.35, 0], [0.95, 0.14], [0.8, 0.5], [0.55, 1]] : [[0.4, 0], [0.85, 0.07], [0.7, 0.28], [0.8, 0.5], [1, 1]];
  for (let i = 1; i < line.length; i++) { const [a, u] = line[i - 1]!, [c, v] = line[i]!; s.quad([x - c * b, top - v * tall, z], [x + c * b, top - v * tall, z], [x + a * b, top - u * tall, z], [x - a * b, top - u * tall, z], paper); }
}
/** a coat that is not finished, on a form: tacked in white, a tape round its neck */
export const halfCoat = (which: number): Look => own('half-made coat on a form', [0.55, 0.5, 1.75], (s) => {
  turned(s, [0, 0.02, 0], [[0.2, 0], [0.19, 0.02], [0.04, 0.05], [0.02, 0.09], [0.02, 0.6]], WOOD, 12);
  s.at([0, 1.6, 0], 0, () => { robe(s, which, 1.05, 0.03); turned(s, [0, 0, 0], [[0.05, -0.02], [0.045, 0.04], [0.02, 0.07], [0.028, 0.1], [0, 0.13]], WOOD, 10); const white = plain([0.75, 0.73, 0.66]); for (let i = 0; i < 15; i++) s.box([-0.05, -0.2 - i * 0.05, 0.128 + i * 0.002], [-0.044, -0.175 - i * 0.05, 0.136 + i * 0.002], white); for (let i = 0; i < 9; i++) s.box([-0.12 + i * 0.03, -0.42, 0.13], [-0.105 + i * 0.03, -0.414, 0.137], white); });
  s.tube([[-0.07, 1.3, 0.13], [-0.075, 1.52, 0.1], [-0.05, 1.62, 0.02], [0, 1.64, -0.05], [0.05, 1.62, 0.02], [0.08, 1.52, 0.1], [0.075, 1.2, 0.14]], 0.008, dye(BRASS, 1.4), 4);
});
/** wooden moulds for cakes on their nails, each cut with another pattern */
export const mouldWall = (wide: number): Look => own('wall of cake moulds', [wide, 0.08, 1.05], (s, r: () => number) => {
  const w = wide / 2, step = 0.2; for (const [row, y] of [0.78, 0.4, 0.02].entries()) { s.box([-w, y + 0.24, -0.04], [w, y + 0.265, -0.015], WOOD, { bevel: 0.004 }); for (let x = -w + 0.1 + row % 2 * 0.06; x < w - 0.06; x += step) { if (r() < 0.1) continue; const paint = dye(r() < 0.35 ? BARE : WOOD, between(r, 0.75, 1.15)), h = between(r, 0.052, 0.07), round = r() < 0.6; s.box([x - 0.013, y + 0.12, -0.012], [x + 0.013, y + 0.27, 0.012], paint, { bevel: 0.005 }); s.box([x - h, y, -0.014], [x + h, y + h * 2, 0.016], paint, { bevel: 0.012 }); const n = round ? 20 : 4, q = h * 0.72, cy = y + h; for (const [k, tint] of [[1, 0.16], [0.6, 0.34], [0.3, 0.14]] as const) { const at = (i: number): V3 => { const a = (i + (round ? 0 : 0.5)) / n * Math.PI * 2; return [x + Math.cos(a) * q * k, cy + Math.sin(a) * q * k, 0.0165 + (1 - k) * 0.001]; }; for (let i = 0; i < n; i++) s.quad([x, cy, at(0)[2]], at(i), at(i + 1), at(i + 1), plain([tint * 1.3, tint * 0.8, tint * 0.4])); } } }
});
/** a low cupboard for something to stand on */
export const foot = (wide: number, deep: number, high: number): Look => own('low cupboard', [wide, deep, high], (s) => {
  const w = wide / 2, d = deep / 2; s.box([-w + 0.02, 0, -d], [w - 0.02, 0.06, d - 0.03], BLACK); s.box([-w, 0.06, -d], [w, high - 0.03, d - 0.015], RED_WOOD, { bevel: 0.006 }); s.box([-w - 0.015, high - 0.03, -d], [w + 0.015, high, d], RED_WOOD, { bevel: 0.007 }); for (const k of [-1, 1]) { s.box([k < 0 ? -w + 0.03 : 0.01, 0.11, d - 0.016], [k < 0 ? -0.01 : w - 0.03, high - 0.08, d - 0.004], WOOD, { bevel: 0.006 }); turned(s, [k * 0.04, high * 0.55, d + 0.004], [[0, -0.011], [0.009, -0.007], [0.011, 0], [0.009, 0.007], [0, 0.011]], BRASS, 16); }
});
/** photographs drying on a string, each held by a peg */
export const drying = (wide: number, seed = 0): Look => own('photographs on a string', [wide, 0.06, 0.3], (s, r: () => number) => {
  const w = wide / 2, sag = (x: number): number => 0.27 - 0.05 * (1 - (x / w) ** 2); s.tube(Array.from({ length: 13 }, (_, i) => { const x = -w + wide * i / 12; return [x, sag(x), 0] as V3; }), 0.0016, BLACK, 5);
  for (let x = -w + 0.12, i = seed; x < w - 0.06; x += 0.19, i++) { const y = sag(x), tilt = between(r, -5, 5); s.at([x, y, 0], tilt * 2, () => { const h = 0.17, a = 0.062; s.box([-a, -h, -0.001], [a, -0.008, 0.001], plain([0.62, 0.6, 0.55])); const z = 0.0016, q = (x0: number, y0: number, x1: number, y1: number, g: number, up = 0): void => { s.quad([x0, y0, z + up], [x1, y0, z + up], [x1, y1, z + up], [x0, y1, z + up], plain([g, g, g * 0.95])); }; q(-a + 0.007, -h + 0.007, a - 0.007, -0.015, 0.3 + i % 3 * 0.06); /* (always a door, and somebody before it) */ q(-0.026, -h + 0.02, 0.026, -0.05, 0.08, 0.0004); const n = 1 + (i * 7) % 3; for (let k = 0; k < n; k++) { const at = (k - (n - 1) / 2) * 0.026; q(at - 0.009, -h + 0.014, at + 0.009, -0.098 + (k + i) % 2 * 0.012, 0.16 + (k + i) % 3 * 0.16, 0.0008); q(at - 0.005, -0.096 + (k + i) % 2 * 0.012, at + 0.005, -0.082 + (k + i) % 2 * 0.012, 0.5, 0.0008); } s.box([-0.005, -0.02, -0.006], [0.005, 0.012, 0.006], BARE, { bevel: 0.002 }); }); }
});
/** cages for crickets on hooks under a shelf of wood, some with a cloth over them */
export const cages = (wide: number): Look => own('cricket cages on hooks', [wide, 0.2, 0.42], (s, r: () => number) => {
  const w = wide / 2; s.box([-w, 0.38, -0.1], [w, 0.405, 0.1], WOOD, { bevel: 0.005 }); for (let x = -w + 0.12; x < w - 0.08; x += 0.19) { const c = dyed([between(r, 0.24, 0.38), between(r, 0.17, 0.27), 0.1], { wet: 0.2 }), h = between(r, 0.1, 0.15), y = 0.27 - h, R = between(r, 0.045, 0.06); s.tube([[x, 0.38, 0], [x, 0.27, 0]], 0.0015, BRASS, 5); for (const q of [y, y + h]) turned(s, [x, q, 0], [[0, 0], [R + 0.004, 0], [R + 0.004, 0.008], [0, 0.0085]], c, 22); for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; s.tube([[x + Math.cos(a) * R, y, Math.sin(a) * R], [x + Math.cos(a) * R * 1.1, y + h / 2, Math.sin(a) * R * 1.1], [x + Math.cos(a) * R, y + h, Math.sin(a) * R]], 0.0017, c, 5); } if (r() < 0.35) turned(s, [x, y - 0.01, 0], [[R + 0.02, 0], [R + 0.012, h * 0.6], [R * 0.8, h + 0.02], [0, h + 0.03]], dye(dyed(CLOTHS[Math.floor(r() * CLOTHS.length)]!), 1.2), 18); }
});
/** a bench with a dark cloth over it down to the floor */
export const draped = (wide: number, deep: number, high: number): Look => own('bench under a cloth', [wide, deep, high], (s) => {
  const w = wide / 2, d = deep / 2, c = dyed([0.09, 0.03, 0.05]); s.box([-w + 0.02, 0, -d + 0.02], [w - 0.02, high - 0.01, d - 0.05], WOOD); s.quad([-w, high, d - 0.02], [w, high, d - 0.02], [w, high, -d], [-w, high, -d], c);
  cloth(s, (u, v) => [-w + u * wide, high - v * (high - 0.02), d - 0.03 + Math.sin(u * wide * 26) * 0.014 * v + v * 0.012], Math.round(wide * 26), 6, c, { wide, tall: high }); for (const k of [-1, 1]) cloth(s, (u, v) => [k * (w + 0.004 + Math.sin(u * deep * 26) * 0.012 * v), high - v * (high - 0.02), k * (d - 0.02 - u * (deep - 0.02))], 10, 5, c, { wide: deep, tall: high });
});
/** a long tube on the ceiling, its foot at `up` */
export const tube = (long: number, colour: RGB): Look => own('tube on the ceiling', [long, 0.12, 0.1], (s) => { const l = long / 2; s.box([-l, 0.05, -0.05], [l, 0.09, 0.05], STEEL, { bevel: 0.008 }); s.tube([[-l + 0.05, 0.025, 0], [l - 0.05, 0.025, 0]], 0.016, plain(colour, { glow: 0.9 }), 16, true); for (const k of [-1, 1]) s.box([k * (l - 0.03) - 0.02, 0, -0.02], [k * (l - 0.03) + 0.02, 0.05, 0.02], BLACK, { bevel: 0.004 }); });
/** a length of cloth on a pole before the wall, in the colour of whoever lives there */
export const banner = (colour: RGB, wide = 1.1, high = 1.1): Look => own('cloth on a pole', [wide, 0.12, high], (s) => { const w = wide / 2; s.tube([[-w, high - 0.03, 0], [w, high - 0.03, 0]], 0.014, WOOD, 6, true); hung(s, [-w + 0.05, w - 0.05], high - 0.04, high - 0.08, 0, dyed(colour), { deep: 0.022, seed: wide * 7, fine: 0.36 }); });
/** a rug in that colour with a darker edge */
export const rug = (colour: RGB, wide: number, deep: number): Look => own('rug', [wide, deep, 0.02], (s) => { const w = wide / 2, d = deep / 2; s.box([-w, 0, -d], [w, 0.012, d], dyed([colour[0] * 0.45, colour[1] * 0.45, colour[2] * 0.45]), { skip: 'y' }); s.box([-w + 0.12, 0.012, -d + 0.12], [w - 0.12, 0.016, d - 0.12], dyed(colour), { skip: 'y' }); });

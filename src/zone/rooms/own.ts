// Things rooms have that no list of furniture has: a window with the street's light in it, and what only a tailor has. A card names them like any other thing (`it: windowOf(...)`).
import { robe } from '../../look/doors/insides';
import type { Shape } from '../../look/parts/shape';
import { BRASS, CLOTHS, PAPER, STEEL, WOOD, between, dye, dyed, plain, turned, type RGB } from '../../look/things/make';
import type { Look } from '../../look/things/thing';

const own = (name: string, size: readonly [number, number, number], draw: Look['draw']): Look => ({ kind: 'own', name, taste: [], use: 'none', size, draw });
/** A window on a wall, its foot at `up`: panes of old glass that glow in the colour of the signs outside, brighter below, where they hang. Put a `bare` lamp of that colour before it */
export const windowOf = (colour: RGB, wide = 0.9, high = 1): Look => own('window on the street', [wide, 0.1, high], (s) => {
  const w = wide / 2, rows = 3, f = 0.05; s.box([-w, 0, -0.05], [w, high, -0.045], plain([0.01, 0.01, 0.012]));
  for (let r = 0; r < rows; r++) for (const k of [-1, 1]) { const y0 = f + (high - f) / rows * r, y1 = f + (high - f) / rows * (r + 1) - 0.03, x0 = k < 0 ? -w + f : 0.015, x1 = k < 0 ? -0.015 : w - f, by = [0.62, 0.3, 0.12][r]! * (k < 0 ? 1 : 0.7); s.quad([x0, y0, -0.035], [x1, y0, -0.035], [x1, y1, -0.035], [x0, y1, -0.035], plain([colour[0] * by, colour[1] * by, colour[2] * by], { glow: 0.22 })); }
  for (const x of [-w, w - f]) s.box([x, 0, -0.05], [x + f, high, 0.02], WOOD); s.box([-0.015, 0, -0.045], [0.015, high, 0], WOOD); for (let r = 0; r <= rows; r++) { const y = (high - f) / rows * r; s.box([-w, y, -0.045], [w, y + (r % rows ? 0.03 : f), r % rows ? 0 : 0.02], WOOD); } s.box([-w - 0.05, -0.03, -0.05], [w + 0.05, 0, 0.09], WOOD);
});
/** a board along a wall, full of bolts of cloth with their ends to the room, two and three high */
export const boltShelf = (wide: number): Look => own('shelf of cloth', [wide, 0.42, 0.5], (s, r) => {
  const w = wide / 2; s.box([-w, 0, -0.21], [w, 0.03, 0.2], WOOD); for (let x = -w + 0.2; x < w; x += 0.85) s.box([x, -0.2, -0.21], [x + 0.03, 0, 0.1], WOOD);
  for (let row = 0; row < 3; row++) for (let x = -w + 0.08 + row * 0.07; x < w - 0.06 - row * 0.07; x += 0.142) { if (row === 2 && r() < 0.35) continue; const c = CLOTHS[Math.floor(r() * CLOTHS.length)]!, z = between(r, 0.13, 0.2), y = 0.1 + row * 0.122; s.tube([[x, y, -0.19], [x, y, z]], 0.066, dye(dyed(c, { wet: 0.1 }), 1.5), 10, true); s.tube([[x, y, z], [x, y, z + 0.012]], 0.017, WOOD, 6, true); }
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

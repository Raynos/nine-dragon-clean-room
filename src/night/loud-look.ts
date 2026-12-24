// Draws what loud.ts names: the five kitchens, the galleries along the walls, the neon over them, the second net of lanterns and the dragon of silk. All of it goes
// into the same few meshes as the rest of the market, so it costs no draw of its own. The stalls among it are drawn with the others (floor.ts).
import type { Solid } from '../core/place';
import type { Block } from '../look/kit/block';
import { hangSign, neonSign } from '../look/parts/parts';
import type { Paint, Shape, V3 } from '../look/parts/shape';
import { turned } from '../look/things/make';
import { DRAGON, GALLERIES, HEARTH, HEARTHS, NEON, NET, NOODLES, off, type DishLook, type Gallery, type Hearth } from './loud';
import { CORD, GOLD, paper, RED, rgb, solid, WOOD, X, Z, type RGB } from './parts';

const flat = (r: number, g: number, b: number, glow = 0, wet = 0.15): Paint => ({ scan: 'plain', tint: [r, g, b], wet, ...(glow && { glow }) });
const TIN: Paint = { scan: 'plain', tint: [0.42, 0.42, 0.44], metal: 1, wet: 0.7 }, SOOT = flat(0.025, 0.022, 0.02, 0, 0.6), COALS = flat(1, 0.24, 0.03, 0.34), BOARDS: Paint = { scan: 'wood-planks', tint: [0.62, 0.42, 0.28], wet: 0.5, grime: 0.5 }, LACQUER: Paint = { scan: 'wood-planks', tint: [0.72, 0.1, 0.06], wet: 0.85, grime: 0.35 };
const SKIN = flat(0.42, 0.11, 0.025, 0, 0.95), FISH = flat(0.95, 0.56, 0.08, 0.02, 0.8), TOFU = flat(0.72, 0.5, 0.2, 0, 0.5), CLAY = flat(0.34, 0.2, 0.12), BROTH = flat(0.62, 0.32, 0.08, 0.03, 0.95), BOWL = flat(0.8, 0.78, 0.7, 0, 0.7), COPPER: Paint = { scan: 'plain', tint: [0.75, 0.3, 0.12], metal: 1, wet: 0.8 };

const pan = (s: Shape, x: number, y: number, z: number, r: number, inside: Paint): void => { turned(s, [x, y, z], [[r * 0.4, 0], [r * 0.85, 0.07], [r, 0.16], [r * 0.93, 0.16], [r * 0.8, 0.1], [0, 0.1]], SOOT, 16, { paints: [SOOT, SOOT, TIN, SOOT, inside] }); };
const ball = (s: Shape, x: number, y: number, z: number, r: number, paint: Paint): void => turned(s, [x, y, z], [[0.001, 0], [r * 0.8, r * 0.4], [r, r], [r * 0.75, r * 1.65], [0, r * 2]], paint, 7);
/** what lies and hangs on the counter: x to the right hand of whoever looks at it, z towards him, the counter's top at `top` */
const DISH: Readonly<Record<DishLook, (s: Shape, top: number) => void>> = {
  goose(s, top) {
    s.tube([[-1.15, 2.12, 0.5], [1.15, 2.12, 0.5]], 0.018, TIN, 6);
    for (let i = 0; i < 6; i++) { const x = -0.95 + i * 0.38, y = 1.32 + (i % 2) * 0.05; s.tube([[x, 2.12, 0.5], [x + 0.02, 2.02, 0.5], [x, y + 0.6, 0.5]], 0.008, TIN, 4); turned(s, [x, y, 0.5], [[0.001, 0], [0.08, 0.05], [0.125, 0.17], [0.12, 0.28], [0.07, 0.4], [0.035, 0.52], [0.03, 0.66], [0, 0.68]], SKIN, 9); for (const e of [-0.1, 0.1]) s.tube([[x + e * 0.7, y + 0.1, 0.5], [x + e * 1.1, y - 0.03, 0.52]], 0.018, SKIN, 5); }
    s.box([-0.5, top, 0.2], [0.5, top + 0.05, 0.62], BOARDS); for (let i = 0; i < 7; i++) s.box([-0.36 + i * 0.09, top + 0.05, 0.3], [-0.3 + i * 0.09, top + 0.1, 0.5], SKIN, { bevel: 0.012 });
  },
  balls(s, top) {
    for (const x of [-0.62, 0.55]) { pan(s, x, top, 0.4, 0.42, BROTH); for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 0.075 * Math.sqrt(i); ball(s, x + Math.cos(a) * r, top + 0.09, 0.4 + Math.sin(a) * r, 0.042, FISH); } }
    // and on their sticks, in a glass
    for (let i = 0; i < 9; i++) { const x = -0.12 + (i % 3) * 0.07, z = 0.5 + Math.floor(i / 3) * 0.06, lean = (i % 3 - 1) * 0.06; s.tube([[x, top, z], [x + lean, top + 0.42, z]], 0.004, WOOD, 3); for (let k = 0; k < 3; k++) ball(s, x + lean * (0.55 + k * 0.17), top + 0.2 + k * 0.075, z, 0.034, FISH); }
  },
  pots(s, top) {
    for (let i = 0; i < 6; i++) { const x = -0.95 + i * 0.38, z = i % 2 ? 0.28 : 0.52, open = i % 3 === 1; turned(s, [x, top, z], [[0.15, 0], [0.16, 0.05], [0.1, 0.06]], COALS, 10); turned(s, [x, top + 0.05, z], [[0.1, 0], [0.16, 0.05], [0.155, 0.14], [0.165, 0.16], ...(open ? [[0.14, 0.15], [0, 0.13]] as const : [[0.1, 0.21], [0.03, 0.23], [0.03, 0.26], [0, 0.27]] as const)], CLAY, 12, open ? { paints: [CLAY, CLAY, CLAY, CLAY, flat(0.8, 0.74, 0.6)] } : {}); s.tube([[x + 0.14, top + 0.17, z], [x + 0.29, top + 0.2, z + 0.05]], 0.016, CLAY, 5); }
  },
  tofu(s, top) {
    for (const x of [-0.6, 0.6]) { pan(s, x, top, 0.4, 0.46, flat(0.2, 0.09, 0.02, 0, 1)); for (let i = 0; i < 14; i++) { const a = i * 2.4, r = 0.085 * Math.sqrt(i), px = x + Math.cos(a) * r, pz = 0.4 + Math.sin(a) * r; s.at([px, top + 0.09, pz], i * 37, () => s.box([-0.045, 0, -0.045], [0.045, 0.06, 0.045], TOFU, { bevel: 0.01 })); } }
    s.box([-0.16, top, 0.3], [0.16, top + 0.13, 0.6], flat(0.5, 0.05, 0.03), { bevel: 0.01 }); s.quad([-0.13, top + 0.131, 0.57], [0.13, top + 0.131, 0.57], [0.13, top + 0.131, 0.33], [-0.13, top + 0.131, 0.33], flat(0.7, 0.06, 0.02, 0.01, 1));
  },
  soup(s, top) {
    for (const [x, r] of [[-0.62, 0.36], [0.3, 0.3]] as const) { turned(s, [x, top, 0.38], [[r * 0.8, 0], [r, 0.12], [r, 0.46], [r * 1.06, 0.48], [r * 0.95, 0.48], [r * 0.93, 0.4], [0, 0.4]], COPPER, 18, { paints: [COPPER, COPPER, COPPER, COPPER, COPPER, BROTH] }); for (const e of [-1, 1]) s.tube([[x + e * r, top + 0.3, 0.33], [x + e * (r + 0.07), top + 0.34, 0.38], [x + e * r, top + 0.3, 0.43]], 0.014, COPPER, 5); }
    for (let i = 0; i < 8; i++) turned(s, [0.9 + (i % 2) * 0.2, top + Math.floor(i / 2) * 0.05, 0.4], [[0.04, 0], [0.085, 0.06], [0.075, 0.055], [0, 0.03]], BOWL, 9);
  },
};
/** A kitchen: a lacquered counter with coals in its belly, what is cooked there, and a tin roof on four posts with its word in tubes */
function hearth(s: Shape, { x, z, turn, look, word, colour }: Hearth): void {
  const w = HEARTH.wide / 2, top = HEARTH.high, text = [...word], size = text.length > 1 ? 0.62 : 0.8;
  s.at([X(x), 0, Z(z)], turn, () => {
    s.box([-w, 0, 0], [w, top - 0.05, HEARTH.deep], LACQUER, { bevel: 0.02, skip: 'y' }); s.box([-w - 0.05, top - 0.05, -0.04], [w + 0.05, top, HEARTH.deep + 0.06], TIN, { bevel: 0.012 });
    // (the coals behind their grate)
    for (const e of [-0.62, 0.62]) { s.box([e - 0.36, 0.3, HEARTH.deep - 0.02], [e + 0.36, 0.56, HEARTH.deep + 0.012], SOOT); s.box([e - 0.31, 0.34, HEARTH.deep], [e + 0.31, 0.46, HEARTH.deep + 0.018], COALS); for (let i = 0; i < 6; i++) s.box([e - 0.29 + i * 0.112, 0.31, HEARTH.deep + 0.018], [e - 0.27 + i * 0.112, 0.55, HEARTH.deep + 0.034], SOOT); }
    DISH[look](s, top);
    for (const px of [-w, w]) for (const pz of [-0.2, 0.95]) s.tube([[px, 0, pz], [px, 2.55, pz]], 0.03, TIN, 6);
    s.quad([-w - 0.25, 2.5, 1.25], [w + 0.25, 2.5, 1.25], [w + 0.25, 2.78, -0.35], [-w - 0.25, 2.78, -0.35], { scan: 'metal-sheet', tint: [0.7, 0.55, 0.5], wet: 0.8, grime: 0.8 }); s.quad([w + 0.25, 2.49, 1.25], [-w - 0.25, 2.49, 1.25], [-w - 0.25, 2.77, -0.35], [w + 0.25, 2.77, -0.35], SOOT);
    // little cloths along its edge, and a lantern at each corner
    for (let i = 0; i < 7; i++) { const a = -w - 0.2 + i * (HEARTH.wide + 0.4) / 7, c = a + (HEARTH.wide + 0.4) / 7 - 0.03, p = i % 2 ? flat(0.75, 0.62, 0.4) : flat(0.6, 0.05, 0.03); s.quad([a, 2.22, 1.26], [c, 2.22, 1.26], [c, 2.5, 1.25], [a, 2.5, 1.25], p); s.quad([c, 2.22, 1.255], [a, 2.22, 1.255], [a, 2.5, 1.245], [c, 2.5, 1.245], p); }
    for (const e of [-1, 1]) { s.tube([[e * (w + 0.2), 2.5, 1.2], [e * (w + 0.2), 2.3, 1.2]], 0.008, CORD, 3); paper(s, [e * (w + 0.2), 1.92, 1.2], 0.42, [1, 0.3, 0.06]); }
    s.at([0, 2.72, 0.5], 0, () => { neonSign(s, word, { size, colour: rgb(colour), edge: [1, 0.4, 0.1], round: true, both: true, power: 34, glow: 0.62, board: { scan: 'wood-planks', tint: [0.16, 0.06, 0.05], wet: 0.8, grime: 0.8 } }); });
    s.lamp({ at: [0, 2.15, 0.9], colour: [1, 0.62, 0.3], power: 90, reach: 7.5, kind: 'lamp' }); s.lamp({ at: [0, 0.5, 1.2], colour: [1, 0.3, 0.06], power: 26, reach: 3.5, kind: 'lamp' });
  });
}
/** The noodle cart: a red box on two wheels, a pot that steams, bowls, and a striped cloth over it with a lantern at each end */
function noodles(s: Shape): Solid {
  const { x, z, turn, wide, deep, high } = NOODLES, w = wide / 2;
  s.at([X(x), 0, Z(z)], turn, () => {
    s.box([-w, 0.34, 0], [w, high - 0.04, deep], LACQUER, { bevel: 0.02 }); s.box([-w - 0.06, high - 0.04, -0.05], [w + 0.06, high, deep + 0.08], BOARDS, { bevel: 0.01 }); s.box([-w + 0.12, 0.44, deep], [w - 0.12, 0.8, deep + 0.015], GOLD);
    for (const e of [-1, 1]) { s.at([e * (w + 0.05), 0.36, deep / 2], 0, () => { for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, c = (i + 1) / 12 * Math.PI * 2; s.tube([[0, Math.sin(a) * 0.34, Math.cos(a) * 0.34], [0, Math.sin(c) * 0.34, Math.cos(c) * 0.34]], 0.026, SOOT, 5); if (i % 2 === 0) s.tube([[0, 0, 0], [0, Math.sin(a) * 0.34, Math.cos(a) * 0.34]], 0.014, WOOD, 4); } }); s.tube([[e * (w - 0.04), high, 0.04], [e * (w - 0.04), 2.32, 0.04]], 0.024, WOOD, 6); s.tube([[e * (w - 0.04), high, deep], [e * (w - 0.04), 2.2, deep]], 0.024, WOOD, 6); s.tube([[e * (w + 0.1), 2.18, deep + 0.3], [e * (w + 0.1), 2.06, deep + 0.3]], 0.008, CORD, 3); paper(s, [e * (w + 0.1), 1.7, deep + 0.3], 0.38, [1, 0.42, 0.08]); }
    turned(s, [-0.4, high, 0.38], [[0.2, 0], [0.26, 0.08], [0.26, 0.34], [0.28, 0.36], [0.24, 0.36], [0.23, 0.29], [0, 0.29]], COPPER, 16, { paints: [COPPER, COPPER, COPPER, COPPER, COPPER, BROTH] }); for (let i = 0; i < 9; i++) turned(s, [0.18 + (i % 3) * 0.21, high + Math.floor(i / 3) * 0.05, 0.4], [[0.04, 0], [0.085, 0.06], [0.075, 0.055], [0, 0.03]], BOWL, 9);
    for (let i = 0; i < 6; i++) { const a = -w - 0.18 + i * (wide + 0.36) / 6, c = a + (wide + 0.36) / 6, p = i % 2 ? flat(0.8, 0.66, 0.42) : flat(0.6, 0.05, 0.03); s.quad([a, 2.18, deep + 0.38], [c, 2.18, deep + 0.38], [c, 2.42, -0.2], [a, 2.42, -0.2], p); s.quad([c, 2.17, deep + 0.38], [a, 2.17, deep + 0.38], [a, 2.41, -0.2], [c, 2.41, -0.2], p); s.quad([a, 1.98, deep + 0.39], [c, 1.98, deep + 0.39], [c, 2.18, deep + 0.38], [a, 2.18, deep + 0.38], p); }
    s.lamp({ at: [0, 1.85, 0.85], colour: [1, 0.6, 0.28], power: 70, reach: 6.5, kind: 'lamp' });
  });
  const p = off(x, z, turn, deep / 2); return solid(p.x - w - 0.08, p.x + w + 0.08, 0, high, p.z - deep / 2 - 0.05, p.z + deep / 2 + 0.05);
}
/** A gallery along a wall: boards on struts, a red rail with lanterns under it, tables, a cloth over all of it and its name in tubes on the rail */
function gallery(b: Block, { from: [x0, z0], to: [x1, z1], y, turn, deep, word, colour }: Gallery, n: number, phone: boolean): Solid[] {
  const s = b.walls, long = Math.hypot(x1 - x0, z1 - z0), half = long / 2, posts = Math.max(2, Math.round(long / 2.6)), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, tints: readonly RGB[] = [[0.5, 0.05, 0.03], [0.06, 0.3, 0.3], [0.62, 0.4, 0.12]];
  s.at([X(mx), y, Z(mz)], turn, () => {
    s.box([-half, -0.12, 0], [half, 0, deep], BOARDS, { bevel: 0.01 }); s.box([-half, -0.3, deep - 0.09], [half, 0.02, deep + 0.05], GOLD, { bevel: 0.015 });
    for (let i = 0; i <= posts; i++) { const x = -half + 0.06 + i * (long - 0.12) / posts; s.tube([[x, -1.25, 0.03], [x, -0.14, deep - 0.15]], 0.045, WOOD, 6); s.box([x - 0.05, 0, deep - 0.08], [x + 0.05, 2.75, deep + 0.02], RED, { bevel: phone ? 0 : 0.01 }); if (i < posts && !(phone && i % 2)) { const c = x + (long - 0.12) / posts / 2; s.tube([[c, -0.3, deep], [c, -0.46, deep]], 0.008, CORD, 3); paper(s, [c, -0.92, deep], 0.52, i % 3 === 1 ? [1, 0.5, 0.08] : [1, 0.2, 0.06]); } }
    for (const [h, r] of [[1.02, 0.04], [0.62, 0.022], [0.3, 0.022]] as const) s.tube([[-half, h, deep - 0.03], [half, h, deep - 0.03]], r, RED, 6);
    // a cloth in broad stripes, from the wall down over the rail
    const cloths = Math.max(3, Math.round(long / 1.1)); for (let i = 0; i < cloths; i++) { const a = -half + i * long / cloths, c = a + long / cloths, t = tints[(i % 2 ? n + 1 : n) % 3]!, p: Paint = { scan: 'plaster-pink', tint: rgb(t), wet: 0.4, grime: 0.5 }; s.quad([a, 2.7, deep + 0.4], [c, 2.7, deep + 0.4], [c, 3.35, 0], [a, 3.35, 0], p); s.quad([c, 2.69, deep + 0.4], [a, 2.69, deep + 0.4], [a, 3.34, 0], [c, 3.34, 0], p); s.quad([a, 2.42, deep + 0.42], [c, 2.42, deep + 0.42], [c, 2.7, deep + 0.4], [a, 2.7, deep + 0.4], p); }
    // small tables, with a bowl on each
    for (let x = -half + 1.3; x < half - 0.8 && !phone; x += 2.3) { turned(s, [x, 0, 0.42], [[0.2, 0], [0.04, 0.04], [0.04, 0.7], [0.34, 0.72], [0.34, 0.75], [0, 0.75]], WOOD, 10); turned(s, [x + 0.08, 0.75, 0.46], [[0.04, 0], [0.085, 0.06], [0.07, 0.055], [0, 0.03]], BOWL, 7); }
    for (let i = 0; i < Math.max(1, Math.round(long / 6)); i++) s.lamp({ at: [-half + (i + 0.5) * long / Math.max(1, Math.round(long / 6)), 1.9, deep * 0.6], colour: [1, 0.62, 0.3], power: 80, reach: 8, kind: 'lamp' });
    s.at([0, -0.02, deep + 0.12], 0, () => { neonSign(s, word, { size: 0.78, colour: rgb(colour), edge: [1, 0.2, 0.06], round: true, sides: phone ? 3 : 5, power: 44, glow: 0.62, board: { scan: 'wood-planks', tint: [0.14, 0.05, 0.05], wet: 0.8, grime: 0.8 } }); });
  });
  // it bears whoever gets up there, and its rail holds him
  const box = (o0: number, o1: number, h0: number, h1: number, tone: Solid['tone']): Solid => { const p = off(x0, z0, turn, o0), q = off(x1, z1, turn, o1); return solid(Math.min(p.x, q.x), Math.max(p.x, q.x), h0, h1, Math.min(p.z, q.z), Math.max(p.z, q.z), tone); };
  return [box(0, deep, y - 0.12, y, 'floor'), box(deep - 0.08, deep + 0.04, y, y + 1.05, 'wall')];
}
/** The dragon: rings of silk round a line that swings from lane to lane, lit from inside, a crest of gold, and a head as big as a cart */
function dragon(s: Shape, phone: boolean): void {
  const points = DRAGON.map(([x, y, z]): V3 => [X(x), y, Z(z)]), at = (t: number): V3 => {
    const q = Math.min(points.length - 1.001, Math.max(0, t)), i = Math.floor(q), f = q - i, p = (k: number): V3 => points[Math.min(points.length - 1, Math.max(0, k))]!, a = p(i - 1), b = p(i), c = p(i + 1), d = p(i + 2);
    return [0, 1, 2].map((k) => 0.5 * (2 * b[k]! + (c[k]! - a[k]!) * f + (2 * a[k]! - 5 * b[k]! + 4 * c[k]! - d[k]!) * f * f + (3 * b[k]! - a[k]! - 3 * c[k]! + d[k]!) * f ** 3)) as unknown as V3;
  };
  const EVERY = phone ? 6 : 12, rings = (points.length - 1) * EVERY, sides = phone ? 6 : 10, wide = (i: number): number => { const t = i / rings; return 0.62 * Math.min(1, t * 7 + 0.12) * (1 - 0.22 * Math.max(0, t - 0.93) / 0.07) * (i % 2 ? 0.93 : 1); };
  const frame = (i: number): { p: V3; r: V3; u: V3 } => { const t = i / EVERY, p = at(t), n = at(t + 0.03), m = at(t - 0.03), dx = n[0] - m[0], dy = n[1] - m[1], dz = n[2] - m[2], l = Math.hypot(dx, dy, dz) || 1, h = Math.hypot(dx, dz) || 1, r: V3 = [dz / h, 0, -dx / h]; return { p, r, u: [-dy * dx / l / h, h / l, -dy * dz / l / h] }; };
  const edge = ({ p, r, u }: ReturnType<typeof frame>, w: number, k: number): V3 => { const a = k / sides * Math.PI * 2, c = Math.cos(a) * w, d = Math.sin(a) * w; return [p[0] + r[0] * c + u[0] * d, p[1] + r[1] * c + u[1] * d, p[2] + r[2] * c + u[2] * d]; };
  const SILK = [flat(0.86, 0.04, 0.02, 0.03), flat(0.5, 0.012, 0.012, 0.012)], HOOP = flat(1, 0.5, 0.07, 0.05), BELLY = [flat(1, 0.66, 0.24, 0.1), flat(0.95, 0.42, 0.1, 0.06)], CREST = flat(1, 0.55, 0.08, 0.05), DARK = flat(0.1, 0.02, 0.015);
  let a = frame(0); for (let i = 0; i < rings; i++) {
    const b = frame(i + 1), w0 = wide(i), w1 = wide(i + 1); for (let k = 0; k < sides; k++) s.quad(edge(a, w0, k + 1), edge(a, w0, k), edge(b, w1, k), edge(b, w1, k + 1), Math.abs(k + 0.5 - sides * 0.75) <= 1.01 ? BELLY[i % 2]! : i % 6 === 0 ? HOOP : SILK[(i + k) % 2]!);
    // its crest: a flame of gold cloth on every second ring, seen from both sides
    if (i % 2 === 0 && i > 3) { const top = (q: typeof a, w: number, h: number): V3 => [q.p[0] + q.u[0] * (w + h), q.p[1] + q.u[1] * (w + h), q.p[2] + q.u[2] * (w + h)], l = top(a, w0 * 0.9, 0), m = top(b, w1 * 0.9, 0), t = top(a, w0, 0.62); s.quad(l, m, t, t, CREST); s.quad(m, l, t, t, CREST); }
    // (cords up to the ceiling, where one can follow them with one's eyes)
    if (i % (EVERY * 2) === EVERY) s.tube([[a.p[0], a.p[1] + w0, a.p[2]], [a.p[0], 20.6, a.p[2]]], 0.012, CORD, 3);
    a = b;
  }
  // the head looks on along its way
  const end = frame(rings), before = frame(rings - 3), yaw = Math.atan2(end.p[0] - before.p[0], end.p[2] - before.p[2]) * 180 / Math.PI, RED_ = flat(1, 0.13, 0.03, 0.06), YELLOW = flat(1, 0.6, 0.08, 0.1), WHITE = flat(1, 0.9, 0.7, 0.05);
  s.at([end.p[0], end.p[1], end.p[2]], yaw, () => {
    s.box([-0.62, -0.25, -0.35], [0.62, 0.6, 0.75], RED_, { bevel: 0.2 }); s.box([-0.46, 0.02, 0.55], [0.46, 0.42, 1.75], RED_, { bevel: 0.14 }); s.box([-0.42, -0.5, 0.35], [0.42, -0.3, 1.5], YELLOW, { bevel: 0.08 }); s.box([-0.34, -0.3, 0.4], [0.34, 0.03, 1.42], DARK);
    for (const e of [-1, 1]) {
      turned(s, [e * 0.42, 0.42, 0.78], [[0.001, 0], [0.17, 0.09], [0.21, 0.2], [0.15, 0.33], [0, 0.4]], WHITE, 12); turned(s, [e * 0.44, 0.53, 0.94], [[0.001, 0], [0.09, 0.05], [0.09, 0.13], [0, 0.18]], DARK, 9); ball(s, e * 0.22, 0.36, 1.6, 0.11, YELLOW);
      s.tube([[e * 0.32, 0.55, 0.2], [e * 0.55, 0.95, -0.15], [e * 0.5, 1.4, -0.5], [e * 0.75, 1.7, -0.9]], 0.06, YELLOW, 7); s.tube([[e * 0.52, 1.05, -0.2], [e * 0.85, 1.25, -0.25]], 0.045, YELLOW, 6);
      s.tube([[e * 0.38, 0.12, 1.7], [e * 0.9, 0.3, 2], [e * 1.35, -0.1, 1.9], [e * 1.7, -0.75, 1.55]], 0.022, YELLOW, 5);
      for (let i = 0; i < 5; i++) { s.quad([e * 0.4, 0.04, 0.72 + i * 0.2], [e * 0.4, 0.04, 0.84 + i * 0.2], [e * 0.39, -0.17, 0.78 + i * 0.2], [e * 0.39, -0.17, 0.78 + i * 0.2], WHITE); s.quad([e * 0.4, 0.04, 0.84 + i * 0.2], [e * 0.4, 0.04, 0.72 + i * 0.2], [e * 0.39, -0.17, 0.78 + i * 0.2], [e * 0.39, -0.17, 0.78 + i * 0.2], WHITE); }
      // the mane, in strips of cloth
      for (let i = 0; i < 6; i++) { const y = 0.5 - i * 0.17, l: V3 = [e * 0.6, y, -0.1], m: V3 = [e * 0.6, y - 0.15, -0.1], t: V3 = [e * (1.15 - i * 0.05), y + 0.1 - i * 0.06, -0.85 - (i % 2) * 0.25]; s.quad(l, m, t, t, i % 2 ? YELLOW : CREST); s.quad(m, l, t, t, i % 2 ? YELLOW : CREST); }
    }
    s.lamp({ at: [0, 0.3, 2.3], colour: [1, 0.5, 0.15], power: 160, reach: 12, kind: 'lamp' });
  });
  for (const [i, q] of points.entries()) if (i % 2 && i < points.length - 1) s.lamp({ at: [q[0], q[1] - 0.9, q[2]], colour: [1, 0.36, 0.1], power: 190, reach: 14, kind: 'lamp' });
}

/** Draws all of it into `b`, and gives back what stops him: the kitchens' counters and the galleries. Nothing that hangs in the air stops anybody, for one flies there. `phone`: half the lanterns, half the dragon's rings, no tables on the galleries */
export function loud(b: Block, phone = false): Solid[] {
  const s = b.walls, feet: Solid[] = [], /* (they hang over 8 m up: nobody counts the sides of their tubes) */ sides = phone ? 3 : 5;
  for (const h of HEARTHS) { hearth(s, h); const p = off(h.x, h.z, h.turn, HEARTH.deep / 2), side = Math.abs(h.turn) === 90, w = HEARTH.wide / 2 + 0.05, d = HEARTH.deep / 2 + 0.05; feet.push(solid(p.x - (side ? d : w), p.x + (side ? d : w), 0, HEARTH.high, p.z - (side ? w : d), p.z + (side ? w : d))); }
  feet.push(noodles(s)); for (const [i, g] of GALLERIES.entries()) feet.push(...gallery(b, g, i, phone));
  for (const { at: [x, y, z], turn, word, size, colour, hangs } of NEON) s.at([X(x), y, Z(z)], turn, () => { if (hangs) hangSign(s, word, { size, colour: rgb(colour), power: 46, sides }); else neonSign(s, word, { size, colour: rgb(colour), edge: [1, 0.2, 0.06], round: true, sides, power: 60, glow: 0.62, board: { scan: 'wood-planks', tint: [0.12, 0.05, 0.05], wet: 0.8, grime: 0.8 } }); });
  for (const [i, [a, c]] of NET.entries()) if (!phone || i % 2 === 0) b.draw('lanterns', [X(a[0]), a[1], Z(a[2])], 0, { seed: 131 + i, open: true, to: [c[0] - a[0], c[1] - a[1], c[2] - a[2]] });
  dragon(s, phone);
  return feet;
}

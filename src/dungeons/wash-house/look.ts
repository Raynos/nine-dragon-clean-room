// What the wash house looks like, and what of it is solid. Its walls are tiled to a man's height and bare above, nothing here has run for years, and no lamp
// hangs in it: all light is a lantern that somebody has set down (the ones that come with the bets: lanterns.ts).
import type { PlaceParts } from '../../../pages/one/types';
import type { Paint, Shape } from '../../look/parts/shape';
import { Set4 } from '../../look/hall/build';
import { BASIN, DOOR, DRAIN, FIRST, PASSAGE, ROOM, SPOTS, TABLE, v } from './where';

const WHITE: Paint = { scan: 'tile-white', tint: [0.78, 0.76, 0.68], wet: 0.25, grime: 0.9 }, BROWN: Paint = { scan: 'tile-brown', tint: [0.72, 0.5, 0.38], wet: 0.25, grime: 0.8 }, FLOOR: Paint = { scan: 'tile-worn', tint: [0.7, 0.68, 0.62], wet: 0.3, grime: 0.9 };
const BARE: Paint = { scan: 'plaster-mossy', tint: [0.62, 0.6, 0.52], wet: 0.2, grime: 0.9 }, ROOF: Paint = { scan: 'concrete-stained', tint: [0.42, 0.42, 0.4], wet: 0.2, grime: 0.9 }, IRON: Paint = { scan: 'metal-flaking', tint: [0.42, 0.36, 0.3], wet: 0.2, grime: 0.8 }, BLACK: Paint = { scan: 'plain', tint: [0.012, 0.012, 0.014] };
const WOOD: Paint = { scan: 'wood-dark', tint: [0.8, 0.62, 0.45], grime: 0.6 }, PLANK: Paint = { scan: 'wood-planks', tint: [0.55, 0.45, 0.36], grime: 0.7 }, TIN: Paint = { scan: 'plain', tint: [0.42, 0.43, 0.42], metal: 0.8 }, T = 0.4, HIGH = 1.62;
export const FLAME = [1, 0.62, 0.3] as const;
/** a storm lantern, its foot at zero */
export function lantern(s: Shape, glow = 0.8): void {
  s.tube([[0, 0, 0], [0, 0.05, 0]], 0.075, IRON, 12, true); s.tube([[0, 0.05, 0], [0, 0.1, 0], [0, 0.17, 0]], 0.05, { scan: 'plain', tint: [1, 0.66, 0.32], glow }, 12, true); s.tube([[0, 0.17, 0], [0, 0.21, 0]], 0.06, IRON, 12, true); s.tube([[0, 0.21, 0], [0, 0.235, 0]], 0.032, IRON, 10, true);
  for (const x of [-1, 1]) s.tube([[x * 0.066, 0.03, 0], [x * 0.07, 0.19, 0]], 0.006, IRON, 5); s.tube(Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * Math.PI; return [Math.cos(a) * 0.07, 0.19 + Math.sin(a) * 0.11, 0] as const; }), 0.005, IRON, 5);
}
export function build(): PlaceParts {
  const s = new Set4(), { shape } = s, { half: W, long: L, high: H } = ROOM, D = PASSAGE, B = BASIN;
  /** a wall in tiles to a man's height, a brown row on them, bare over it */
  const wall = (x0: number, x1: number, z0: number, z1: number): void => { s.box(x0, x1, 0, HIGH, z0, z1, WHITE); s.box(x0, x1, HIGH, HIGH + 0.16, z0, z1, BROWN); s.box(x0, x1, HIGH + 0.16, H, z0, z1, BARE); };
  s.floor(-W, W, 0, -T, L, FLOOR); s.floor(-W, W, H + T, -T, L + D.deep + T, ROOF, T);
  wall(-W - T, -W, -T, L + T); wall(W, W + T, -T, L + T); for (const x of [-1, 1]) wall(x < 0 ? -W : DOOR.half, x < 0 ? -DOOR.half : W, -T, 0); s.box(-DOOR.half, DOOR.half, DOOR.high, H, -T, 0, BARE); s.box(-DOOR.half, DOOR.half, 0, DOOR.high, -T, -T + 0.12, PLANK);
  // the back wall between and beside the two passages, and the passages: dark, tiled no further than one sees
  for (const [a, b] of [[-W, -D.x - D.half], [-D.x + D.half, D.x - D.half], [D.x + D.half, W]] as const) wall(a, b, L, L + T);
  for (const m of [-D.x, D.x]) {
    const a = m - D.half, b = m + D.half, end = L + D.deep; s.box(a, b, D.high, H, L, L + T, BARE); s.floor(a, b, 0, L, end, { ...FLOOR, tint: [0.4, 0.38, 0.35] }); s.box(a - T, a, 0, D.high, L + T, end, WHITE); s.box(b, b + T, 0, D.high, L + T, end, WHITE); s.box(a - T, b + T, 0, D.high, end, end + T, BLACK); s.box(a, b, D.high, D.high + 0.3, L + T, end, ROOF);
    for (const x of [a - 0.1, b]) shape.box([x, 0, L - 0.04], [x + 0.1, D.high, L], WOOD, { bevel: 0.01 }); shape.box([a - 0.1, D.high, L - 0.04], [b + 0.1, D.high + 0.12, L], WOOD, { bevel: 0.01 });
  }
  // the floor's brown bands: round the ring, and from the drain to its sides, where the water once ran
  const band = (x0: number, x1: number, z0: number, z1: number): void => shape.box([x0, -0.02, z0], [x1, 0.006, z1], BROWN, { skip: 'yxXzZ' }), r = 4.9, a = B.z[0] - 0.3, b = B.z[1] + 0.3, g = DRAIN.half;
  for (const x of [-r, r - 0.3]) band(x, x + 0.3, a, b); for (const z of [a, b - 0.3]) band(-r + 0.3, r - 0.3, z, z + 0.3); for (const x of [-1, 1]) band(x < 0 ? -r + 0.3 : g, x < 0 ? -g : r - 0.3, DRAIN.z - 0.15, DRAIN.z + 0.15);
  shape.box([-g, 0, DRAIN.z - g], [g, 0.008, DRAIN.z + g], BLACK, { skip: 'y' }); for (const e of [-g, g - 0.07]) { shape.box([e, 0, DRAIN.z - g], [e + 0.07, 0.022, DRAIN.z + g], IRON); shape.box([-g, 0, DRAIN.z + e], [g, 0.022, DRAIN.z + e + 0.07], IRON); } for (let x = -g + 0.13; x < g - 0.08; x += 0.11) shape.box([x, 0.006, DRAIN.z - g], [x + 0.045, 0.02, DRAIN.z + g], IRON);
  for (const side of [-1, 1]) {
    // a long basin, dry: tiled outside, a brown edge, and a bottom one can look down on. One solid thing for feet
    const x0 = side < 0 ? -B.out : B.in, x1 = side < 0 ? -B.in : B.out, [z0, z1] = B.z; s.box(x0, x1, 0, B.high, z0, z1, WHITE, { unseen: true }); const e = 0.16;
    for (const [p, q, m, n] of [[x0, x0 + e, z0, z1], [x1 - e, x1, z0, z1], [x0 + e, x1 - e, z0, z0 + e], [x0 + e, x1 - e, z1 - e, z1]] as const) { shape.box([p, 0, m], [q, B.high - 0.05, n], WHITE); shape.box([p, B.high - 0.05, m], [q, B.high, n], BROWN, { bevel: 0.012 }); } shape.box([x0 + e, 0.3, z0 + e], [x1 - e, 0.36, z1 - e], { ...WHITE, tint: [0.5, 0.47, 0.38] });
    for (let z = z0 + 2.2; z < z1 - 1; z += 2.2) shape.box([x0 + e, 0.3, z - 0.05], [x1 - e, B.high - 0.06, z + 0.05], WHITE);
    // the pipe over it on its posts, with a tap every metre
    const x = side * ((B.in + B.out) / 2), y = 1.14; shape.tube([[x, y, z0 + 0.1], [x, y, z1 - 0.1]], 0.026, IRON, 8, true); for (const z of [z0 + 0.1, (z0 + z1) / 2, z1 - 0.1]) shape.tube([[x, 0.36, z], [x, y, z]], 0.022, IRON, 8); for (let z = z0 + 0.7; z < z1 - 0.3; z += 1.1) { shape.tube([[x, y, z], [x - side * 0.1, y, z], [x - side * 0.13, y - 0.07, z]], 0.014, TIN, 6, true); shape.box([x - side * 0.06 - 0.03, y + 0.015, z - 0.008], [x - side * 0.06 + 0.03, y + 0.03, z + 0.008], TIN); }
    // on the wall behind: a rail with what was left hanging on it, and the numbers of the places
    const w = side * (W - 0.09); shape.tube([[w, 1.95, 2.6], [w, 1.95, 13.4]], 0.018, IRON, 6, true); for (const [z, long, tint] of [[4.1, 0.6, [0.2, 0.17, 0.12]], [6.9, 0.45, [0.1, 0.14, 0.15]], [9.4, 0.7, [0.19, 0.17, 0.14]], [12.2, 0.5, [0.14, 0.06, 0.045]]] as const) for (let k = 0; k < 6; k++) { /* (it hangs in folds) */ const a = z + side * 0.4 + k * 0.066, u = 0.012 * (k % 2 ? 1 : -1) - side * 0.012; shape.box([w - 0.014 + u, 1.965 - long * (1 - 0.05 * ((k * 7) % 3)), a], [w + 0.014 + u, 1.972, a + 0.07], { scan: 'plain', tint, grime: 0.8 }, { bevel: 0.01 }); }
  }
  for (const z of [2.6, 6.4, 10.2, 13.8]) s.box(-W, W, H - 0.36, H, z - 0.16, z + 0.16, ROOF); shape.tube([[-W, H - 0.55, 4.9], [W, H - 0.55, 4.9]], 0.06, IRON, 8); shape.tube([[5.2, H - 0.5, 0], [5.2, H - 0.5, L]], 0.045, IRON, 8);
  // the table where the coins are counted, a tin for them, and a book
  const { x: tx, z: tz, high: th } = TABLE; s.box(tx - 0.6, tx + 0.6, 0, th, tz - 0.32, tz + 0.32, WOOD, { unseen: true, clear: true }); shape.box([tx - 0.6, th - 0.04, tz - 0.32], [tx + 0.6, th, tz + 0.32], WOOD, { bevel: 0.01 }); for (const x of [-0.54, 0.54]) for (const z of [-0.26, 0.26]) shape.box([tx + x - 0.03, 0, tz + z - 0.03], [tx + x + 0.03, th - 0.04, tz + z + 0.03], WOOD);
  shape.box([tx - 0.45, th, tz - 0.12], [tx - 0.23, th + 0.1, tz + 0.06], TIN, { bevel: 0.01 }); shape.box([tx - 0.1, th, tz - 0.14], [tx + 0.12, th + 0.025, tz + 0.16], { scan: 'plain', tint: [0.55, 0.12, 0.1] }, { bevel: 0.005 }); for (let i = 0; i < 7; i++) shape.tube([[tx - 0.34 + (i % 3) * 0.05, th + 0.005, tz + 0.14 + Math.floor(i / 3) * 0.045], [tx - 0.34 + (i % 3) * 0.05, th + 0.012, tz + 0.14 + Math.floor(i / 3) * 0.045]], 0.017, { scan: 'plain', tint: [0.6, 0.44, 0.18], metal: 0.8 }, 10, true);
  // what a wash house leaves behind: tubs in a corner, stools
  for (const [x, z, y] of [[-6.9, 1.2, 0], [-6.9, 1.2, 0.3], [-6.1, 0.9, 0]] as const) shape.tube([[x, y, z], [x, y + 0.27, z]], 0.3, WOOD, 16, true); s.box(-7.2, -5.8, 0, 0.57, 0.6, 1.5, WOOD, { unseen: true, clear: true });
  const stands = (x: number, y: number, z: number, power = 34, reach = 10): void => { shape.at([x, y, z], x * 57, () => lantern(shape)); shape.lamp({ at: [x, y + 0.3, z], colour: FLAME, power, reach, kind: 'lamp', inside: true }); };
  for (const [x, z] of FIRST) stands(x, B.high, z); stands(tx + 0.4, th, tz - 0.05, 30, 8);
  return { look: { shapes: { all: shape } }, ground: { solids: s.solids }, solids: s.light, lamps: shape.lamps, lights: { clock: 23.5, open: 0, faces: 0.5 }, marks: SPOTS, box: { min: v(-W, -0.5, 0), max: v(W, 2.4, L + D.deep) } };
}

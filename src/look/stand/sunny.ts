// A street in the sun for judging hard light, dust and colour, framed like docs/look/noon/c-from-the-roof-walk.jpg: Gold Street,
// high on its cliff, seen from the walk on its roofs. Old pale houses on both sides, half of the street in their shade; on the
// right the houses stop and there is only air, with the other side of the city behind it; a red palace closes the street.
// A test ground: not the city, and not a plan of it.
import { ROOMS } from '../parts/panes';
import { coveredBridge, rail, shop, signBoard } from '../parts/parts';
import { airBox, cage, greens, homeBalcony, leanTo } from '../doors/hanging';
import { BLUE_RIM, ENAMEL, bowl, turned } from '../things/make';
import { birdCage, cliffRail, fishStrings, gasBottle, handcart, stack, stall } from '../things/market';
import type { Paint, Shape, V3 } from '../parts/shape';
import { farWall, patch, type Box, type Skin } from './gorge';
import { Green, type Near } from '../green/green';
import { bougainvillea, climber, leafPot, type Climb } from '../green/plants';
import { awning, awningFrame, type Awning } from '../green/awning';
import { bananas } from '../green/goods';
import { line } from '../green/washing';
import type { Steam } from '../parts/steam';
import { plaster, type Drip } from './plaster';
import { dice, type RGB, type Spot } from './street';

/** half the street between its walls, and where the houses on the right begin: before them there is a rail and the drop */
export const SUNNY_HALF = 4;
const HALF = SUNNY_HALF, OPEN = -3, END = -42, NEAR = 9, HIGH = 16, DROP = -50, BACK = 1.7;
/** On a balcony one floor up, just over the awnings. Measured from the target by the height of its people: those near the lens and those
 *  at the stalls both say that it hangs 3.1 m over the stones, and its horizon that it looks five degrees down. */
export const SUNNY_SPOT: Spot = { eye: [.5, 3.1, 11], yaw: -.5, pitch: -4.9, fov: 46 };
/** For whoever puts people here. The stalls, as a side of the street and a place along it, and how far from the middle their fronts stand: */
export const SUNNY_STALLS: readonly (readonly [-1 | 1, number])[] = [[-1, -3.6], [1, -.9], [-1, -8], [1, -5.6], [-1, -12.4], [1, -10], [-1, -17], [1, -14.4], [-1, -21.4], [1, -18.8], [-1, -26], [1, -23.4], [-1, -31], [1, -27.8], [1, -32]];
export const SUNNY_FREE = 2;
/** where the cook stands, and the pot she looks at; and the cart, which somebody pushes away from us */
export const SUNNY_COOK: { at: readonly [number, number]; pot: V3 } = { at: [2.3, 5.5], pot: [2.95, .9, 5.6] };
/** what rises from the cook's pot, and from a kitchen further in; the sun lights it (open.ts) */
export const SUNNY_STEAM: Steam[] = [{ at: [2.95, 1.1, 5.6], high: .75, wide: .24, thick: .3 }, { at: [HALF - .9, 1.2, -9], high: 1.6, wide: .35, thick: .25 }];
export const SUNNY_CART: { at: readonly [number, number]; turn: number } = { at: [-.25, -3.2], turn: -86 };
/** the hour of the clock at which the sun stands to the right and behind the lens, as in the picture: high, and nearly noon */
export const SUNNY_CLOCK = 10.2;

/** eighty years of paint: most of it pale and stained, some pink, some green */
const SKINS: Skin[] = [['concrete-stained', [1.2, 1.24, 1.55]], ['plaster-pink', [.9, 1.15, 1.5]], ['concrete-cast', [1.15, 1.25, 1.8]], ['plaster-teal', [.95, .78, .8]], ['plaster-mossy', [1.2, 1.22, 1.5]], ['concrete-stained', [1.35, 1.3, 1.35]]];
const PALE: Paint = { scan: 'concrete-stained', tint: [1.75, 1.8, 1.9], grime: .75 }, OLD: Paint = { scan: 'concrete-plain', tint: [1.6, 1.6, 1.65], grime: .7 };
// (lacquer that sixty summers have dried, and glaze gone grey)
const RED: Paint = { scan: 'plaster-pink', tint: [1.75, .75, .95], grime: .4 }, LACQUER: Paint = { scan: 'plaster-pink', tint: [1.8, .55, .65], grime: .3 }, GREEN: Paint = { scan: 'roof-tiles', tint: [1.15, 2, 1.7], grime: .5 }, RIDGE: Paint = { scan: 'concrete-stained', tint: [.5, .74, .56], grime: .9 };

/** the same walls far off, with less colour in them: the air takes it away */
const AWAY: Skin[] = [['concrete-stained', [.44, .5, .58]], ['concrete-cast', [.42, .5, .6]], ['concrete-stained', [.52, .55, .58]], ['plaster-mossy', [.44, .54, .56]], ['concrete-stained', [.36, .43, .52]], ['concrete-cast', [.5, .54, .6]]];

/** the city across the drop: cliffs of houses one behind the other, the first so near that its windows can be counted. x, z, how wide, and the height of their roofs */
const TOWERS: readonly (readonly [number, number, number, number])[] = [[46, -62, 9, 9], [66, -65, 32, 18], [55, -112, 11, 8], [66, -119, 11, 15], [78, -113, 14, 11], [108, -140, 34, 24], [120, -235, 150, 22], [170, -330, 240, 30]];
/** where the rows of high houses end. From here on there are only low shops, so that the palace stands wide and in the sun */
const ROWS = -33;
/** how deep the houses on the right are: the last of them ends here, and then there is only air */
const THICK = 3;
/** and how much of the row the house at the corner takes: the others begin behind it, or their roofs and frames come through its walls */
const BLOCK = 5;

/** A house behind the lens, never in the picture: its shade crosses the foreground in one slanting band two metres wide,
 *  with sun on both sides: whoever comes towards us on the left has it in his face. */
const BEHIND: Box = [[5.5, 0, 12.4], [6.5, 22, 14.4]];

/** What stands in the way of light: walls, the street's own slab, the palace and the city across the drop. */
export const SUNNY_BOXES: Box[] = [
  [[-HALF - 12, 0, ROWS], [-HALF, HIGH, NEAR + 3]], [[HALF, 0, ROWS], [HALF + THICK, HIGH - 1, OPEN]],
  [[-HALF - 12, 0, END], [-HALF, 4, ROWS]], [[HALF, 0, END], [HALF + THICK, 4, ROWS]],
  [[-HALF - 12, DROP, END - 30], [HALF, 0, NEAR + 8]], [[HALF, DROP, END], [HALF + THICK, 0, OPEN]],
  // (the palace well behind its own front: far off only this coarse list says what stands in the sun, and in cells of many metres: its walls stood in their own shade)
  [[-10, 0, END - 17], [10, 15, END - 13]],
  // the awnings, all in one on each side
  [[-HALF - .3, 2.6, -33], [-HALF + 2.7, 2.9, -1.6]], [[HALF - 2.7, 2.6, -34.4], [HALF + .3, 2.9, OPEN + 4]],
  BEHIND,
  ...TOWERS.map(([x, z, wide, top]): Box => [[x - wide / 2, DROP, z - (z > -70 ? 8 : 16)], [x + wide / 2, top, z]]),
];

/** One tiled roof with its corners bent up: `w` and `d` are half its width and depth at the eaves, `top` how much is left of them above
 *  (two numbers: across and along, for a roof with a ridge). Rows of round tiles run down it, and each corner ends in a horn. */
function tiled(s: Shape, w: number, d: number, high: number, top: number | readonly [number, number], out = 1): void {
  const n = 8, rows = 5, [tw, td] = typeof top === 'number' ? [top, top] : top;
  // t runs from the ridge to the eaves; the slope flattens as it goes out, and lifts towards the corners
  const at = (side: number, u: number, t: number): V3 => {
    const x = w * (tw + (1 - tw) * t), z = d * (td + (1 - td) * t), y = high * Math.pow(1 - t, 1.7) + Math.pow(Math.abs(u), 3.5) * t * t * Math.min(1.5, high * .7);
    return side === 0 ? [u * x, y, z] : side === 1 ? [x, y, -u * z] : side === 2 ? [-u * x, y, -z] : [-x, y, u * z];
  };
  for (let side = 0; side < 4; side++) for (let i = 0; i < n; i++) for (let j = 0; j < rows; j++) {
    const u0 = -1 + 2 * i / n, u1 = -1 + 2 * (i + 1) / n, t0 = j / rows, t1 = (j + 1) / rows, long = side % 2 ? d : w;
    s.quad(at(side, u0, t1), at(side, u1, t1), at(side, u1, t0), at(side, u0, t0), GREEN, { u0: u0 * long, v0: -t1 * high * 1.6, top: 9, base: 9 });
    if (j === rows - 1) { // the red boards under the eaves
      const a = at(side, u0, 1), b = at(side, u1, 1), c = at(side, u1, .55), e = at(side, u0, .55), low = (q: V3): V3 => [q[0], q[1] - .16, q[2]];
      s.quad(low(b), low(a), low(e), low(c), LACQUER, { top: 9, base: 9 }); s.quad(low(a), low(b), b, a, LACQUER, { top: 9, base: 9 });
    }
  }
  // (the back is never seen)
  for (const side of [0, 1, 3]) { const long = side % 2 ? d : w, m = Math.round(long * 2 / .42); for (let i = 0; i <= m; i++) { const u = -1 + 2 * i / m, k = .82 + ((i * 37) % 11) / 30; s.tube([0, .3, .6, .85, 1].map((q) => { const [x, y, z] = at(side, u, q); return [x, y + .035, z] as V3; }), .065, { ...GREEN, tint: GREEN.tint!.map((c) => c * k * 1.12) as unknown as RGB }, 4); } }
  for (let side = 0; side < 4; side++) { const [x, y, z] = at(side, 1, 1), far = Math.hypot(x, z), horn = (q: number, up: number): V3 => [x + x / far * q, y + up, z + z / far * q]; s.tube([...[0, .25, .5, .75, 1].map((q) => { const p = at(side, 1, q); return [p[0], p[1] + .08, p[2]] as V3; }), horn(.28 * out, .26 * out), horn(.38 * out, .62 * out)], .12 * out, RIDGE, 6, true); }
  s.box([-w * tw - .1, high - .1, -d * td - .1], [w * tw + .1, high + .22, d * td + .1], RIDGE, { bevel: .06 });
  // a ridge ends in two horns as well
  if (tw > td * 2) for (const e of [-1, 1]) s.tube([[e * w * tw * .8, high + .2, 0], [e * w * tw, high + .3, 0], [e * (w * tw + .22 * out), high + .62 * out, 0], [e * (w * tw + .1 * out), high + .95 * out, 0]], .13 * out, RIDGE, 6, true);
}

/** An old tin roof close to the lens: zinc sheets laid over each other, each with its own rust, running down from `z` 0. */
function tinRoof(s: Shape, wide: number, out: number, drop: number): void {
  const r = dice(77), n = Math.round(wide / .78), step = wide / n, grid = Array.from({ length: 4096 }, () => r()), cell = (x: number, y: number): number => grid[((x % 64 + 64) % 64) + ((y % 64 + 64) % 64) * 64];
  const soft = (x: number, y: number): number => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (cell(i, j) * (1 - u) + cell(i + 1, j) * u) * (1 - v) + (cell(i, j + 1) * (1 - u) + cell(i + 1, j + 1) * u) * v; };
  const slope = Math.hypot(out, drop), up: V3 = [0, out / slope, drop / slope], ZINC: RGB = [1.85, 1.85, 1.85], RUST: RGB = [1.45, .84, .52], DEEP: RGB = [.7, .36, .24];
  for (let i = 0; i < n; i++) {
    const x0 = -wide / 2 + i * step - .05, w = step + .1, lift = (i % 2) * .02, lean = (r() - .5) * .05, long = 1 + (r() - .5) * .09, age = r() * .3 - .1, cols = 22, rows = 60, ids: number[] = [];
    for (let b = 0; b <= rows; b++) for (let a = 0; a <= cols; a++) {
      const t = b / rows * long, x = x0 + w * a / cols + lean * t, bent = b === rows ? -.02 * soft(x * 9, i) : 0, X = x * 2.1, T = t * out;
      // rust starts at the edges, the laps and the nails, and runs down with the water
      const far = soft(X + 9, T * .8) * .5 + soft(X * 3.1, T * 1.7 + 5) * .3 + soft(X * 9, T * 3.5) * .2, edge = Math.max(0, 1 - Math.min(a, cols - a) / 4) * .16 + Math.max(0, t / long - .75) * .7, k = Math.min(1, Math.max(0, (far + edge + age - .5) * 5.5)), q = Math.min(1, Math.max(0, (far + edge + age - .72) * 6)), m = .8 + soft(X * 14, T * 2) * .4;
      const tint = [0, 1, 2].map((c) => ((ZINC[c] * (1 - k) + RUST[c] * k) * (1 - q) + DEEP[c] * q) * m) as unknown as RGB;
      ids.push(s.point([x, -drop * t + lift + bent, T], up, x, -t * slope, { scan: 'metal-sheet', tint, grime: .25 }, 9, 9));
    }
    for (let b = 0; b < rows; b++) for (let a = 0; a < cols; a++) { const p = b * (cols + 1) + a, q = p + cols + 1; s.tri(ids[q], ids[q + 1], ids[p + 1]); s.tri(ids[q], ids[p + 1], ids[p]); }
  }
  const under: Paint = { scan: 'metal-sheet', tint: [.8, .5, .35], grime: 1 }; s.quad([wide / 2, -drop - .02, out], [-wide / 2, -drop - .02, out], [-wide / 2, -.02, 0], [wide / 2, -.02, 0], under, { top: 9, base: 9 });
  for (const t of [.12, .55, .95]) s.box([-wide / 2 - .1, -drop * t - .1, out * t - .03], [wide / 2 + .1, -drop * t - .03, out * t + .03], { scan: 'wood-dark', tint: [1.6, 1.4, 1.2], grime: .8 });
  for (const x of [-wide / 2 + .1, wide / 2 - .1]) s.tube([[x, -3.3, out * .93], [x, -drop - .04, out * .93]], .05, { scan: 'wood-dark', tint: [1.6, 1.4, 1.2], grime: .8 }, 8);
}

/** Sixty summers: what is dark in the wet deep is grey here. Rust, tin, old timber and iron have lost their black; the walls stay as they are. */
const bleached = (scan: string, t: RGB): { scan?: string; tint?: RGB; grime?: number; wet?: number } | null => {
  const by = (r: number, g: number, b: number): RGB => [Math.min(2, t[0] * r), Math.min(2, t[1] * g), Math.min(2, t[2] * b)], dry = { wet: .2, grime: .5 };
  switch (scan) {
    case 'roof-tin': return { ...dry, scan: 'metal-sheet', tint: by(1.75, 1.5, 1.3) };
    case 'metal-flaking': return { ...dry, tint: by(1.5, 1.9, 2.4) };
    case 'concrete-dark': return { ...dry, scan: 'concrete-stained', tint: by(.75, .75, .8) };
    case 'wood-dark': return { ...dry, scan: 'wood-planks', tint: by(1.4, 1.5, 1.7) };
    case 'metal-green': return { ...dry, tint: by(1.5, 1.5, 1.8) };
    case 'plain': return Math.max(...t) < .06 ? { tint: by(1.8, 1.8, 1.9) } : null;
    default: return null;
  }
};
/** Air over the drop: far walls keep their colour above, and sink into blue below. */
const sunk = (_: string, t: RGB, [, y, z]: V3): { tint: RGB } | null => { const k = Math.min(1, Math.max(0, (13 - y) / 30)) * (z > -90 ? .8 : 1); return k ? { tint: [t[0] * (1 - .92 * k), t[1] * (1 - .68 * k), t[2] * (1 - .34 * k)] } : null; };

/** The house at the corner, where the row on the right ends: the largest wall in the sun, white once. */
function corner(s: Shape): void {
  const X = HALF - .2, W = THICK - .6, H = HIGH - 1, iron: Paint = { scan: 'metal-flaking', tint: [1.1, .8, .6], grime: 1 }, frame: Paint = { scan: 'metal-green', tint: [1.6, 1.8, 1.6], grime: .6 };
  // windows: from where, how high, how wide, how tall, and what hangs on them
  const windows = [[.35, 6.5, .95, 1.25, 'cage'], [.4, 9.4, 1.2, 1.3, 'tin'], [1.5, 1.5, .6, .9, '']] as const;
  const drips: Drip[] = [...windows.map(([x, y, w], i): Drip => ({ x0: x - .12, x1: x + w + .12, y: y - .1, long: 1 + (i * 37 % 10) / 9 })), { x0: .02, x1: .2, y: 9.5, long: 4, rust: .75 }, { x0: .5, x1: 1.4, y: 5.4, long: 1.2, rust: .5 }, { x0: 1.2, x1: W, y: 6.1, long: 1.5 }, { x0: 0, x1: W, y: H, long: 2.4 }, { x0: W - .25, x1: W - .1, y: 5.6, long: 2.4, rust: .9 }];
  const old = (x: number, y: number, w: number, h: number, hangs: '' | 'cage' | 'tin'): void => {
    s.pane({ at: [x, y, .012], wide: w, tall: h, room: ROOMS.living, lit: 0 }); const bar = (a: number, b: number, c: number, d: number): void => s.box([x + a, y + b, 0], [x + c, y + d, .06], frame, { skip: 'z' });
    bar(-.05, -.05, w + .05, 0); bar(-.05, h, w + .05, h + .05); bar(-.05, 0, 0, h); bar(w, 0, w + .05, h); for (let i = 1, n = Math.max(2, Math.round(w / .5)); i < n; i++) bar(w * i / n - .02, 0, w * i / n + .02, h); bar(0, h * .68, w, h * .68 + .04);
    s.box([x - .14, y - .16, 0], [x + w + .14, y - .05, .16], OLD, { bevel: .015, skip: 'z' });
    if (hangs === 'cage') s.at([x + w / 2, y, 0], 0, () => cage(s, { wide: w, tall: h, seed: Math.round(y * 10) })); if (hangs === 'tin') s.at([x + w / 2, y + h + .22, 0], 0, () => leanTo(s, { wide: w + .5, seed: Math.round(y * 10) }));
  };
  s.box([X, 0, OPEN - BLOCK], [X + W, H, OPEN + .03], PALE, { skip: 'yzZ' }); s.box([X, -14, OPEN - BLOCK], [X + W, 0, OPEN + .02], OLD, { skip: 'yz' });
  s.at([X, 0, OPEN + .03], 0, () => {
    const r = dice(97);
    plaster(s, { wide: W, high: H, seed: 53, drips });
    for (const [x, y, w, h] of [[.25, 4.4, .24, .5], [1.9, 4.9, .22, .3], [.7, 2.9, .3, .2], [2.1, 2.7, .2, .45], [1.2, 5.9, .35, .16]] as const) patch(s, x, y, .008, w, h, { scan: 'concrete-dark', tint: [1.5, 1.35, 1.2], grime: .7 }, r, true);
    for (const [x, y, w, h, hangs] of windows) old(x, y, w, h, hangs);
    s.at([.55, 5.5, 0], 0, () => airBox(s, { seed: 61 })); s.at([W - .3, 6.15, 0], 0, () => homeBalcony(s, { wide: 2.6, seed: 62 }));
    for (const [x, q] of [[.12, .05], [.25, .03], [W - .16, .04]] as const) { s.tube([[x, 0, .08], [x, H, .08]], q, iron, 8); for (let y = 1; y < H; y += 2.3) s.box([x - q - .04, y, 0], [x + q + .04, y + .06, .13], iron, { skip: 'z' }); }
    // the wires of the whole street end here: thick bundles that sweep in over our heads, and thin ones along the wall
    for (let i = 0; i < 6; i++) { const y = 5.35 + i * .09, black: Paint = { scan: 'plain', tint: [.022, .022, .025] }; s.tube(Array.from({ length: 15 }, (_, k): V3 => { const t = k / 14; return [.1 + i * .06 + t * (-.3 + i * .22), y + t * (.75 + i * .09) - Math.sin(t * Math.PI) * (.5 + i * .06), .1 + t * 11]; }), i % 3 ? .013 : .024, black, 6); s.tube(Array.from({ length: 9 }, (_, k): V3 => [W * k / 8, y + .02 - Math.sin(k / 8 * Math.PI) * (.1 + i * .05), .05 + i * .012]), .012, black, 4); }
  });
  // its other side looks into the street: a shop, and three floors of windows with all that hangs on them
  s.at([X - .01, 0, OPEN - BLOCK / 2], -90, () => {
    shop(s, { wide: BLOCK - .7, high: 2.7, room: ROOMS.tea, lit: .5, front: 'tile-white' });
    for (const [x, y, w, h, hangs] of [[-2, 4.7, 1.3, 1.3, 'cage'], [.7, 4.9, 1.2, 1.2, 'tin'], [-1.8, 7.7, 1, 1.4, ''], [.5, 7.6, 1.6, 1.3, 'cage'], [-2, 10.6, 1.5, 1.3, 'tin'], [.8, 10.7, 1.1, 1.4, ''], [-1.4, 13.2, 1.1, 1.2, '']] as const) old(x, y, w, h, hangs);
    s.at([-.4, 7.3, 0], 0, () => airBox(s, { seed: 63 })); s.at([1.9, 10.2, 0], 0, () => airBox(s, { seed: 64 })); s.at([-1.2, 7.2, 0], 0, () => greens(s, { wide: 1.6, seed: 65 }));
    for (const [x, q] of [[-2.3, .045], [.25, .035], [2.3, .06]] as const) s.tube([[x, 3, .08], [x, H, .08]], q, iron, 8);
    for (let i = 0; i < 5; i++) s.tube(Array.from({ length: 7 }, (_, k): V3 => [-2.5 + 5 * k / 6, 6.9 + i * .07 - Math.sin(k / 6 * Math.PI) * (.1 + i * .05), .06 + i * .012]), .012, { scan: 'plain', tint: [.022, .022, .025] }, 4);
  });
}

/** The red palace at the end of the street: three floors of lacquered columns and lattice, each under its own green roof. */
function palace(s: Shape): void {
  const floors: [half: number, y0: number, y1: number, deep: number][] = [[8.6, 0, 5.6, 5], [8, 6.6, 12.4, 4.2], [5.2, 13.8, 15.7, 3.2], [3, 17, 18.4, 2]], last = floors.length - 1;
  floors.forEach(([w, y0, y1, d], f) => {
    s.box([-w, y0, -d], [w, y1, d - .7], RED, { skip: 'y' });
    const n = Math.round(w * 2 / 1.9), m = Math.min(1, (y1 - y0) * .22);
    for (let i = 0; i <= n; i++) { const x = -w + w * 2 * i / n; s.tube([[x, y0, d], [x, y1, d]], .19, LACQUER, 9); }
    for (let i = 0; i < n; i++) {
      const x0 = -w + w * 2 * i / n + .28, x1 = -w + w * 2 * (i + 1) / n - .28, gate = f === 0 && Math.abs((x0 + x1) / 2) < 2.2, top = gate ? 3.4 : y1 - m;
      // (the gate stands half open on a lit hall)
      if (gate) { s.pane({ at: [x0 - .1, y0, d - .6], wide: x1 - x0 + .2, tall: top - y0, room: ROOMS.tea, lit: 5 }); s.box([x0 - .2, top, d - .62], [x1 + .2, y1, d - .4], RED, { skip: 'z' }); for (let k = 0; k < 5; k++) s.box([x0 + (x1 - x0) * k / 5 + .04, top + .3, d - .42], [x0 + (x1 - x0) * (k + 1) / 5 - .04, y1 - 1, d - .36], LACQUER, { skip: 'z' }); for (const q of [x0, x1]) s.box([q - .05, y0, d - .6], [q + .05, top, d + .5], LACQUER, { bevel: .02 }); continue; }
      s.pane({ at: [x0, y0 + m, d - .69], wide: x1 - x0, tall: top - y0 - m, room: ROOMS.living, lit: .25 });
      for (let k = 0; k <= 4; k++) { const x = x0 + (x1 - x0) * k / 4, y = y0 + m + (top - y0 - m) * k / 4; s.box([x - .03, y0 + m, d - .68], [x + .03, top, d - .6], LACQUER, { skip: 'z' }); s.box([x0, y - .03, d - .68], [x1, y + .03, d - .6], LACQUER, { skip: 'z' }); }
    }
    // a painted beam over the columns, and a walk with a rail before the upper floors
    s.box([-w - .2, y1 - m * .75, d - .25], [w + .2, y1, d + .22], { scan: 'plaster-teal', tint: [.4, .62, .6], grime: .6 }, { bevel: .03 });
    if (f) rail(s, [[-w, y0, d + .7], [w, y0, d + .7]], { every: 1.2, high: f > 1 ? .5 : .95, paint: LACQUER });
    s.at([0, y1, 0], 0, () => tiled(s, w + 1.7, d + 1.9, f === last ? 1.5 : 1.35, f === last ? [.42, .05] : .66, 1.2));
  });
  // a bay in the middle, out over the steps: an open porch with a roof of its own, and the great board over it
  s.box([-2.5, 5.7, 3.4], [2.5, 12.4, 5.1], RED, { skip: 'z' });
  for (const x of [-2.45, 2.45]) { s.tube([[x, 0, 7.2], [x, 5, 7.2]], .24, LACQUER, 10); s.tube([[x, 5, 5.2], [x, 12.4, 5.2]], .2, LACQUER, 10); }
  for (const x of [-2.08, 2.08]) for (const y of [6.5, 9.4]) { s.pane({ at: [x - .27, y, 5.115], wide: .54, tall: 2.3, room: ROOMS.living, lit: .25 }); for (let k = 0; k <= 5; k++) s.box([x - .29, y + k * .46 - .025, 5.11], [x + .29, y + k * .46 + .025, 5.17], LACQUER, { skip: 'z' }); s.box([x - .025, y, 5.11], [x + .025, y + 2.3, 5.17], LACQUER, { skip: 'z' }); }
  s.at([0, 4.7, 6.3], 0, () => tiled(s, 3.6, 2.1, 1.05, [.72, .3], .8));
  s.at([0, 6.1, 5.4], 0, () => { signBoard(s, 'day-restaurant', { wide: 3, tall: 6 }); const gold: Paint = { scan: 'plaster-pink', tint: [1.1, .75, .3], grime: .9 }; for (const x of [-1.6, 1.6]) s.box([x - .08, -.1, -.05], [x + .08, 6.1, .14], gold, { bevel: .02 }); for (const y of [-.1, 6]) s.box([-1.6, y, -.05], [1.6, y + .14, .14], gold, { bevel: .02 }); });
  s.at([0, 0, 0], 0, () => { for (let i = 0; i < 4; i++) s.box([-3.4, 0, 6.6 + i * .32], [3.4, .6 - i * .15, 6.92 + i * .32], OLD, { bevel: .02, skip: 'yz' }); });
}

/** `green`, `linen` and `sails` take what the sun shines through: all that grows, washing, and awnings; `wares` the painted heaps on the stalls. Each wears a material of its own. */
export function sunny(s: Shape, ground: Shape = s, green = new Green(), linen = new Green(), sails = new Green(), goods = true, wares = new Green()): void {
  const r = dice(41);
  // paving of two ages, a kerb and gutter along the houses
  // (each slab is real, so that the sun finds its edges; under and between them lies dirt)
  ground.quad([-HALF, -.035, NEAR + 6], [HALF + .6, -.035, NEAR + 6], [HALF + .6, -.035, END - 6], [-HALF, -.035, END - 6], { scan: 'concrete-dark', tint: [.5, .48, .44], grime: 1 });
  let lay = 0;
  for (let from = NEAR + 6; from > END - 5; lay++) {
      // every few metres another gang laid them, in another year, at another angle, over the edge of what lay there
    const long = 4 + r() * 5, turn = (lay % 2 ? 1 : -1) * (1.5 + r() * 9) + (lay % 3 === 1 ? 90 : 0), tone = .95 + r() * .12, big = [.72, .95, .78, 1.05][lay % 4], mid = from - long / 2, a = turn * Math.PI / 180, far = Math.max(long / 2, HALF) + 2.5;
    // (no rows: whatever stone there was, cut to the gap that was left)
    const cut = (x0: number, z0: number, x1: number, z1: number): void => {
      const w = x1 - x0, d = z1 - z0, most = big * (.8 + r() * .75);
      if (Math.max(w, d * 1.25) > most) { const k = .34 + r() * .32; if (w > d * 1.25) { const x = x0 + w * k; cut(x0, z0, x, z1); cut(x, z0, x1, z1); } else { const z = z0 + d * k; cut(x0, z0, x1, z); cut(x0, z, x1, z1); } return; }
      const k = tone * (.95 + r() * .1), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, X = cx * Math.cos(a) + cz * Math.sin(a), Z = cz * Math.cos(a) - cx * Math.sin(a);
      if (X < -HALF + .1 || X > HALF + .35 || Math.abs(Z) > long / 2 + .3) return;
      ground.at([cx, 0, cz], (r() - .5) * 2, () => ground.box([-w / 2 + .006, -.05, -d / 2 + .006], [w / 2 - .006, r() < .06 ? .018 + r() * .012 : r() * .011, d / 2 - .006], { scan: 'concrete-stained', tint: [k * 1.74, k * 1.78, k * 1.88], grime: .34 }, { bevel: mid > -8 ? .012 : 0, skip: mid > -8 ? 'y' : 'yxXz', shift: r() * 40 }));
    };
    ground.at([0, (lay % 3) * .004, mid], turn, () => cut(-far, -far, far, far));
    from -= long;
  }
  s.box([-HALF, 0, END], [-HALF + .42, .11, NEAR + 3], OLD, { bevel: .02, skip: 'yzZ' }); s.box([HALF - .42, 0, END], [HALF, .11, OPEN], OLD, { bevel: .02, skip: 'yzZ' });
  // the pavement goes on under the awnings, as far as the shops
  for (const side of [-1, 1] as const) { const a = side * (HALF - .4), b = side * (HALF + BACK), z1 = side < 0 ? NEAR + 3 : OPEN; s.quad([Math.min(a, b), .11, z1], [Math.max(a, b), .11, z1], [Math.max(a, b), .11, END - 3], [Math.min(a, b), .11, END - 3], { scan: 'concrete-stained', tint: [1.1, 1.1, 1.12], grime: 1 }); }
  // the slab the street lies on, where it can be seen from its side
  s.box([HALF, -1.3, OPEN], [HALF + .7, -.002, NEAR + 6], PALE, { skip: 'x' });

  // the houses: shops below, homes above
  const o = { skins: SKINS, day: true, most: 1.1 }, from = s.points;
  s.at([-HALF - BACK, 0, (ROWS - 1.4) / 2], 90, () => farWall(s, -1.4 - ROWS, HIGH, 11, true, -1, true, o));
  s.at([HALF + BACK, 0, (OPEN - BLOCK + ROWS) / 2], -90, () => farWall(s, OPEN - BLOCK - ROWS, HIGH - 1, 12, true, 1, true, o));
  for (const side of [-1, 1] as const) s.at([side * (HALF + BACK), 0, (ROWS + END) / 2], side * -90, () => { const w = (ROWS - END) / 2; s.box([-w, 0, -3], [w, 3.7, 0], PALE, { skip: 'y' }); s.box([-w - .1, 3.7, -3.1], [w + .1, 3.86, .3], OLD, { bevel: .03 }); for (const x of [-w / 2, w / 2]) s.at([x, 0, .8], 0, () => shop(s, { wide: w - .4, high: 2.7, room: ROOMS.tea, lit: 1, front: 'tile-white' })); });
  // (on its open end the row on the right goes on downwards, as everything here does)
  s.at([HALF + THICK / 2, -31, OPEN - 2.4], 0, () => farWall(s, THICK, 31, 13, true, 0, false, o));
  corner(s); s.repaint(from, bleached);
  // two air conditioners on a ledge, beside the tea house's sign
  s.box([-HALF - BACK, 4.4, -4], [-HALF - .1, 4.5, -1.7], OLD, { bevel: .02 }); for (const [z, seed] of [[-2.25, 66], [-3.3, 67]] as const) s.at([-HALF - .6, 4.5, z], 90, () => airBox(s, { seed }));
  // the nearest house on the left, close to the lens: peeling pink over green, and nothing else on it to look at
  s.box([-HALF - 9, 0, -1.4], [-HALF + .5, 3.25, NEAR + 3], { scan: 'concrete-stained', tint: [1.2, 1.25, 1.2], grime: .9 }, { skip: 'yxZ' });
  s.box([-HALF - 9, 3.25, -1.4], [-HALF + .5, 11, NEAR + 3], { scan: 'plaster-pink', tint: [1.9, 1.75, 1.8], grime: .35 }, { skip: 'yxXZ' });
  s.at([-HALF + .5, 3.25, NEAR + 3], 90, () => plaster(s, { wide: NEAR + 4.4, high: 7.75, foot: 3.25, seed: 71, step: .07, old: .15, paint: [[2, 1.17, 1.38], [2, 1.35, 1.5]], drips: [{ x0: 6.2, x1: 10.2, y: 4.95, long: .7 }, { x0: 7.7, x1: 8.1, y: 4.9, long: .8, rust: .8 }, { x0: 10, x1: 10.3, y: 4.6, long: .9, rust: .7 }, { x0: 2, x1: 13, y: 10.9, long: 1.4 }] }));
  s.at([-HALF + .5, 0, 0], 90, () => { const t: Paint = { scan: 'plaster-teal', tint: [1.15, 1.02, .86], grime: .5 }; for (const [x, y, w, h] of [[-3.9, 5, 1.1, .95], [-1.9, 4.5, .8, .6], [-5.3, 6.2, 1.3, .9], [-5.4, 4.2, .85, .62], [-3.2, 4.6, .6, .3], [-6.6, 4.9, .7, .5], [-.8, 4.4, .55, .7], [.7, 5, .4, .3], [-4.2, 3.5, .3, .16], [-2.2, 3.6, .22, .2], [-1.7, 5.3, .35, .22], [-6.4, 3.6, .4, .2], [.4, 3.7, .2, .25], [-4.4, 5.5, .5, .25], [-2.9, 3.95, .12, .1], [-.1, 3.5, .14, .1], [-3.7, 4.9, .14, .18]] as const) patch(s, x, y, .008, w, h, t, r, true); for (const [x, y] of [[-2.7, 4.3], [-4.9, 4.9], [-.2, 5.6]] as const) patch(s, x, y, .013, .45, .3, OLD, r, true);
    // and what comes off after them: flakes from a thumb's width to a hand's, thickest near the large ones and under the sill
    const e = dice(929); for (let i = 0; i < 150; i++) { const [X, Y] = ([[-5.4, 4.2], [-3.2, 4.6], [-6.6, 4.9], [-.8, 4.4], [-4.4, 5.5], [-1.7, 5.3]] as const)[Math.floor(e() * 6)]!, x = X + (e() + e() - 1) * 1.9, y = Math.max(3.34, Y + (e() + e() - 1) * 1.3 - e() * .3), w = .012 + e() ** 3 * .11; patch(s, x, y, .0085 + i * .00001, w, w * (.7 + e() * .9), e() < .62 ? t : OLD, e); } });
  for (const z of [.4, 2.6, 4.8]) s.at([-HALF + .5, 0, z], 90, () => { s.pane({ at: [-.95, 1.9, .012], wide: 1.9, tall: 1.05, room: ROOMS.tea, lit: 1.3 }); for (let i = 0; i <= 4; i++) s.box([-.97 + i * .475, 1.85, 0], [-.92 + i * .475, 3, .06], { scan: 'wood-dark', tint: [1.7, 2, 1.7], grime: .5 }, { skip: 'z' }); for (const y of [1.85, 2.95]) s.box([-1, y, 0], [1, y + .07, .08], { scan: 'wood-dark', tint: [1.7, 2, 1.7], grime: .5 }, { skip: 'z' }); });
  s.at([-HALF + .5, 5.1, 3.8], 90, () => greens(s, { wide: 3.4, seed: 81 })); s.box([-HALF, 4.95, 1.8], [-HALF + 1.05, 5.1, 5.8], PALE, { bevel: .02 });

  s.box(BEHIND[0], BEHIND[1], PALE, { skip: 'y' });
  // the rail along the drop
  s.at([HALF + .3, 0, (OPEN + NEAR + 6) / 2], -90, () => cliffRail(s, { seed: 7, long: NEAR + 6 - OPEN }));

  // awnings, red and rose on one side, teal first on the other; the one under the lens has a dark tarpaulin sewn on
  const hang = (at: V3, turn: number, o: Omit<Awning, 'near'>): void => { const q: Awning = { ...o, near: o.side === 'dark' ? 2 : at[2] > -15 ? 1 : 0 }; sails.at(at, turn, () => awning(sails, q)); s.at(at, turn, () => awningFrame(s, { ...q, high: at[1] })); };
  SUNNY_STALLS.filter(([side]) => side > 0).forEach(([, z], i) => hang([HALF + .3, 3.2, z], -90, { seed: 60 + i, wide: 3.9, out: 2.7 + (i % 2) * .2, cloth: (['teal', 'rose', 'teal', 'red', 'rose', 'teal'] as const)[i % 6]! }));
  for (const [i, z] of [-3.6, -8, -12.4, -17, -21.4, -26, -31].entries()) hang([-HALF - .2, 3.3, z], 90, { seed: 70 + i, wide: 3.9, out: 2.5 + (i % 3) * .2, cloth: (['rose', 'red', 'rose', 'teal', 'red', 'rose', 'teal'] as const)[i]! });
  hang([-HALF + .5, 2.75, 8.4], 90, { seed: 81, wide: 4, out: 2.3, cloth: 'red', side: 'dark' });
  // the first stall on the right has no house behind it: a wall of old planks, with shelves and what is on them
  s.at([HALF - .1, 0, OPEN + 2], -90, () => {
    const r = dice(515), wood = (k: number): Paint => ({ scan: 'wood-planks', tint: [1.5 * k, 1.35 * k, 1.15 * k], grime: .9 }); for (let i = 0; i < 13; i++) s.box([-1.9 + i * .3, 0, -.04], [-1.61 + i * .3, 2.5 + r() * .12, r() * .015], wood(.75 + r() * .45), { bevel: .006, skip: 'z' });
    // faded tins with a paper band, jars with a lid, a folded cloth, and gaps where something was sold
    const old: RGB[] = [[.3, .11, .08], [.42, .35, .2], [.15, .21, .2], [.44, .41, .34], [.17, .22, .13], [.26, .2, .14]], paper: Paint = { scan: 'plain', tint: [.5, .45, .34], grime: .8 };
    for (const y of [1.05, 1.5, 1.95]) { s.box([-1.8, y, 0], [1.9, y + .03, .32], wood(1.2)); for (let x = -1.7; x < 1.7;) {
      const k = r(), c = old[Math.floor(r() * 6)], dull: Paint = { scan: 'plain', tint: c, wet: .15, grime: .9 }, b = y + .03, z = .14 + r() * .06; let w = .09 + r() * .06;
      if (k < .24) w = .12 + r() * .2; // (nothing here)
      else if (k < .58) { const h = .12 + r() * .1, m = x + w / 2; s.tube([[m, b, z], [m, b + h, z]], w / 2, dull, 10, true); s.tube([[m, b + h * .25, z], [m, b + h * .75, z]], w / 2 + .002, paper, 10); if (r() < .35) s.tube([[m + .01, b + h, z], [m + .01, b + h * 1.8, z]], w / 2, { ...dull, tint: old[Math.floor(r() * 6)] }, 10, true); }
      else if (k < .86) { const h = .16 + r() * .1, m = x + w / 2; s.tube([[m, b, z], [m, b + h, z]], w / 2, { scan: 'plain', tint: [c[0] * .5, c[1] * .5, c[2] * .45], wet: .85 }, 10, true); s.tube([[m, b + h, z], [m, b + h + .025, z]], w / 2 - .008, { scan: 'plain', tint: [.3, .27, .22], metal: .6 }, 10, true); }
      else { w = .24; const h = .06 + r() * .1; s.box([x, b, .06], [x + w, b + h, .27], { scan: 'plain', tint: [.4, .37, .31], grime: 1 }, { bevel: .02 }); }
      x += w + .012 + r() * .03; } }
  });

  // (pots wear the walls' material)
  const pot = (at: V3, turn: number, grow: typeof leafPot, seed: number, size: number): void => s.at(at, turn, () => green.at(at, turn, () => grow(green, s, { seed, size, near: 2 })));
  const climbs = (at: V3, turn: number, o: Omit<Climb, 'near'>, near: Near = 0): void => green.at(at, turn, () => climber(green, { ...o, near }));
  // (the seeds of the two leaf pots grow a rubber plant: few leaves, dark and glossy)
  // a lean-to of tin in the lower right corner, and pots on the wall of our own balcony, close to the lens
  s.at([HALF + 1.2, 2.8, 6.4], -90, () => tinRoof(s, 4.6, 1.6, .5));
  pot([-.24, 2.2, 9.85], 20, leafPot, 2, .42);
  pot([1.72, 1.92, 9.1], 200, bougainvillea, 3, .42); pot([1.3, 1.95, 9.5], 70, leafPot, 4, .28);
  // green over the ledges
  // over the ledge by the tea house, flowers and all; the bush over the pharmacy, round the corner of the house, and what has run down its edge
  climbs([-HALF + 1.05, 5.05, 3.7], 90, { seed: 1, wide: 3.4, drop: .8, crown: .5, flowers: .3 }, 1);
  climbs([HALF + .75, 5.75, OPEN + .05], 0, { seed: 11, wide: 2.7, drop: 1, out: 1, crown: .7, flowers: .06 }); climbs([HALF - .2, 5.9, OPEN - 1.3], -90, { seed: 14, wide: 2.4, drop: 1.6, out: .8, crown: .6 });
  climbs([HALF + 2.15, 4.9, OPEN + .05], 0, { seed: 7, wide: .7, drop: 3.6, out: .35, crown: .2, loose: .8 }); climbs([HALF + 2.3, 7.1, OPEN + .75], 0, { seed: 8, wide: 2.6, drop: 1.1, out: .5, crown: .6, flowers: .12 });
  for (const [side, y, z, wide, drop, flowers, seed] of [[-1, 6.1, -7.5, 2.4, 1.9, 0, 2], [-1, 7.6, -11, 3, 2.4, .15, 3], [-1, 5.4, -13.5, 2.2, 1.4, 0, 4], [-1, 9.4, -16, 3, 2.6, .3, 5], [-1, 6.8, -20, 3, 2.2, 0, 6], [-1, 11, -23, 3.4, 3, 0, 9], [1, 5.6, -8.6, 2.4, 1.8, 0, 10], [1, 7.6, -11.5, 3, 2.6, 0, 12], [1, 6, -15.5, 2.6, 2, .1, 13], [1, 9.6, -18, 3, 2.8, .25, 15], [1, 7.4, -23, 3, 2.4, 0, 16]] as const) climbs([side * (HALF - (z % 1 ? .7 : .3)), y, z], side * -90, { seed, wide, drop, flowers, out: .75, crown: .5 });

  // painted signs, one word each, as in the picture
  for (const [id, side, z, y, wide, tall, off] of [['day-teahouse', -1, 4, 3.45, .68, 1.4, -2.6], ['day-roast', -1, 1.8, 2, .62, 1.44, -2.8], ['day-pharmacy', 1, OPEN + .5, 3.2, .9, 2.3, HALF + .95]] as const) {
    s.at([off, y, z], 0, () => { signBoard(s, id, { wide, tall, both: true });
      // rust has come in from the edge of the tin
      const e = dice(tall * 100), iron: Paint = { scan: 'metal-flaking', tint: [1.25, .7, .42], grime: .6 }; for (let i = 0; i < 26; i++) { const t = e() * 2 * (wide + tall), size = .02 + e() * e() * .09, [x, v] = t < wide ? [t - wide / 2, 0] : t < 2 * wide ? [t - wide * 1.5, tall] : t < 2 * wide + tall ? [-wide / 2, t - 2 * wide] : [wide / 2, t - 2 * wide - tall]; patch(s, x * .985, v * .99 + .01, .0965 + i * .0001, size, size * (1 + e() * 1.6), iron, e); } }); s.tube([[side < 0 ? -HALF : HALF - .2, y + tall + .12, z], [off + wide * .6, y + tall + .12, z]], .03, { scan: 'metal-flaking', tint: [.8, .6, .5], grime: .8 }, 6);
  }
  // washing on canes out of the windows: over the stalls at the sides, for the middle belongs to the palace
  for (const [side, z, y, reach, seed] of [[-1, -4.2, 6.35, 2.3, 24], [-1, -5, 6.1, 1.6, 22], [-1, -9.8, 6.6, 1.5, 25], [-1, -13.5, 9.6, 1.5, 28], [-1, -19, 7.4, 1.4, 27], [1, -6.4, 7.6, 1.4, 31], [1, -13.6, 8.3, 1.7, 29], [1, -21, 10.6, 1.8, 26]] as const) { const a: V3 = [side * (HALF + .2), y, z], b: V3 = [side * (HALF - reach - .3), y + .08, z]; s.tube([a, b], .018, { scan: 'wood-planks', tint: [1.9, 1.6, .9] }, 5, true); line(linen, s, side < 0 ? a : b, side < 0 ? b : a, { seed, near: z > -12 ? 1 : 0, only: ['blouse', 'dress', 'shirt', 'check', 'vest'], size: 1.15, smooth: .8 }); }
  // wires from house to house: their shadows lie on the stones
  for (let i = 0; i < 13; i++) { const z = 3 - i * 2.6 - r() * 1.5, deep = Math.max(0, -z - 6) * .11, y0 = 7.2 + deep + r() * 4, y1 = 7.2 + deep + r() * 4, sag = .35 + r() * .5; s.tube(Array.from({ length: 9 }, (_, k): V3 => [-HALF - .8 + (HALF * 2 + 1.6) * k / 8, y0 + (y1 - y0) * k / 8 - Math.sin(k / 8 * Math.PI) * sag, z - k * .32]), .013 + r() * .012, { scan: 'plain', tint: [.03, .03, .03] }, 4); }

  if (goods) {
    // what is sold, and what stands about because somebody will need it in a minute
    const at = (where: V3, turn: number, draw: () => void): void => wares.at(where, turn, () => s.at(where, turn, draw));
    at([HALF - 1.5, 0, OPEN + 2.1], -90, () => stall(s, { seed: 11, wide: 3, goods: ['tomatoes', 'melons', 'greens'], bar: 2.2, near: 2 }, wares)); at([HALF - 2.1, 2.1, OPEN + 2.9], -90, () => bananas(wares, { seed: 4, near: 2 }));
    for (const [i, z] of [-5.6, -10, -14.4, -18.8, -23.4, -27.8, -32].entries()) at([HALF - 1.5, 0, z], -90, () => stall(s, { seed: 20 + i, wide: 2.8, far: i > 1 }, wares));
    for (const [i, z] of [-3.6, -8, -12.4, -17, -21.4, -26, -31].entries()) at([-HALF + 1.5, 0, z], 90, () => stall(s, { seed: 30 + i, wide: 2.8, far: i > 2 }, wares));
    s.at([-HALF + 1.5, 2.5, -3.6], 90, () => fishStrings(s, { seed: 2, wide: 2.6 }));
    for (const [x, z, turn, of, seed, count] of [[1.75, .7, -90, 'mixed', 1, 2], [-HALF + 1.7, -1.2, 90, 'baskets', 2], [-HALF + 1.7, -5.8, 90, 'cartons', 3], [HALF - 1.6, -3.3, -90, 'crates', 4], [-HALF + 1.6, -10.2, 90, 'mixed', 5], [2, 4.9, -90, 'crates', 6, 2], [-HALF + 1.6, -14.7, 90, 'baskets', 7], [HALF - 1.6, -7.8, -90, 'cartons', 8], [HALF - .95, 2.6, -90, 'mixed', 9], [HALF - 1.6, -12.2, -90, 'baskets', 10], [-HALF + 1.6, -19.2, 90, 'crates', 11], [-2.3, 5.2, 90, 'baskets', 12]] as [number, number, number, 'mixed' | 'baskets' | 'cartons' | 'crates', number, number?][]) s.at([x, 0, z], turn, () => stack(s, of, { seed, count }));
    // the cook's counter at the rail, with her pots and bowls
    s.box([HALF - 1.25, .86, 4.6], [HALF - .5, .9, 6.9], { scan: 'metal-sheet', tint: [1.5, 1.5, 1.5], grime: .5 }, { bevel: .01 }); s.box([HALF - 1.2, 0, 4.66], [HALF - .55, .86, 6.84], { scan: 'wood-planks', tint: [1.1, 1, .9], grime: 1 }, { skip: 'yY' });
    for (const [x, z, q, high] of [[2.98, 5.6, .2, .18], [3.12, 6.18, .16, .15]] as const) { const steel: Paint = { scan: 'plain', tint: [.36, .37, .38], wet: .7, metal: .8 }; s.tube([[x, .9, z], [x, .9 + high, z]], q, steel, 20); s.tube([[x, .9 + high - .035, z], [x, .9 + high - .03, z]], q * .97, { scan: 'plain', tint: [.3, .22, .12], wet: .8 }, 20, true); turned(s, [x, .9 + high - .012, z], [[q, 0], [q * 1.05, .006], [q * 1.05, .014], [q * .95, .016]], steel, 20); for (const e of [-1, 1]) s.tube([[x - .04, .9 + high - .05, z + e * q], [x - .035, .9 + high - .05, z + e * (q + .045)], [x + .035, .9 + high - .05, z + e * (q + .045)], [x + .04, .9 + high - .05, z + e * q]], .008, steel, 6); }
    // enamel bowls with a blue rim, in ones and in piles; one has soup in it, with something green on top
    for (const [x, z, q, up, soup] of [[2.93, 6.5, .088, 3], [3.16, 6.5, .1, 1, 1], [2.95, 6.74, .088, 1], [3.02, 4.9, .095, 4], [2.86, 5.12, .075, 1]] as [number, number, number, number, number?][]) for (let k = 0; k < up; k++) {
      const y = .9 + k * .022, last = k === up - 1; bowl(s, [x, y, z], q, .066, ENAMEL, ENAMEL, 18); turned(s, [x, y + .061, z], [[q * 1.005, 0], [q * 1.025, .005], [q * .95, .007]], BLUE_RIM, 18);
      if (last) s.tube([[x, y + .028, z], [x, y + (soup ? .044 : .029), z]], q * (soup ? .84 : .62), { scan: 'plain', tint: soup ? [.42, .2, .05] : [.2, .21, .23], wet: soup ? .95 : .3 }, 16, true);
      if (soup) for (const [a, b] of [[.02, .01], [-.03, .02], [0, -.035], [.035, -.02]] as const) s.box([x + a - .009, y + .044, z + b - .006], [x + a + .009, y + .049, z + b + .006], { scan: 'plain', tint: [.12, .3, .05], wet: .5 }); }
    s.at([2.3, 0, 1.75], 10, () => gasBottle(s, { seed: 1, colour: 'orange' })); s.at([2.72, 0, 1.65], 80, () => gasBottle(s, { seed: 2, colour: 'blue' }));
    s.at([SUNNY_CART.at[0], 0, SUNNY_CART.at[1]], SUNNY_CART.turn, () => handcart(s, { seed: 3, load: 'baskets' })); s.at([-2.75, 3.05, 4.2], 30, () => birdCage(s, { seed: 5, bird: 'green' })); s.at([HALF - 1.6, 3, OPEN - .6], 0, () => birdCage(s, { seed: 6, bird: 'yellow' }));
  }

  s.at([0, 0, END - 7], 0, () => palace(s));
  // the other side of the drop, wall behind wall, and a bridge over to it
  const gulf = s.points; TOWERS.forEach(([x, z, wide, top], i) => { const away = { skins: AWAY, day: true, dots: i < 6 }; s.at([x, DROP, z], 0, () => farWall(s, wide, top - DROP, 731 + i, false, -1, false, away)); s.at([x - wide / 2, DROP, z - (z > -70 ? 4 : 8)], -90, () => farWall(s, z > -70 ? 8 : 16, top - DROP, 741 + i, false, 1, false, away)); });
  s.repaint(gulf, sunk);
  const over = s.points; s.at([38, 9, -98], 0, () => coveredBridge(s, { long: 60, wide: 3, roof: 'tin', seed: 5, lit: 0 })); s.at([40, -9, -130], 0, () => coveredBridge(s, { long: 34, wide: 3, roof: 'tin', seed: 6, lit: 0 }));
  s.repaint(over, (_, c) => ({ tint: [c[0] * .4, c[1] * .55, c[2] * .75] }));
}

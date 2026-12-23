// The lampless lane's shapes, for the worker (src/zone/city/shapes.ts), all in the lane's own metres: x along it to the south, y over its floor, z out from the homes.
// Forty empty brackets, painted lamps crossed through, doors boarded up, water down the middle. Nothing burns here: what one sees by comes in from the stairwell,
// through the gap in the tin, and between the boards of the wall at the far end, behind which people live.
// What the side story changes (the cage, the green door's leaf, the fill of the far wall) is not here but in src/one/stories/lampless-lane.
import type { Solid } from '../../core/place';
import { hash2 } from '../../core/rng';
import { doorway } from '../../look/doors/doors';
import { Shape, type Paint } from '../../look/parts/shape';
import { can, p, plain, turned } from '../../look/things/make';
import type { Yawed } from '../../look/street/look';
import type { Shapes } from '../../zone/city/shapes';
import { OUT } from '../sparrow-town/where';
import { BRACKETS, CEILING, END, GAP, GREEN, HOMES, PAINTED, PLANKS, spot, TIN } from './where';

const TURN = OUT * Math.PI / 180, NORTH = -.9, IRON: Paint = p('metal-flaking', [.34, .33, .34], { grime: .8, wet: .3 }), BOARD: Paint = p('wood-planks', [.4, .34, .28], { grime: .7, wet: .3 }), SOOT: Paint = p('concrete-dark', [.5, .48, .46], { grime: .9, wet: .3 });
const WALLS: readonly Paint[] = [p('concrete-stained', [.62, .6, .55], { grime: .8, wet: .35 }), p('plaster-mossy', [.56, .58, .5], { grime: .8, wet: .3 }), p('tile-white', [.5, .52, .48], { grime: .9, wet: .4 }), p('concrete-cast', [.55, .52, .5], { grime: .8, wet: .3 })];
const TINS: readonly Paint[] = [p('roof-tin', [.42, .4, .4], { grime: .8, wet: .4 }), p('metal-sheet', [.36, .4, .42], { grime: .8, wet: .4 }), p('roof-tin', [.5, .36, .28], { grime: .8, wet: .4 }), p('metal-flaking', [.36, .42, .38], { grime: .7, wet: .4 })];
const LIME: Paint = plain([.62, .6, .52], { grime: .35 }), CROSS: Paint = plain([.5, .05, .03], { grime: .3 }), WATER: Paint = plain([.012, .016, .013], { wet: 1 });
/** the doors of the homes, where each has its middle, and the kit's number for it; the green one has a room behind it */
const DOORS = [[4.4, 311], [9.6, 327], [19, 342], [24.2, 358], [29.4, 366], [33.6, 371]] as const, HALF = .6, HIGH = 2.5;
/** the hole that can be in the far wall: as big as a cart */ export const HOLE = { q0: -1.1, q1: 1.2, high: 2.3 } as const;

/** a lamp in whitewash with a red cross over it, on a wall that looks to +z; `r`: half as high as it is */
export function painted(s: Shape, r: number): void {
  const line = (a: readonly [number, number], b: readonly [number, number], paint: Paint, w: number, z: number): void => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), nx = -dy / l * w / 2, ny = dx / l * w / 2; s.quad([a[0] - nx, a[1] - ny, z], [b[0] - nx, b[1] - ny, z], [b[0] + nx, b[1] + ny, z], [a[0] + nx, a[1] + ny, z], paint, { normal: [0, 0, 1] }); };
  const l = (x: number, y: number, X: number, Y: number): void => line([x * r, y * r], [X * r, Y * r], LIME, r * .11, .006), at = (a: number, w: number, y: number): readonly [number, number] => [Math.cos(a) * w, y + Math.sin(a) * w];
  // the foot, the glass, the cap, and the ring one carries it by
  l(-.42, -.86, .42, -.86); l(-.42, -.66, .42, -.66); l(-.42, -.86, -.42, -.66); l(.42, -.86, .42, -.66); l(-.32, -.66, -.46, -.1); l(-.46, -.1, -.3, .34); l(.32, -.66, .46, -.1); l(.46, -.1, .3, .34); l(-.4, .34, .4, .34); l(-.4, .34, -.16, .56); l(.4, .34, .16, .56); l(-.16, .56, .16, .56);
  for (let i = 0; i < 8; i++) { const a = at(i / 8 * Math.PI, .24, .6), b = at((i + 1) / 8 * Math.PI, .24, .6); l(a[0], a[1], b[0], b[1]); } l(0, -.5, -.1, -.24); l(-.1, -.24, 0, .06); l(0, .06, .1, -.24); l(.1, -.24, 0, -.5);
  // (two strokes of a broad brush, and where the paint ran)
  line([-r * .95, -r * .98], [r * .92, r * .96], CROSS, r * .17, .011); line([-r * .9, r * .94], [r * .97, -r * .9], CROSS, r * .16, .012); for (const [x, y, long] of [[-.62, -.72, .34], [.55, .5, .22], [.7, -.68, .42], [.05, -.04, .3]] as const) line([x * r, y * r], [x * r + .004, (y - long) * r], CROSS, r * .035, .0115);
}
/** an iron arm on which a lamp hung for thirty years, 2.7 m up; it reaches out to +z */
function bracket(s: Shape, n: number): void { const y = 2.7, bent = n % 7 === 3 ? -.09 : 0; s.box([-.035, y - .22, 0], [.035, y + .16, .018], IRON); s.tube([[0, y + .1, .01], [bent, y + .13, .2], [bent * 2, y + .06, .36], [bent * 2, y - .02, .38]], .012, IRON, 5); s.tube([[0, y - .16, .01], [bent, y - .02, .16], [bent, y + .11, .22]], .008, IRON, 4); }

function homes(s: Shape): void {
  const holes = [...DOORS.map(([x]) => x), GREEN].sort((a, b) => a - b); let from = NORTH;
  for (const [i, x] of [...holes, END + 1].entries()) {
    const to = Math.min(END, x - HALF), paint = WALLS[(i * 3 + 1) % 4]!; s.box([from, 0, HOMES - .3], [to, 5.4, HOMES], paint, { skip: 'yxX' }); s.box([from, 0, HOMES], [to, .95 + i % 3 * .12, HOMES + .012], SOOT, { skip: 'yz' });
    if (x < END) s.box([x - HALF, HIGH, HOMES - .3], [x + HALF, 5.4, HOMES], paint, { skip: 'xX' }); from = x + HALF;
    // (what stands out between two houses, and hides the seam) a pillar with pipes down it
    if (x < END) { const at = x + 2.5; s.box([at - .24, 0, HOMES], [at + .24, 5.6, HOMES + .14], SOOT, { bevel: .015, skip: 'yz' }); s.tube([[at + .34, 0, HOMES + .07], [at + .34, 11, HOMES + .07]], .05, IRON, 7); if (i % 2) s.tube([[at + .46, 0, HOMES + .06], [at + .46, 3.1, HOMES + .06], [at + 1.2, 3.3, HOMES + .06], [at + 1.2, 11, HOMES + .06]], .035, IRON, 6); }
  }
  // the storey above: a dark wall, a string course, and windows with nobody behind them
  s.box([NORTH, 5.4, HOMES - .3], [END, CEILING, HOMES - .06], SOOT, { skip: 'xXyY' }); s.box([NORTH, 5.3, HOMES - .1], [END, 5.5, HOMES + .1], IRON, { bevel: .01 });
  for (let x = 2.6, n = 0; x < END - 2; x += 3.7, n++) { s.box([x - .5, 6.4, HOMES - .1], [x + .5, 7.7, HOMES - .02], IRON); for (let k = 0; k < 3; k++) if ((n + k) % 4) s.box([x - .58, 6.42 + k * .42, HOMES - .02], [x + .56, 6.76 + k * .42, HOMES + .01], { ...BOARD, tint: [.3 + n % 3 * .05, .26, .22] }); }
  s.dead = true; for (const [x, seed] of DOORS) s.at([x, 0, HOMES], 0, () => { doorway(s, { seed, open: false }); }); s.dead = false;
  // the green door: its frame, and the room she left (its paper is hers; no two strips meet)
  for (const q of [-1, 1]) s.box([GREEN + q * HALF - .06, 0, HOMES - .3], [GREEN + q * HALF + .06, HIGH, HOMES + .03], p('wood-dark', [.4, .5, .4], { grime: .6 }), { bevel: .008 }); s.box([GREEN - HALF - .06, HIGH - .02, HOMES - .3], [GREEN + HALF + .06, HIGH + .12, HOMES + .03], p('wood-dark', [.4, .5, .4], { grime: .6 }), { bevel: .008 });
  const back = HOMES - 2.6, x0 = GREEN - 1.5, x1 = GREEN + 1.5, PAPER = [plain([.42, .3, .2], { grime: .4 }), plain([.46, .34, .23], { grime: .3 })], LEAF = plain([.2, .28, .18], { grime: .3 });
  s.box([x0, -.02, back], [x1, .01, HOMES - .2], p('wood-planks', [.6, .5, .4], { grime: .5 })); s.box([x0, 2.7, back], [x1, 2.75, HOMES - .2], SOOT); for (const x of [x0, x1]) s.box([x - .05, 0, back], [x + .05, 2.75, HOMES - .2], PAPER[0]!);
  for (let i = 0; i < 6; i++) { const a = x0 + i * .5, off = [0, .09, .03, .16, .06, .12][i]!; s.box([a, 0, back - .04], [a + .5, 2.7, back + i % 2 * .003], PAPER[i % 2]!); for (let y = .2 + off; y < 2.6; y += .3) for (const k of [.12, .38]) s.box([a + k - .045, y, back + .003], [a + k + .045, y + .09, back + .007], LEAF, { bevel: .002 }); }
}
/** towards the outside: sheets of tin and old doors side by side up to a man's double height, cloth over that, and one gap */
function tin(s: Shape): void {
  for (let x: number = NORTH, n = 0; x < END; n++) {
    let w = .74 + hash2(n, 5) * .5; const open = x + w > GAP[0] && x < GAP[1]; if (open && x < GAP[0]) w = GAP[0] - x; else if (open) { x = GAP[1]; continue; }
    const X = Math.min(END, x + w), h = 3.9 + hash2(n, 9) * .9, z = TIN + (n % 2) * .035, paint = n % 5 === 2 ? BOARD : TINS[n % 4]!; s.box([x - .03, 0, z], [X + .025, h, z + .025], paint, { bevel: .004 });
    if (n % 5 !== 2) for (let k = x + .1; k < X; k += .16) s.tube([[k, .02, z - .004], [k, h - .02, z - .004]], .014, paint, 4); x += w;
  }
  for (const y of [.55, 2.1, 3.6]) for (const [a, b] of [[NORTH, GAP[0]], [GAP[1], END]] as const) s.box([a, y, TIN + .06], [b, y + .09, TIN + .13], IRON);
  for (let x = NORTH + .4; x < END; x += 4) if (x < GAP[0] - .2 || x > GAP[1] + .2) s.box([x - .06, 0, TIN + .06], [x + .06, CEILING, TIN + .18], IRON);
  for (const x of GAP) s.box([x - .06, 0, TIN - .04], [x + .06, 4.4, TIN + .12], BOARD, { bevel: .01 }); s.box([GAP[0], 3, TIN - .02], [GAP[1], 3.12, TIN + .1], BOARD);
  // the cloths: from the ceiling to behind the tin, each belly to the wind
  for (let x = NORTH, n = 0; x < END; x += 4, n++) { const X = Math.min(END, x + 3.98), paint = plain([[.03, .042, .046], [.05, .042, .032], [.034, .046, .034]][n % 3] as [number, number, number], { grime: .6 }), at = (i: number, k: number): [number, number, number] => { const u = i / 6, v = k / 6; return [x + (X - x) * u, CEILING - (CEILING - 3.5) * v, TIN + .16 + Math.sin(u * Math.PI) * Math.sin(v * Math.PI) * .4 + Math.sin(u * 17 + n) * .03 * v]; }; for (let i = 0; i < 6; i++) for (let k = 0; k < 6; k++) { const a = at(i, k + 1), b = at(i + 1, k + 1), c = at(i + 1, k), d = at(i, k); s.quad(b, a, d, c, paint); s.quad(a, b, c, d, paint); } }
}
/** paving with the drain down its middle, a hand deep in the picture and level underfoot; water stands in it and over the slabs beside it */
function floor(s: Shape): void {
  // (what shows between the slabs: the city's own floor is not drawn here)
  // (just over the city's floor and not in it: in there the light is the open air's, and every joint shone)
  for (const [a, b] of [[HOMES - .3, -.195], [.195, TIN + .3]] as const) s.box([NORTH, -.1, a], [END + .3, .003, b], SOOT, { skip: 'xXyzZ' });
  for (let x = NORTH, n = 0; x < END; x += 1.25, n++) for (const side of [-1, 1]) for (const [k, [a, b]] of ([[.2, 1.3], [1.3, 2.46]] as const).entries()) { const g = .5 + .22 * hash2(n, k + (side + 1) * 3), lo = side < 0 ? -b : a, hi = side < 0 ? -a : b, off = (k + (side > 0 ? 1 : 0)) % 2 * .5; s.box([Math.max(NORTH, x + off + .012), -.03, lo + .01], [Math.min(END, x + off + 1.238), .012, hi - .01], p('paving-slabs', [g, g * .98, g * .94], { grime: .8, wet: .2 }), { skip: 'yzZ' }); }
  s.quad([NORTH, .006, .2], [END, .006, .2], [END, .006, -.2], [NORTH, .006, -.2], WATER); for (const [x, q, l, w] of [[5, -.5, 1.6, .5], [11.6, .7, 2.2, .7], [17.5, -.75, 1.9, .6], [22.4, .6, 1.4, .45], [27, -.4, 2.6, .8], [32, .8, 1.7, .6], [37, -.6, 2, .7]] as const) { const N = 12, at = (i: number): [number, number, number] => { const a = i / N * Math.PI * 2, r = 1 + .16 * Math.sin(a * 3 + x); return [x + Math.cos(a) * l / 2 * r, .0145, q - Math.sin(a) * w / 2 * r]; }; for (let i = 0; i < N; i += 2) s.quad([x, .0145, q], at(i), at(i + 1), at(i + 2), WATER, { normal: [0, 1, 0] }); }
}
/** the ledges overhead: two planks on arms of iron, along the homes and along the tin */
function ledges(s: Shape): void {
  const { from, to, high, rows, deep } = PLANKS; for (const q of rows) { const wall = q < 0 ? HOMES : TIN; for (let x = from + .5; x <= to; x += 2.9) { s.box([x - .03, high - .13, Math.min(wall, q - deep / 2)], [x + .03, high - .07, Math.max(wall, q + deep / 2)], IRON); s.tube([[x, high - .75, wall], [x, high - .1, q + (q < 0 ? .3 : -.3)]], .018, IRON, 5); }
    for (let x: number = from, n = 0; x < to; n++) { const X = Math.min(to, x + 2.4 + hash2(n, 3) * .8); for (const k of [-1, 1]) s.box([x + (k > 0 ? .1 : 0), high - .07, q + k * .2 - .185], [X - .02 + (k > 0 ? .1 : 0), high - .02 + (n % 3) * .006, q + k * .2 + .185], { ...BOARD, tint: [.34 + n % 3 * .05, .29, .24] }, { bevel: .006 }); x = X; } }
}
/** the wall it ends at: brick below, boards from the other side over it, a hole's worth left out (the story fills it) */
function wall(s: Shape): void {
  const { q0, q1, high } = HOLE, brick = p('paving-blocks', [.42, .25, .2], { grime: .8, wet: .3 }); s.box([END, 0, HOMES - .3], [END + .28, 5, q0], brick, { skip: 'yX' }); s.box([END, 0, q1], [END + .28, 5, TIN + .3], brick, { skip: 'yX' }); s.box([END, high, q0], [END + .28, 5, q1], brick, { skip: 'X' });
  for (let q = HOMES, n = 0; q < TIN + .2; n++) { const w = [.5, .72, .58, .86][n % 4]!; s.box([END + .06 + n % 2 * .03, 4.9 - n % 3 * .1, q + .012], [END + .12 + n % 2 * .03, 8 + n % 4 * .5, Math.min(TIN + .3, q + w - .012)], n % 3 ? BOARD : TINS[n % 4]!); q += w; } s.box([END + .16, 5, HOMES - .3], [END + .2, CEILING, TIN + .3], SOOT);
  // behind it a street with people in it: their light comes through where the boards don't meet
  s.lamp({ at: [END - .5, 5.6, -.6], colour: [1, .62, .3], power: 7, reach: 9, kind: 'lamp' });
}
/** what the thieves have left and nobody has fetched: drums, a cable reel, crates high enough to stand behind (`BEHIND` in the story's round) */
export const CRATES: readonly (readonly [x: number, z: number, hx: number, hz: number, high: number])[] = [[17.6, -1.75, .6, .55, 1.55], [22, 1.65, .65, .6, 1.6], [27.4, -1.7, .7, .55, 1.5], [31.6, 1.6, .55, .6, 1.55]];
function crates(s: Shape): void {
  for (const [n, [x, z, hx, hz, high]] of CRATES.entries()) {
    if (n % 2) { const r = Math.min(hx, hz); for (const [y, k] of [[0, 0], [high / 2, .07]] as const) turned(s, [x + k, y, z - k], [[r - .03, 0], [r, .03], [r - .02, high / 4], [r, high / 2 - .03], [r - .04, high / 2 - .01], [0, high / 2 - .03]], TINS[n]!, 16); continue; }
    s.box([x - hx, .04, z - hz], [x + hx, high * .56, z + hz], BOARD, { bevel: .012 }); s.box([x - hx + .08, high * .56, z - hz + .04], [x + hx - .04, high, z + hz - .1], { ...BOARD, tint: [.46, .36, .26] }, { bevel: .012 }); for (const y of [.12, high * .46, high * .64, high * .9]) s.box([x - hx - .012, y, z - hz - .012], [x + hx + .012, y + .07, z + hz + .012], IRON);
  }
  can(s, [12.4, .012, 1.9], .16, .3, IRON, 12); can(s, [25.3, .012, -2.05], .15, .28, IRON, 12);
}
function draws(s: Shape): void {
  s.box([NORTH, CEILING - .06, HOMES - .3], [END + .3, CEILING - .02, TIN + .6], SOOT, { skip: 'xXYzZ' }); floor(s); homes(s); tin(s); ledges(s); wall(s); crates(s);
  for (const [i, x] of BRACKETS.entries()) { const side = i % 2; s.at([x, 0, side ? TIN + .02 : HOMES + .012], side ? 180 : 0, () => bracket(s, i)); const other = side ? HOMES + .012 : TIN + .02; if (x + 1 < END) s.at([x + 1, 0, other], side ? 0 : 180, () => bracket(s, i + 20)); }
  s.at([PAINTED[0], 1.62, HOMES + .016], 0, () => painted(s, .34)); s.at([PAINTED[1] + .1, 1.75, HOMES + .016], 0, () => painted(s, .85));
  // what one sees by: the stairwell behind him, the gap, and a grey breath between the sheets
  for (const [x, y, z, power, reach] of [[-1.5, 4.6, 0, 10, 12], [9, 7.4, 1.4, 5, 11], [20, 7.4, 1.4, 5, 11], [30, 7.4, 1.4, 5, 11], [(GAP[0] + GAP[1]) / 2, 2.6, 1.9, 9, 10]] as const) s.lamp({ at: [x, y, z], colour: [.42, .54, .78], power, reach, kind: 'lamp' });
}

const box = (x: number, y: number, z: number, hx: number, hy: number, hz: number): Yawed => { const [X, Y, Z] = spot(x, z, y); return { x: X, y: Y + hy, z: Z, hx, hy, hz, yaw: TURN }; };
const solid = ({ yaw, ...b }: Yawed): Solid => ({ tone: 'wall', ...b, rot: { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) } });
const mid = (NORTH + END) / 2, half = (END - NORTH) / 2;
/** a solid of the lane for whoever builds in it: its middle s and q, its foot, half its size along, up and out */
export const block = (s: number, q: number, up: number, hs: number, hy: number, hq: number): Solid => solid(box(s, up, q, hs, hy, hq));
/** the planks overhead: somebody sits on them, and he may */
const boards = (): Yawed[] => PLANKS.rows.map((q) => box((PLANKS.from + PLANKS.to) / 2, PLANKS.high - .08, q, (PLANKS.to - PLANKS.from) / 2, .04, PLANKS.deep / 2));
const walls = (): Yawed[] => [box(mid, 0, HOMES - .16, half, CEILING / 2, .15), box(mid, 0, TIN + .16, half, CEILING / 2, .1), box(END + .14, 0, 0, .14, CEILING / 2, 2.8)], things = (): Yawed[] => CRATES.map(([x, z, hx, hz, high]) => box(x, 0, z, hx, high / 2, hz));
export const shapes: Shapes = () => {
  const all = new Shape(); all.at(spot(0, 0), OUT, () => draws(all));
  return { look: { shapes: { walls: all } }, lamps: all.lamps, prints: [], solids: [...walls(), box(mid, CEILING - .1, 0, half, .1, 2.8), ...things()], ground: { solids: [...walls(), ...things(), ...boards()].map(solid) } };
};

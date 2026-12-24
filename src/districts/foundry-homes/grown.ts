// What has grown along the two lanes between the homes: the furnace's waste heat goes past every house in an iron pipe over the shutters, and whoever lives there dries what he has on it. At the houses'
// corners, where no door is, stand barrows, pig iron, coal, a ladder, wooden shoes, and small stoves that slag keeps warm. (The yard is ./yard.ts, the furnace and the crane ./works.ts.)
import type { Solid } from '../../core/place';
import type { Block } from '../../look/kit/block';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { Y } from './where';

type XZ = readonly [x: number, z: number]; export type Kind = 'barrow' | 'pigs' | 'coal' | 'ladder' | 'shoes' | 'stove';
const IRON: Paint = { scan: 'metal-flaking', tint: [.5, .3, .2], wet: .5, grime: .9 }, DARK: Paint = { scan: 'metal-flaking', tint: [.2, .17, .16], wet: .4, grime: .9 }, WOOD: Paint = { scan: 'wood-planks', tint: [1.25, .9, .6], wet: .3, grime: .6 }, COAL: Paint = { scan: 'concrete-dark', tint: [.12, .11, .12], wet: .8 }, PIG: Paint = { scan: 'metal-sheet', tint: [.5, .42, .38], wet: .5, grime: .7 }, EMBER: Paint = { scan: 'plain', tint: [1, .22, .03], glow: .4 };
const CLOTH: readonly Paint[] = ([[.62, .1, .06], [.12, .3, .42], [.8, .72, .58], [.78, .46, .12], [.2, .38, .24], [.5, .16, .3], [.34, .38, .5]] as const).map((tint) => ({ scan: 'plain', tint, grime: .6 }));
/** a number from 0 to 1 that stays the same */ const luck = (i: number): number => { const v = Math.sin(i * 73.3 + 5.1) * 43758.5453; return v - Math.floor(v); };
/** The houses' walls on the lanes, each from its left to its right end as one sees it, and what stands at its two corners */
const WALLS: readonly (readonly [a: XZ, b: XZ, left: Kind | null, right: Kind | null])[] = [
  // the lane behind: its northern side, then its southern one
  [[-178.09, 167.04], [-168.87, 168.33], 'barrow', 'stove'], [[-163.81, 166.37], [-155.84, 167.49], 'pigs', 'shoes'], [[-151.24, 167.58], [-141.46, 167.75], 'stove', 'coal'], [[-170.83, 172.76], [-180.76, 171.36], 'ladder', 'coal'], [[-157.1, 173.13], [-166.13, 171.86], 'stove', 'barrow'],
  // the first lane
  [[-181.35, 155.06], [-173.87, 156.11], 'coal', 'stove'], [[-167.11, 154.09], [-159.16, 155.2], null, 'pigs'], [[-167.84, 161.03], [-177.06, 159.73], 'shoes', 'ladder'], [[-141.32, 159.28], [-151.09, 159.11], 'pigs', 'stove'],
  // the house front on the square
  [[-141.46, 167.75], [-141.32, 159.28], null, null],
];
/** Bare sides of houses, from left to right as one sees them, where the pattern makers hang their wooden wheels, gears and bells, out of which the moulds are pressed: a kind, m along the wall, its height, its radius */
export type Pattern = readonly [kind: 'wheel' | 'gear' | 'valve' | 'bell', x: number, up: number, r: number];
const HUNG: readonly (readonly [a: XZ, b: XZ, rails: readonly (readonly [x0: number, x1: number, up: number])[], what: readonly Pattern[]])[] = [
  // the side of the house opposite the violet door: over its barred window, and beside it
  [[-159.16, 155.2], [-158.19, 148.32], [[.72, 6.5, 3.1], [2.6, 4.66, 1.86]], [['gear', 1.12, 2.52, .42], ['bell', 1.86, 2.3, .26], ['wheel', 2.68, 2.46, .5], ['valve', 3.42, 2.62, .24], ['gear', 4.16, 2.45, .5], ['bell', 4.96, 2.25, .3], ['wheel', 5.8, 2.48, .46], ['valve', 3, 1.42, .28], ['gear', 3.72, 1.36, .34], ['valve', 4.4, 1.44, .22]]],
  // the gable of the shutter stall in the lane behind
  [[-145.29, 174.33], [-145.29, 172.13], [[.1, 2.1, 2.42]], [['gear', .66, 1.76, .5], ['wheel', 1.64, 1.84, .4], ['valve', 1.3, 1.12, .2], ['valve', 1.84, 1.02, .24], ['bell', .4, .78, .2]]],
];
const UP = 2.98, OUT = .3;
/** half as wide, as high and half as deep as each of them is */ export const SIZE: Readonly<Record<Kind, V3>> = { barrow: [.42, .8, .3], pigs: [.4, .62, .24], coal: [.4, .6, .28], ladder: [.3, 2.4, .2], shoes: [.42, .4, .2], stove: [.24, .62, .24] };

export const DRAWN: Readonly<Record<Kind, (s: Shape, seed: number) => void>> = {
  // tipped up against the wall: its tray, its wheel above, two handles on the ground
  barrow(s) { s.box([-.36, .16, -.2], [.36, .74, -.12], DARK, { bevel: .02 }); for (const x of [-.36, .32]) s.box([x, .16, -.16], [x + .04, .74, .12], DARK); s.box([-.36, .7, -.16], [.36, .74, .12], DARK); s.tube([[-.05, .92, -.08], [.05, .92, -.08]], .16, IRON, 12, true); for (const x of [-.24, .24]) s.tube([[x, .02, .24], [x, .4, -.08], [x * .4, .92, -.1]], .024, WOOD, 6, true); },
  // pig iron, stacked crosswise
  pigs(s, seed) { for (let j = 0; j < 5; j++) for (let i = 0; i < 3; i++) { const c = (luck(seed + j * 3 + i) - .5) * .04, y = j * .12; if (j === 4 && i === 1) continue; if (j % 2) s.box([-.36 + c, y, -.2 + i * .15], [.36 + c, y + .11, -.09 + i * .15], PIG, { bevel: .02 }); else s.box([-.36 + i * .27, y, -.22 + c], [-.18 + i * .27, y + .11, .22 + c], PIG, { bevel: .02 }); } },
  // a crate of coal, heaped, with a shovel in it
  coal(s, seed) { for (const z of [-.26, .22]) s.box([-.4, 0, z], [.4, .42, z + .04], WOOD, { bevel: .01 }); for (const x of [-.4, .36]) s.box([x, 0, -.26], [x + .04, .42, .26], WOOD, { bevel: .01 }); for (let i = 0; i < 16; i++) { const x = -.28 + luck(seed + i) * .56, z = -.17 + luck(seed + i + 40) * .32, h = .36 + (1 - Math.abs(x) * 2.4) * .16, r = .06 + luck(seed + i + 80) * .05; s.box([x - r, h - r, z - r], [x + r, h + r, z + r], COAL, { bevel: .03 }); } s.tube([[.1, .42, .02], [.26, 1.3, -.22]], .02, WOOD, 6, true); },
  ladder(s) { for (const x of [-.22, .22]) s.tube([[x, 0, .16], [x, 2.5, -.22]], .028, WOOD, 6, true); for (let i = 1; i < 8; i++) { const t = i / 8; s.tube([[-.22, 2.5 * t, .16 - .38 * t], [.22, 2.5 * t, .16 - .38 * t]], .018, WOOD, 5); } },
  // a rack of two boards with wooden shoes on it, in pairs, one pair always askew
  shoes(s, seed) { for (const y of [.06, .3]) s.box([-.42, y, -.18], [.42, y + .03, .16], WOOD, { bevel: .008 }); for (const x of [-.42, .39]) s.box([x, 0, -.18], [x + .03, .36, .16], WOOD); for (let j = 0; j < 2; j++) for (let i = 0; i < 3; i++) for (const e of [-1, 1]) { const x = -.27 + i * .27 + e * .05, y = [.09, .33][j]!, skew = luck(seed + i + j * 3) > .75 ? .05 : 0; s.box([x - .04 + skew * e, y, -.13], [x + .04 + skew * e, y + .07, .1 + skew], CLOTH[(seed + i * 2 + j) % CLOTH.length]!, { bevel: .025 }); } },
  // an iron box on feet, filled with slag each evening: its slots glow, and a kettle stands on it
  stove(s) { s.box([-.22, .1, -.2], [.22, .52, .2], DARK, { bevel: .03 }); for (const x of [-.17, .17]) for (const z of [-.15, .15]) s.box([x - .03, 0, z - .03], [x + .03, .1, z + .03], DARK); for (let i = 0; i < 4; i++) s.box([-.15 + i * .085, .2, .19], [-.11 + i * .085, .42, .206], EMBER); s.tube([[0, .52, 0], [.0, .56, 0], [0, .7, 0]], .12, PIG, 10, true); s.tube([[.1, .6, 0], [.2, .7, 0]], .02, PIG, 5); s.tube([[-.1, .7, 0], [0, .82, 0], [.1, .7, 0]], .01, DARK, 4); },
};
/** one piece of cloth over the pipe: half as wide, how far down before and behind it, and how much its hem swings to one side; its folds make it wavy */
function cloth(s: Shape, x: number, half: number, front: number, back: number, seed: number, paint: Paint): void {
  const r = .095, COLS = 5, swing = (luck(seed) - .5) * .12, rows: V3[] = [[1, UP - front, OUT + r + .06], [.55, UP - front * .5, OUT + r + .025], [0, UP, OUT + r], [0, UP + r, OUT], [0, UP, OUT - r], [.8, UP - back, OUT - r - .015]];
  const at = (j: number, i: number): V3 => { const [k, y, z] = rows[j]!, u = i / COLS * 2 - 1; return [x + u * half * (1 - k * .1) + swing * k, y + Math.abs(u) * k * .035, z + Math.sin(i * 2.3 + seed) * .03 * k]; };
  for (let j = 0; j + 1 < rows.length; j++) for (let i = 0; i < COLS; i++) { s.quad(at(j, i), at(j, i + 1), at(j + 1, i + 1), at(j + 1, i), paint); s.quad(at(j, i + 1), at(j, i), at(j + 1, i), at(j + 1, i + 1), paint); }
}
/** a flat piece seen from both sides, corners in turn */ const flat = (s: Shape, p: readonly (readonly [x: number, y: number])[], z: number, paint: Paint): void => { const [a, b, c, d] = p.map(([x, y]): V3 => [x, y, z]) as [V3, V3, V3, V3]; s.quad(a, b, c, d, paint); s.quad(b, a, d, c, paint); };
/** what one hangs up: a sheet, a towel, a shirt by its shoulders, trousers by their waist, two socks */
const HANGS: readonly ((s: Shape, x: number, seed: number, paint: Paint) => void)[] = [
  (s, x, seed, paint) => cloth(s, x, .3 + luck(seed + 1) * .06, .55 + luck(seed + 2) * .2, .4, seed, paint),
  (s, x, seed, paint) => cloth(s, x, .13 + luck(seed + 1) * .07, .3 + luck(seed + 2) * .35, .2 + luck(seed + 3) * .3, seed, paint),
  (s, x, seed, paint) => { const y = UP - .14, z = OUT + .11, long = .5 + luck(seed + 1) * .1; for (const e of [-.13, .13]) s.tube([[x + e, UP + .1, OUT], [x + e, y - .02, z]], .012, DARK, 4); flat(s, [[x - .2, y - long], [x + .2, y - long], [x + .19, y], [x - .19, y]], z, paint); for (const e of [-1, 1]) { const q = [[x + e * .17, y - .2], [x + e * .38, y - .34], [x + e * .44, y - .2], [x + e * .19, y]] as const; flat(s, e > 0 ? q : [q[1], q[0], q[3], q[2]], z + .004, paint); } s.box([x - .07, y - .035, z - .006], [x + .07, y + .012, z + .012], DARK); },
  (s, x, seed, paint) => { const y = UP - .12, z = OUT + .11, long = .72 + luck(seed + 1) * .1; for (const e of [-.12, .12]) s.tube([[x + e, UP + .1, OUT], [x + e, y - .02, z]], .012, DARK, 4); flat(s, [[x - .18, y - .2], [x + .18, y - .2], [x + .16, y], [x - .16, y]], z, paint); for (const e of [-1, 1]) { const a = x + e * .1; flat(s, [[a - .075, y - long], [a + .075, y - long], [a + .085, y - .2], [a - .095, y - .2]], z + e * .006, paint); } },
  (s, x, seed, paint) => { for (const e of [-.11, .11]) { const y = UP - .1, z = OUT + .1, d = .24 + luck(seed + e * 9) * .08; s.tube([[x + e, UP + .09, OUT], [x + e, y, z], [x + e, y - d, z + .01], [x + e + .07, y - d - .05, z + .02]], .034, paint, 6, true); } },
];
const turnOf = ([ax, az]: XZ, [bx, bz]: XZ): number => Math.atan2(-(bz - az), bx - ax) * 180 / Math.PI;
/** where a corner's thing stands along its wall */ const corners = ([a, b, left, right]: typeof WALLS[number]): [Kind, number][] => { const long = Math.hypot(b[0] - a[0], b[1] - a[1]); return [...(left ? [[left, .55] as [Kind, number]] : []), ...(right ? [[right, long - .55] as [Kind, number]] : [])]; };

const OCHRE: Paint = { scan: 'wood-planks', tint: [2.1, 1.3, .42], wet: .2, grime: .25 }, LEAD: Paint = { scan: 'wood-planks', tint: [1.9, .36, .16], wet: .2, grime: .25 }, BLACK: Paint = { scan: 'wood-planks', tint: [.3, .26, .24], wet: .3, grime: .5 };
/** one pattern flat on the wall, the wall being z 0; its body in one colour, its core in another, as pattern makers paint them */
function pattern(s: Shape, [kind, x, up, r]: Pattern, i: number): void {
  const paint = [OCHRE, LEAD, OCHRE, BLACK][i % 4]!, core = paint === LEAD ? OCHRE : LEAD, turn = luck(i * 3 + 1) * 2, z = .075, at = (a: number, k: number, out = z): V3 => [x + Math.cos(a + turn) * k, up + Math.sin(a + turn) * k, out];
  const ring = (k: number, thick: number, n = 18): void => { s.tube(Array.from({ length: n + 1 }, (_, j) => at(j / n * Math.PI * 2, k)), thick, paint, 6); };
  if (kind === 'bell') { const h = r * 2; for (const [y0, y1, k] of [[0, .16, 1], [.16, .5, .8], [.5, .86, .68], [.86, 1, .42]] as const) s.tube([[x, up - r + y0 * h, r + .02], [x, up - r + y1 * h, r + .02]], r * k, y0 === .16 ? core : paint, 14, true); return; }
  if (kind === 'gear') { s.tube([[x, up, .02], [x, up, .1]], r * .8, paint, 20, true); s.tube([[x, up, .1], [x, up, .13]], r * .5, core, 16, true); const n = r > .4 ? 14 : 10; for (let j = 0; j < n; j++) { const a = j / n * Math.PI * 2; s.tube([at(a, r * .74, .06), at(a, r, .06)], r * .1, paint, 5, true); } s.tube([[x, up, .13], [x, up, .17]], r * .14, BLACK, 10, true); return; }
  ring(r * .9, r * .1); if (kind === 'wheel') ring(r * .72, r * .045); const n = kind === 'wheel' ? 6 : 4; for (let j = 0; j < n; j++) { const a = j / n * Math.PI * 2; s.tube([at(a, r * .1), at(a, r * .86)], r * .075, core, 6); } s.tube([[x, up, .02], [x, up, .14]], r * .22, core, 12, true);
}
/** the warm pipe along a wall of so many metres, from its left end, and what dries on it; `n` makes no two alike */
export function pipe(s: Shape, long: number, n: number): void {
  // the pipe: flanges with a seam that still glows where the hot end is, brackets, and at each end a bend into the wall
  s.tube([[.25, UP, -.05], [.25, UP, OUT - .06], [.32, UP, OUT], [long - .32, UP, OUT], [long - .25, UP, OUT - .06], [long - .25, UP, -.05]], .085, IRON, 9);
  const m = Math.round(long / 2.2); for (let i = 0; i < m; i++) { const x = (i + .5) * long / m; s.tube([[x - .05, UP, OUT], [x + .05, UP, OUT]], .135, DARK, 10, true); if ((i + n) % 3 === 0) s.tube([[x + .05, UP, OUT], [x + .075, UP, OUT]], .1, EMBER, 9); s.tube([[x + .3, UP - .3, 0], [x + .3, UP - .09, OUT]], .016, DARK, 5); }
  // what dries on it: a cloth over the pipe hangs down before and behind it, no two alike
  const k = Math.floor(long / .72); for (let i = 0; i < k; i++) { const c = luck(n * 31 + i); if (c < .3) continue; const x = .55 + (i + .2 + c * .3) * (long - 1.1) / k, paint = CLOTH[Math.floor(luck(n * 7 + i * 3) * CLOTH.length)]!; HANGS[Math.floor(luck(n * 11 + i * 7) * HANGS.length)]!(s, x, n * 13 + i * 5, paint); }
}
/** patterns on a wall, from its left end, and the boards they hang from */
export function hung(s: Shape, rails: readonly (readonly [x0: number, x1: number, up: number])[], what: readonly Pattern[], n: number): void {
  for (const [x0, x1, up] of rails) { s.box([x0, up - .05, 0], [x1, up + .05, .045], WOOD, { bevel: .01 }); for (let x = x0 + .3; x < x1; x += .9) s.box([x - .02, up - .02, .045], [x + .02, up + .02, .1], DARK); }
  for (const [i, p] of what.entries()) { const over = rails.map((q) => q[2]).filter((q) => q > p[2]).sort((q, w) => q - w)[0]; if (over) s.tube([[p[1], over, .07], [p[1], p[2] + p[3] * .5, .06]], .008, DARK, 4); pattern(s, p, n * 40 + i); }
}
export function grown(b: Block): void {
  const s = b.walls; let stoves = 0; for (const [n, w] of WALLS.entries()) {
    const [a, z] = w, long = Math.hypot(z[0] - a[0], z[1] - a[1]), turn = turnOf(a, z); s.at([a[0], Y, a[1]], turn, () => {
      pipe(s, long, n);
      for (const [kind, x] of corners(w)) s.at([x, .02, .32], 0, () => { DRAWN[kind](s, n * 9 + Math.round(x)); if (kind === 'stove' && stoves++ < 4) s.lamp({ at: [0, .5, .55], colour: [1, .36, .1], power: 14, reach: 6, kind: 'lamp' }); });
    });
  }
  for (const [n, [a, z, rails, what]] of HUNG.entries()) s.at([a[0], Y, a[1]], turnOf(a, z), () => hung(s, rails, what, n));
}
/** what is solid of it: only what stands at the corners */
export const solids = (): Solid[] => WALLS.flatMap((w) => { const [a, z] = w, turn = turnOf(a, z) * Math.PI / 180, c = Math.cos(turn), n = Math.sin(turn); return corners(w).map(([kind, x]): Solid => { const [hx, high, hz] = SIZE[kind]; return { tone: 'wall', x: a[0] + c * x + n * .32, y: Y + high / 2, z: a[1] - n * x + c * .32, hx, hy: high / 2, hz, rot: { x: 0, y: Math.sin(turn / 2), z: 0, w: Math.cos(turn / 2) } }; }); });

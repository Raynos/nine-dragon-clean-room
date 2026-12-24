// Where the lent lanterns of the low road come from: the makers' open yard. Ribs of split bamboo, paper that dries on frames, tables with paste, and one lantern taller than any door,
// half covered, with its light in it already. Arches of lanterns stand over the way, and round the wick men hang and lie those that have been blown out.
// Each part is drawn round its own foot, its front to +z; where they stand: MAKERS. What is solid of them: `solids`.
import type { Solid } from '../../core/place';
import type { Block } from '../../look/kit/block';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { ball, can, plain, turned, wire } from '../../look/things/make';
import { Y } from './where';

/** What stands there, its foot, where its front looks (degrees), its seed; an arch or a row is so wide across, a row hangs so high; `out`: blown out */
export interface Made { readonly what: 'giant' | 'frame' | 'table' | 'arch' | 'row' | 'fallen'; readonly x: number; readonly z: number; readonly turn: number; readonly seed: number; readonly wide?: number; readonly up?: number; readonly out?: true }
export const MAKERS: readonly Made[] = [
  // the yard between the pillars, south of the road
  { what: 'giant', x: -16.6, z: 66.2, turn: 180, seed: 1 }, { what: 'table', x: -17.6, z: 62.3, turn: 90, seed: 2 }, { what: 'table', x: -12.6, z: 70.6, turn: 180, seed: 5 }, { what: 'frame', x: -7, z: 65, turn: -90, seed: 1 }, { what: 'frame', x: -7, z: 69.4, turn: -90, seed: 3 },
  { what: 'row', x: -12, z: 61.9, turn: 0, wide: 14, up: 4.9, seed: 2 },
  // over the way: from the tower's wall to the pillars, then on through the narrow part and out to the last rack
  { what: 'arch', x: -7.4, z: 58.3, turn: 90, wide: 7.7, seed: 1 }, { what: 'arch', x: -.2, z: 58.9, turn: 90, wide: 6.6, seed: 4 }, { what: 'arch', x: 7.4, z: 58.7, turn: 90, wide: 6.8, seed: 7 }, { what: 'arch', x: 48.2, z: 54.9, turn: 90, wide: 4.6, seed: 2 }, { what: 'arch', x: 88.4, z: 56.9, turn: 90, wide: 5.6, seed: 5 },
  // where the wick men have been
  { what: 'row', x: 21.2, z: 64.2, turn: 0, wide: 8.4, up: 4.4, seed: 3, out: true }, { what: 'row', x: 21.2, z: 68, turn: 0, wide: 8.4, up: 4.6, seed: 6, out: true }, { what: 'fallen', x: 18.8, z: 61.6, turn: 0, seed: 1 }, { what: 'fallen', x: 24, z: 66.6, turn: 0, seed: 4 },
  { what: 'arch', x: 31.6, z: 54.9, turn: 90, wide: 4.6, seed: 9, out: true }, { what: 'fallen', x: 30, z: 54.2, turn: 0, seed: 6 },
  // the first court beyond them, where it is light again, and the way on from there
  { what: 'frame', x: 35.2, z: 45.8, turn: 0, seed: 4 }, { what: 'table', x: 37.7, z: 48.8, turn: -90, seed: 3 }, { what: 'row', x: 35, z: 49.4, turn: 0, wide: 7, up: 4.6, seed: 1 }, { what: 'row', x: 40.4, z: 54.6, turn: 90, wide: 6, up: 4.9, seed: 4 },
  { what: 'row', x: 69, z: 56, turn: 0, wide: 3.6, up: 4.5, seed: 2 }, { what: 'row', x: 78.4, z: 61, turn: 90, wide: 4, up: 4.6, seed: 6 }, { what: 'row', x: 84.8, z: 60, turn: 30, wide: 7, up: 4.8, seed: 3 },
  // the court north of the narrow part: here they mend what comes home torn
  { what: 'frame', x: 58.8, z: 47, turn: 90, seed: 2 }, { what: 'table', x: 66.6, z: 48.4, turn: -90, seed: 4 }, { what: 'row', x: 63, z: 50.6, turn: 0, wide: 11, up: 4.7, seed: 5 }, { what: 'row', x: 63, z: 46, turn: 0, wide: 11, up: 4.9, seed: 8 },
];

const CANE: Paint = { scan: 'wood-planks', tint: [1.9, 1.5, .85], grime: .3, wet: .2 }, WOOD: Paint = { scan: 'wood-dark', tint: [.72, .5, .34], grime: .6, wet: .3 }, TWINE = plain([.3, .23, .13]), IRON = plain([.03, .035, .04], { wet: .5 }), PASTE = plain([.5, .47, .38], { wet: .6 });
/** paper that is lit from inside, and paper that isn't */
const LIT = plain([1, .2, .06], { glow: .2 }), LITS: readonly Paint[] = [plain([1, .16, .05], { glow: .24 }), plain([1, .48, .13], { glow: .24 }), plain([1, .2, .06], { glow: .24 })], OUT = plain([.07, .035, .03]), TORN: readonly Paint[] = [plain([.2, .035, .025]), plain([.24, .13, .05])], TASSEL = plain([.4, .05, .03]), PAPERS: readonly Paint[] = [plain([.52, .09, .05]), plain([.6, .32, .1]), plain([.56, .5, .4]), plain([.1, .24, .34]), plain([.58, .42, .14])];
const TAU = Math.PI * 2;
/** how wide a lantern is, from its foot (0) to its top (1), as part of its widest */
const belly = (v: number): number => .3 + .7 * Math.sin(Math.PI * Math.min(1, Math.max(0, v))) ** .75;

/** one that hangs at a point. Lit, its paper is brightest where the flame is */
function hangs(s: Shape, [x, y, z]: V3, size: number, paper: Paint): void {
  const n = 7, [a, b, c] = paper.tint!, paints = paper.glow ? Array.from({ length: n }, (_, j): Paint => { const k = 1.1 - .7 * Math.abs(j / (n - 1) - .42) ** 1.2; return { ...paper, tint: [a * k, b * k * k, c * k * k] }; }) : undefined;
  s.tube([[x, y, z], [x, y - .08, z]], .005, IRON, 3); turned(s, [x, y - .08 - size, z], Array.from({ length: n }, (_, j) => [size * .52 * belly(j / (n - 1)), size * j / (n - 1)] as const), paper, 10, { paints }); for (const v of [0, size]) can(s, [x, y - .09 - v, z], size * .19, .02, WOOD, 7);
  if (paper.glow) s.tube([[x, y - .09 - size, z], [x, y - .3 - size, z]], .012, TASSEL, 4);
}
/** a row of them from end to end, `sag` deep in the middle; lit, or blown out, and then a few are missing. The light of a whole row is one lamp under its middle */
function row(s: Shape, a: V3, b: V3, sag: number, count: number, seed: number, lit: boolean, power = 34): void {
  wire(s, a, b, sag, .01, IRON, 9);
  for (let i = 0; i < count; i++) { if (!lit && (seed + i * 3) % 5 === 0) continue; const t = (i + .5) / count; hangs(s, [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag, a[2] + (b[2] - a[2]) * t], .34 + ((seed + i * 2) % 4) * .04, lit ? LITS[(seed + i) % LITS.length]! : OUT); }
  if (lit && power) s.lamp({ at: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - sag - .9, (a[2] + b[2]) / 2], colour: [1, .42, .17], power, reach: 9, kind: 'lamp' });
}
/** the tall one: 3.4 m, on a low table. Its ribs show all round, paper is on two thirds of it, and he can look in at the back */
function giant(s: Shape): void {
  const R = 1.25, FOOT = .55, HIGH = 2.9, at = (a: number, v: number, k = 1): V3 => [Math.cos(a) * R * belly(v) * k, FOOT + HIGH * v, Math.sin(a) * R * belly(v) * k];
  for (const a of [0, 1, 2, 3].map((i) => i * TAU / 4 + .5)) s.box([Math.cos(a) * .8 - .06, 0, Math.sin(a) * .8 - .06], [Math.cos(a) * .8 + .06, FOOT - .06, Math.sin(a) * .8 + .06], WOOD, { bevel: .01 });
  can(s, [0, FOOT - .08, 0], .98, .08, WOOD, 18);
  const N = 18; for (let i = 0; i < N; i++) s.tube(Array.from({ length: 11 }, (_, j) => at(i / N * TAU, j / 10)), .014, CANE, 4);
  for (let j = 1; j < 10; j++) s.tube(Array.from({ length: 25 }, (_, i) => at(i / 24 * TAU, j / 10, .985)), .009, CANE, 3);
  // the paper, pane by pane between the ribs: from the side of the road round to where they still work, and there only as high as they have got
  for (let i = 0; i < N; i++) {
    const up = i < 11 ? 10 : i < 13 ? 7 : i < 14 ? 4 : 0, a = i / N * TAU, b = (i + 1) / N * TAU;
    for (let j = 0; j < up; j++) {
      const q = [at(b, j / 10, .992), at(a, j / 10, .992), at(a, (j + 1) / 10, .992), at(b, (j + 1) / 10, .992)] as const, k = 1.15 - .55 * Math.abs(j / 9 - .45);
      s.quad(q[0], q[1], q[2], q[3], { ...LIT, tint: [k, .2 * k, .055 * k] }); s.quad(q[1], q[0], q[3], q[2], { ...LIT, tint: [k, .26 * k, .09 * k] });
    }
  }
  can(s, [0, FOOT + HIGH, 0], R * .31, .12, WOOD, 14); can(s, [0, FOOT, 0], R * .31, .06, WOOD, 14); s.tube([[0, FOOT + HIGH, 0], [0, FOOT + HIGH * .6, 0]], .012, IRON, 4); ball(s, [0, FOOT + HIGH * .56, 0], .13, plain([1, .62, .28], { glow: .6 }), 9);
  s.lamp({ at: [0, FOOT + HIGH * .5, 1.9], colour: [1, .36, .13], power: 90, reach: 13, kind: 'lamp' });
  // the ladder they stand on
  for (const x of [-1.35, -.9]) s.tube([[x, 0, -1.75], [x, 2.7, -.95]], .03, CANE, 5);
  for (let i = 1; i < 8; i++) { const t = i / 8; s.tube([[-1.35, 2.7 * t, -1.75 + .8 * t], [-.9, 2.7 * t, -1.75 + .8 * t]], .02, CANE, 4); }
}
/** a frame to dry on: 3 m of poles on two trestles, and paper of every colour hung from them */
function frame(s: Shape, seed: number): void {
  for (const x of [-1.5, 1.5]) { for (const z of [-.45, .45]) s.tube([[x, 0, z], [x, 1.95, z * .15]], .028, CANE, 5); s.tube([[x, .8, -.28], [x, .8, .28]], .02, CANE, 4); }
  for (const [y, z] of [[1.95, 0], [1.35, .24]] as const) {
    s.tube([[-1.7, y, z], [1.7, y + .02, z]], .024, CANE, 5, true);
    for (let i = 0; i < 6; i++) hangs(s, [-1.32 + i * .53, y - .02, z], .34 + ((seed + i * 5) % 3) * .05, PAPERS[(seed * 3 + i * 2) % PAPERS.length]!);
  }
}
/** a table: rolls of paper, a pot of paste with its brush, a lantern of bare ribs, and split bamboo leaning at its end */
function table(s: Shape, seed: number): void {
  for (const x of [-1, 1]) for (const z of [-.33, .33]) s.box([x - .04, 0, z - .04], [x + .04, .76, z + .04], WOOD, { bevel: .008 });
  s.box([-1.12, .76, -.42], [1.12, .82, .42], WOOD, { bevel: .012 }); s.box([-1.02, .2, -.34], [1.02, .23, .34], WOOD);
  for (let i = 0; i < 5; i++) { const y = .87 + Math.floor(i / 3) * .085, z = -.3 + (i % 3) * .1; s.tube([[-.98 + (i % 2) * .05, y, z], [-.24, y, z - .01]], .042, PAPERS[(seed + i) % PAPERS.length]!, 8, true); }
  s.quad([-.12, .825, .3], [.46, .826, .34], [.5, .826, -.12], [-.08, .825, -.16], PAPERS[seed % PAPERS.length]!); can(s, [.72, .82, .2], .1, .14, IRON, 10, PASTE); s.tube([[.72, .94, .2], [.82, 1.14, .16]], .011, CANE, 4);
  const rib = (a: number, v: number): V3 => [.72 + Math.cos(a) * .21 * belly(v), .84 + v * .42, -.18 + Math.sin(a) * .21 * belly(v)];
  for (let i = 0; i < 8; i++) s.tube(Array.from({ length: 6 }, (_, j) => rib(i / 8 * TAU, j / 5)), .006, CANE, 3);
  for (const v of [.02, .5, .98]) s.tube(Array.from({ length: 11 }, (_, i) => rib(i / 10 * TAU, v)), .006, TWINE, 3);
  for (let i = 0; i < 9; i++) s.tube([[1.2 + (i % 3) * .045, 0, -.24 + i * .055], [1.13, 2.1 + ((seed + i * 7) % 5) * .09, -.16 + i * .03]], .011, CANE, 3);
}
/** an arch over the way, `wide` between its posts: two rows of lanterns, high enough for whoever leaps */
function arch(s: Shape, wide: number, seed: number, lit: boolean): void {
  const h = wide / 2, top = 5.1;
  for (const x of [-h, h]) { s.tube([[x, 0, 0], [x * .985, top + .25, 0]], .075, CANE, 7, true); s.box([x - .2, 0, -.2], [x + .2, .34, .2], WOOD, { bevel: .03 }); for (const z of [-.7, .7]) s.tube([[x, 1.5, 0], [x, 0, z]], .03, CANE, 4); }
  s.tube([[-h - .35, top, 0], [0, top + .3, 0], [h + .35, top, 0]], .055, CANE, 6, true); s.tube([[-h, top - .75, 0], [h, top - .75, 0]], .035, CANE, 5);
  row(s, [-h + .2, top - .02, 0], [h - .2, top - .02, 0], -.2, Math.round(wide / .8), seed, lit, 0); row(s, [-h + .2, top - .75, .05], [h - .2, top - .75, .05], .12, Math.round(wide / .8) - 1, seed + 3, lit, 46);
}
/** what somebody has blown out and thrown down. One walks through it: paper */
function fallen(s: Shape, seed: number): void {
  for (let i = 0; i < 6; i++) { const a = seed + i * 2.4, q = .5 + ((seed + i * 5) % 6) * .28; s.at([Math.cos(a) * q, .16, Math.sin(a) * q], seed * 40 + i * 77, () => { const wide = .15 + (i % 3) * .02; for (const [x0, x1, r] of [[-.17, -.09, .62], [-.09, .09, 1], [.09, .15 - (i % 2) * .04, .7]] as const) s.tube([[x0, 0, 0], [x1, .01, 0]], wide * r, TORN[i % 2]!, 9, true); for (const x of [-.19, .15]) s.tube([[x, 0, 0], [x + .03, 0, 0]], .06, WOOD, 7, true); s.tube([[.17, 0, 0], [.32, -.12, .08]], .012, TASSEL, 4); }); }
}

const DRAWS: Readonly<Record<Made['what'], (s: Shape, q: Made) => void>> = {
  giant: (s) => { giant(s); }, frame: (s, q) => { frame(s, q.seed); }, table: (s, q) => { table(s, q.seed); }, arch: (s, q) => { arch(s, q.wide ?? 8, q.seed, !q.out); }, fallen: (s, q) => { fallen(s, q.seed); },
  row: (s, { wide = 8, up = 4.6, seed, out }) => { row(s, [-wide / 2, up, 0], [wide / 2, up + .15, 0], wide * .05, Math.round(wide / 1.1), seed, !out); },
};
export function makers({ walls: s }: Block): void { for (const q of MAKERS) s.at([q.x, Y, q.z], q.turn, () => { DRAWS[q.what](s, q); }); }

/** what is solid of each, round its foot: aside, out, half its width, half its height, half its depth */
type Hard = readonly [x: number, z: number, hx: number, hy: number, hz: number];
const HARD: Readonly<Record<Made['what'], (q: Made) => readonly Hard[]>> = {
  giant: () => [[0, 0, .95, 1.7, .95]], frame: () => [[0, .05, 1.65, 1, .4]], table: () => [[.05, 0, 1.2, .55, .42]], arch: ({ wide = 8 }) => [[-wide / 2, 0, .2, 2.4, .2], [wide / 2, 0, .2, 2.4, .2]], row: () => [], fallen: () => [],
};
export const solids = (): Solid[] => MAKERS.flatMap((q) => {
  const t = q.turn * Math.PI / 180, c = Math.cos(t), n = Math.sin(t), rot = { x: 0, y: Math.sin(t / 2), z: 0, w: Math.cos(t / 2) };
  return HARD[q.what](q).map(([x, z, hx, hy, hz]): Solid => ({ tone: 'wall', x: q.x + c * x + n * z, y: Y + hy, z: q.z - n * x + c * z, hx, hy, hz, rot }));
});

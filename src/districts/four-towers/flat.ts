// The flat of Let Him Sleep on the garden tower's eighth floor, and the laundry one floor down with the goods lift: closed rooms, solid and drawn only while he is
// in them (src/zone/stories/inside.ts), in the free air over the garden tower's own solid block, which ends at 446.1. Their own metres: x to the right and -z ahead for whoever has just climbed in from the
// balcony, y 0 the flat's floor. Who stands in them, and what comes of what, is in src/one/stories/four-towers/let-him-sleep.ts.
import type { Vec } from '../../core/hook';
import type { BoxCol } from '../../core/physics';
import { hash2 } from '../../core/rng';
import type { Paint, Shape } from '../../look/parts/shape';
import { ball, BLACK, BRASS, CHINA, cloth, dyed, INOX, PAPER, plain, soft, turned, WOOD } from '../../look/things/make';

export const O: Vec = { x: 149.2, y: 454, z: -115.9 }, H = 2.9, DOWN = -5;
export const at = (x: number, z: number, y = 0): Vec => ({ x: O.x + x, y: O.y + y, z: O.z + z });
type Box = readonly [x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, paint?: Paint];
const T = .16;
/** the living room, her room, the nursery: from x to x, from z to z */
export const LIVING = { x0: -6.1, x1: 6.1, z0: -16.3, z1: 2.6 } as const, HERS = { x0: 3.35, x1: 5.45, z0: -19.6, z1: LIVING.z0 - T } as const, NURSERY = { x0: -2.5, x1: HERS.x0 - T, z0: -21, z1: LIVING.z0 - T } as const;
/** her door, with the key on the outside; the one between her and him. Each is a hole of that width, and a leaf that turns in it */
export const KEYED = { x: 4.4, z: LIVING.z0 - T / 2, half: .46 } as const, BETWEEN = { x: HERS.x0 - T / 2, z: -18.1, half: .46 } as const, HIGH = 2.1;
/** the balcony he comes in by; the wall of light, and where the two sit before it with their backs to whoever passes */
export const BALCONY = { x: -4, z: LIVING.z1 } as const, LIGHT = { z0: -13.2, z1: -6.9 } as const, PARENTS = { mother: [-1.75, -9.2], father: [-1.75, -10.9] } as const, SOFA: Box = [-2.35, -1.2, 0, .82, -12.1, -8];
/** the flat's rules (story/games.json) on this floor: the two of them look away from his way, and her door is where it is */
export const RULES = {
  ears: [{ id: 'yat-mother', at: PARENTS.mother, dress: 'tollgun', stance: 'sit', facing: -Math.PI / 2 }, { id: 'yat-father', at: PARENTS.father, dress: 'docker', stance: 'sit', facing: -Math.PI / 2 }],
  boards: [[-2.4, -6.6, 1.6, .6], [-3.6, -3.4, 1.2, .6], [4.2, -8, 1.1, .7]], walls: [[-6.3, -7, .2, 9.5], [6.3, -7, .2, 9.5], [-2, -1, 3.4, .15], [3.4, -5.2, 2.8, .15], [0, -16.5, 6.3, .2], [-1.78, -10.05, .58, 2.05]], start: [BALCONY.x, 1.4], to: [KEYED.x, -15.5],
} as const;
/** his bed, its head to the north; where he sits up in it; the bag under it; and the one light in the room, the fish */
export const BED = { x: -1.55, z: -19.75, half: .52, long: .95, high: .44 } as const, STRAP = { x: BED.x + BED.half + .12, z: BED.z + .35 } as const, TANK = { x: .7, z: NURSERY.z1 - .3 } as const;
/** the laundry: the way in, and the goods lift at its far end */
export const LAUNDRY = { x0: -6, x1: 6, z0: -18, z1: 0, in: [-4.4, -1.1] } as const, CAR = { half: 1.15, z0: -20.4, z1: LAUNDRY.z0, high: 2.5 } as const;
/** sheets on three lines across the room, each line moving the other way: x of their middles, and z */
export const LINES = [-5.4, -9.4, -13.4] as const, SHEETS = [-3.6, -1.2, 1.2, 3.6] as const;

const WALL: Paint = { scan: 'plain', tint: [.3, .275, .24], grime: .12 }, CEIL: Paint = { scan: 'plain', tint: [.32, .3, .27], grime: .1 }, CARPET: Paint = dyed([.13, .115, .1]), PANEL: Paint = { scan: 'wood-dark', tint: [1.5, 1, .7], wet: .35, grime: .15 }, STONE: Paint = { scan: 'plain', tint: [.34, .34, .32], wet: .7, grime: .08 }, BAD: Paint = { scan: 'wood-planks', tint: [.8, .55, .36], wet: .5, grime: .3 };
const TILE: Paint = { scan: 'tile-white', tint: [1, 1, 1], wet: .5, grime: .3 }, WET: Paint = { scan: 'concrete-plain', tint: [1.3, 1.35, 1.35], wet: .8, grime: .35 }, NIGHTBLUE: Paint = plain([.05, .075, .12]);
/** walls with a hole in them, along x at one z or along z at one x */
const alongX = (x0: number, x1: number, z0: number, z1: number, hole: number | null, half: number, paint: Paint, y = 0, h = H): Box[] => (hole === null ? [[x0, x1, y, y + h, z0, z1, paint]] : [[x0, hole - half, y, y + h, z0, z1, paint], [hole + half, x1, y, y + h, z0, z1, paint], [hole - half, hole + half, y + HIGH, y + h, z0, z1, paint]]);
const alongZ = (z0: number, z1: number, x0: number, x1: number, hole: number, half: number, paint: Paint): Box[] => [[x0, x1, 0, H, z0, hole - half, paint], [x0, x1, 0, H, hole + half, z1, paint], [x0, x1, HIGH, H, hole - half, hole + half, paint]];
const boxes = (): Box[] => {
  const L = LIVING, h = HERS, n = NURSERY, w = LAUNDRY, d = DOWN;
  return [
    [L.x0 - T, L.x1 + T, -.2, 0, L.z0 - T, L.z1 + T, CARPET], [L.x0 - T, L.x1 + T, H, H + .12, L.z0 - T, L.z1 + T, CEIL], [L.x0 - T, L.x0, 0, H, L.z0 - T, L.z1 + T, WALL], [L.x1, L.x1 + T, 0, H, L.z0 - T, L.z1 + T, WALL], ...alongX(L.x0, L.x1, L.z1, L.z1 + T, null, 0, WALL),
    ...alongX(L.x0, L.x1, L.z0 - T, L.z0, KEYED.x, KEYED.half, WALL), [-5.4, 1.4, 0, H, -1.15, -.85, WALL], [.6, 6.1, 0, H, -5.35, -5.05, PANEL],
    [h.x0 - T, h.x1 + T, -.2, 0, h.z0 - T, h.z1, STONE], [h.x0 - T, h.x1 + T, 2.5, 2.62, h.z0 - T, h.z1, CEIL], ...alongX(h.x0 - T, h.x1 + T, h.z0 - T, h.z0, null, 0, WALL), [h.x1, h.x1 + T, 0, H, h.z0, h.z1, WALL], ...alongZ(h.z0, h.z1, h.x0 - T, h.x0, BETWEEN.z, BETWEEN.half, WALL), [h.x0 - T, h.x0, 0, H, n.z0 - T, h.z0 - T, NIGHTBLUE],
    [n.x0 - T, n.x1, -.2, 0, n.z0 - T, n.z1, dyed([.07, .09, .13])], [n.x0 - T, n.x1 + T, H, H + .12, n.z0 - T, n.z1, NIGHTBLUE], [n.x0 - T, n.x0, 0, H, n.z0 - T, n.z1, NIGHTBLUE], [n.x0, n.x1, 0, H, n.z0 - T, n.z0, NIGHTBLUE],
    [w.x0 - T, w.x1 + T, d - .2, d, w.z0, w.z1 + T, WET], [w.x0 - T, w.x1 + T, d + 3.4, d + 3.5, w.z0, w.z1 + T, CEIL], [w.x0 - T, w.x0, d, d + 3.4, w.z0, w.z1, TILE], [w.x1, w.x1 + T, d, d + 3.4, w.z0, w.z1, TILE], ...alongX(w.x0, w.x1, w.z1, w.z1 + T, null, 0, TILE, d, 3.4),
    ...([[w.x0 - T, -CAR.half], [CAR.half, w.x1 + T]] as const).map(([a, b]): Box => [a, b, d, d + 3.4, w.z0 - T, w.z0, TILE]), [-CAR.half, CAR.half, d + CAR.high, d + 3.4, w.z0 - T, w.z0, TILE],
    [-CAR.half, CAR.half, d - .2, d, CAR.z0, CAR.z1, plain([.12, .12, .115], { metal: .6, grime: .6 })], [-CAR.half, CAR.half, d + CAR.high, d + CAR.high + .1, CAR.z0, CAR.z1, plain([.16, .16, .155], { grime: .5 })],
    ...[-1, 1].map((e): Box => [e > 0 ? CAR.half : -CAR.half - .1, e > 0 ? CAR.half + .1 : -CAR.half, d, d + CAR.high, CAR.z0, w.z0 - T, plain([.2, .21, .2], { metal: .5, grime: .5, wet: .4 })]), [-CAR.half, CAR.half, d, d + CAR.high, CAR.z0 - .1, CAR.z0, plain([.2, .21, .2], { metal: .5, grime: .5, wet: .4 })],
  ];
};
/** what stands on a floor and is in his way: the kitchen's counter, the sofa, her bed, his bed, the tank, the rows of machines, baskets */
const BLOCKS = (): Box[] => [[-2.6, 1.2, 0, .92, -.85, -.25], SOFA, [LIVING.x0, -5.65, 0, .4, LIGHT.z0, LIGHT.z1], [HERS.x1 - .75, HERS.x1, 0, .5, HERS.z0, HERS.z0 + 1.1], [BED.x - BED.half, BED.x + BED.half, 0, .52, BED.z - BED.long, BED.z + BED.long], [TANK.x - .6, TANK.x + .6, 0, 1.4, TANK.z - .24, NURSERY.z1],
  ...[-1, 1].map((e): Box => [e > 0 ? 5 : -6, e > 0 ? 6 : -5, DOWN, DOWN + 1.25, -16.6, -4.2]), [2.6, 3.6, DOWN, DOWN + .8, -2.1, -1.3]];
const solid = ([x0, x1, y0, y1, z0, z1]: Box): BoxCol => ({ ...at((x0 + x1) / 2, (z0 + z1) / 2, (y0 + y1) / 2), hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, hz: (z1 - z0) / 2 });
export const solids = (): BoxCol[] => [...boxes(), ...BLOCKS()].map(solid);
/** what shuts each way as long as it is shut: her door, the one between, the lift's grille */
export type Gate = 'keyed' | 'between' | 'grille';
export const GATES: Readonly<Record<Gate, BoxCol>> = {
  keyed: solid([KEYED.x - KEYED.half, KEYED.x + KEYED.half, 0, HIGH, KEYED.z - .06, KEYED.z + .06]), between: solid([BETWEEN.x - .06, BETWEEN.x + .06, 0, HIGH, BETWEEN.z - BETWEEN.half, BETWEEN.z + BETWEEN.half]), grille: solid([-CAR.half, CAR.half, DOWN, DOWN + CAR.high, CAR.z1 - .05, CAR.z1 + .05]),
};
export const holds = (q: Vec): boolean => Math.abs(q.x - O.x) < 7 && q.z < O.z + 3.4 && q.z > O.z - 22 && q.y > O.y + DOWN - 1 && q.y < O.y + 3.4;
/** he is in the laundry, or in the lift */
export const below = (q: Vec): boolean => q.y < O.y - 1.2;

// ---------------------------------------------------------------- what is drawn
/** two people holding hands, one big, one small, in one colour of chalk; its lower left corner at (x, y) */
function drawing(s: Shape, x: number, y: number, n: number): void {
  const c = plain(([[.5, .08, .05], [.05, .14, .4], [.05, .28, .1], [.55, .3, .03]] as const)[n % 4]!), w = .15, h = .2, lean = (hash2(n, 3) - .5) * .02; s.box([x, y, 0], [x + w, y + h, .003], { ...PAPER, tint: [.6, .57, .5] });
  for (const [a, tall] of [[.045, .15], [.105, .095]] as const) { s.box([x + a - .013, y + .02, .003], [x + a + .013, y + tall - .03, .0045], c); s.box([x + a - .012, y + tall - .028, .003], [x + a + .012, y + tall, .0045], c); } s.box([x + .05, y + .065 + lean, .003], [x + .105, y + .072 + lean, .0045], c);
}
/** a year on one sheet: two Sundays a month in red. Those gone are ticked, those to come are struck out with another pen */
function calendar(s: Shape): void {
  s.box([-.42, -.3, 0], [.42, .3, .006], PAPER); s.box([-.42, .3, 0], [.42, .34, .014], plain([.3, .04, .03]));
  for (let m = 0; m < 12; m++) { const x = -.38 + (m % 4) * .2, y = .1 - Math.floor(m / 4) * .19; for (let d = 0; d < 35; d++) { const a = x + (d % 7) * .024, b = y + .1 - Math.floor(d / 7) * .026, red = d % 7 === 6 && (d === 6 || d === 20); s.box([a, b, .006], [a + (red ? .021 : .014), b + (red ? .021 : .012), .0075], red ? plain([.6, .05, .03]) : plain([.12, .12, .13]));
    if (red) { if (m < 7) s.box([a + .004, b + .008, .0076], [a + .017, b + .012, .009], plain([.03, .03, .04])); else for (const k of [.004, .013]) s.box([a - .005, b + k, .0076], [a + .026, b + k + .004, .009], plain([.02, .08, .4])); } } }
}
/** a door leaf 0.9 m wide, hinged at x 0, along +x; a key in it, on +z */
export const leaf = (key: boolean) => (s: Shape): void => { const w = KEYED.half * 2 - .02; s.box([.01, .02, -.025], [w, HIGH - .02, .025], { scan: 'plain', tint: [.42, .39, .34], wet: .3 }, { bevel: .008 }); for (const [a, b] of [[.25, .95], [1.1, 1.85]] as const) for (const e of [-1, 1]) s.box([.14, a, e * .026 - .003], [w - .14, b, e * .026 + .003], { scan: 'plain', tint: [.36, .335, .29], wet: .3 }, { bevel: .003 }); for (const e of [-1, 1]) s.tube([[w - .07, 1.02, e * .025], [w - .07, 1.02, e * .075], [w - .19, 1.02, e * .075]], .011, BRASS, 7); if (key) { s.box([w - .085, .87, .025], [w - .055, .95, .031], BRASS); s.tube([[w - .07, .91, .02], [w - .07, .91, .07]], .006, INOX, 6); s.box([w - .074, .885, .07], [w - .066, .935, .1], INOX, { bevel: .003 }); } };
function living(s: Shape): void {
  const L = LIVING;
  // the kitchen: a counter and cupboards along the wall, one cup, a bowl for his breakfast put out already; and the year on the wall beside it
  s.box([-2.6, 0, -.85], [1.2, .86, -.27], PANEL, { bevel: .01 }); s.box([-2.64, .86, -.85], [1.24, .92, -.23], STONE, { bevel: .01 }); s.box([-2.6, 1.55, -.85], [1.2, 2.3, -.5], PANEL, { bevel: .01 }); for (let i = 0; i < 6; i++) { const x = -2.3 + i * .63; for (const [y, z] of [[.7, -.262], [1.64, -.49]] as const) s.box([x - .09, y, z], [x + .09, y + .012, z + .014], BRASS); }
  turned(s, [.5, .92, -.52], [[.04, 0], [.045, .008], [.08, .055], [.076, .055], [0, .018]], CHINA, 18); turned(s, [.78, .92, -.5], [[.03, 0], [.038, .09], [.034, .09], [0, .02]], CHINA, 14); s.at([-4.1, 1.5, -.845], 0, () => calendar(s));
  // the balcony's door behind him: evening glass between two curtains
  s.at([BALCONY.x, 0, L.z1 - .01], 180, () => { s.box([-.62, .05, 0], [.62, 2.2, .02], plain([.05, .06, .1], { wet: .9, glow: .06 })); for (const x of [-.66, 0, .62]) s.box([x, 0, 0], [x + .04, 2.24, .06], PANEL); s.box([-.66, 2.2, 0], [.66, 2.26, .07], PANEL); for (const e of [-1, 1]) cloth(s, (u, v) => [e * (.68 + u * .42), 2.4 - v * 2.36, .1 + Math.sin(u * 20) * .03], 12, 3, dyed([.36, .32, .25]), { wide: .42, tall: 2.36 }); });
  // the wall of light, and the low board under it
  const x = L.x0 + .02, n = 6, w = (LIGHT.z1 - LIGHT.z0) / n; for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { const z = LIGHT.z0 + i * w, y = .62 + k * .6, c = hash2(i, k + 5); s.box([x, y + .008, z + .008], [x + .03, y + .592, z + w - .008], plain([.4 + c * .35, .5 + c * .3, .62 + c * .2], { glow: .16 + c * .24 })); }
  s.box([x - .02, .56, LIGHT.z0 - .06], [x + .02, 2.5, LIGHT.z1 + .06], BLACK); s.box([L.x0, .08, LIGHT.z0], [-5.65, .4, LIGHT.z1], PANEL, { bevel: .012 });
  // the sofa, its back to him; a lamp at its end; the long rug under it
  const [a, b, , top, c, d] = SOFA, LINEN = dyed([.33, .3, .25]); s.box([a, .12, c + .2], [b - .24, .44, d - .2], LINEN, { bevel: .06 }); s.box([b - .26, .1, c], [b, top, d], LINEN, { bevel: .07 }); for (const [p, q] of [[c, c + .22], [d - .22, d]] as const) s.box([a, .1, p], [b, .62, q], LINEN, { bevel: .06 });
  s.box([-5.2, 0, -13], [-.6, .012, -7.2], dyed([.2, .16, .12])); s.tube([[-1.5, 0, -12.7], [-1.5, 1.5, -12.7]], .014, BRASS, 7); turned(s, [-1.5, 1.45, -12.7], [[.2, 0], [.13, .3], [0, .3]], plain([1, .78, .5], { glow: .5 }), 18);
  // the three places where the old floor shows through the carpet, and speaks
  for (const [px, pz, hx, hz] of RULES.boards) for (let i = 0; i < Math.round(hx / .2); i++) { const q = px - hx + i * .4; s.box([q + .008, 0, pz - hz], [q + .392, .012, pz + hz], BAD, { skip: 'y' }); }
  // pictures in thin frames along the way to her door, a table with a bowl for keys
  for (let i = 0; i < 4; i++) s.at([L.x1 - .01, 1.35, -7.2 - i * 2.1], -90, () => { s.box([-.45, -.3, 0], [.45, .5, .025], BLACK, { bevel: .005 }); s.box([-.41, -.26, .025], [.41, .46, .028], plain([.24 + hash2(i, 1) * .3, .26 + hash2(i, 2) * .2, .22 + hash2(i, 4) * .2])); });
  s.box([.4, 0, L.z0], [2, .8, L.z0 + .34], PANEL, { bevel: .01 }); turned(s, [1.2, .8, L.z0 + .17], [[.07, 0], [.15, .06], [.14, .06], [0, .015]], BRASS, 20);
  frame(s, KEYED.x, L.z0);
}
/** the frame round her door, on the side of the living room */
const frame = (s: Shape, x: number, z: number): void => { for (const e of [-1, 1]) s.box([x + e * (KEYED.half + .035) - .035, 0, z - T - .02], [x + e * (KEYED.half + .035) + .035, HIGH + .06, z + .02], PANEL); s.box([x - KEYED.half - .07, HIGH, z - T - .02], [x + KEYED.half + .07, HIGH + .07, z + .02], PANEL); };
/** two metres by three: a bed as narrow as a shelf, a mirror with one photograph tucked into it, forty drawings */
function hers(s: Shape): void {
  const { x0, x1, z0 } = HERS; s.box([x1 - .75, .2, z0], [x1, .34, z0 + 1.9], WOOD, { bevel: .01 }); s.box([x1 - .73, .34, z0 + .02], [x1 - .02, .47, z0 + 1.88], plain([.5, .49, .45]), { bevel: .04 }); s.box([x1 - .74, .44, z0 + .5], [x1 - .01, .5, z0 + 1.88], dyed([.16, .2, .26]), { bevel: .025 }); soft(s, [x1 - .38, .5, z0 + .24], [.5, .11, .3], plain([.52, .51, .47]), 4); for (const z of [.08, 1.8]) for (const x of [-.7, -.06]) s.box([x1 + x - .02, 0, z0 + z - .02], [x1 + x + .02, .2, z0 + z + .02], WOOD);
  // on the long wall over the bed four rows, and one round the mirror
  s.at([x1 - .012, 0, z0 + .4], -90, () => { for (let i = 0; i < 40; i++) { const k = i % 10, row = Math.floor(i / 10); drawing(s, .06 + k * .262 + hash2(i, 7) * .03 - .04, .98 + row * .29 + hash2(i, 8) * .03, i); } });
  s.at([x0 + 1.05, 1.42, z0 + .012], 0, () => { s.box([-.2, -.28, 0], [.2, .28, .02], WOOD, { bevel: .006 }); s.box([-.17, -.25, .02], [.17, .25, .022], plain([.2, .23, .25], { metal: 1, wet: 1 })); s.box([.09, -.24, .023], [.19, -.1, .026], plain([.6, .58, .52])); s.box([.1, -.225, .026], [.18, -.115, .027], plain([.12, .16, .15])); soft(s, [.14, -.155, .0265], [.034, .042, .006], plain([.42, .27, .18]), 2); s.box([.118, -.16, .0275], [.162, -.136, .031], plain([.02, .017, .016])); });
  s.box([x0 + .02, 0, z0 + .02], [x0 + .55, .7, z0 + .42], WOOD, { bevel: .01 }); s.tube([[(x0 + x1) / 2, 2.5, -18.2], [(x0 + x1) / 2, 2.24, -18.2]], .006, BLACK, 5); ball(s, [(x0 + x1) / 2, 2.2, -18.2], .05, plain([1, .84, .6], { glow: 1 }), 10);
}
/** only the fish are lit */
function nursery(s: Shape): void {
  const { x: tx, z: tz } = TANK, b = BED; s.box([tx - .6, 0, tz - .24], [tx + .6, .72, NURSERY.z1], dyed([.2, .24, .3]), { bevel: .012 }); s.box([tx - .56, .74, tz - .2], [tx + .56, 1.34, NURSERY.z1 - .02], plain([.05, .5, .55], { glow: .3, wet: .9 })); for (const y of [.72, 1.34]) s.box([tx - .58, y, tz - .22], [tx + .58, y + .04, NURSERY.z1], BLACK, { bevel: .006 });
  for (let i = 0; i < 7; i++) s.tube([[tx - .45 + i * .15, .76, tz - .204], [tx - .43 + i * .15 + hash2(i, 1) * .05, .95 + hash2(i, 2) * .22, tz - .204]], .009, plain([.03, .16, .06]), 5);
  // the bed of a child: rounded ends, and behind it a shelf where everything stands in a row
  for (const e of [-1, 1]) s.box([b.x - b.half, 0, b.z + e * b.long - .03], [b.x + b.half, e < 0 ? .86 : .62, b.z + e * b.long + .03], plain([.4, .44, .46], { wet: .3 }), { bevel: .025 }); for (const e of [-1, 1]) s.box([b.x + e * (b.half - .02) - .02, .22, b.z - b.long], [b.x + e * (b.half - .02) + .02, .36, b.z + b.long], plain([.4, .44, .46], { wet: .3 }), { bevel: .01 });
  s.box([b.x - b.half + .03, .3, b.z - b.long + .04], [b.x + b.half - .03, b.high, b.z + b.long - .04], plain([.46, .48, .5]), { bevel: .04 }); soft(s, [b.x, .5, b.z - .68], [.62, .12, .36], plain([.5, .52, .54]), 3);
  s.box([NURSERY.x1 - .32, 0, -20.6], [NURSERY.x1, .9, -19.2], plain([.36, .4, .43]), { bevel: .012 }); for (let i = 0; i < 9; i++) s.box([NURSERY.x1 - .24, .9, -20.5 + i * .14], [NURSERY.x1 - .12, .98 + (i % 3) * .035, -20.41 + i * .14], dyed(([[.4, .1, .06], [.07, .2, .34], [.42, .3, .07]] as const)[i % 3]!), { bevel: .01 });
}
const HOT: Paint = plain([.9, .97, 1], { glow: .9 }), MACHINE: Paint = plain([.44, .46, .46], { wet: .6, grime: .25 });
/** one floor down: white, hot, two rows of machines, and the goods lift at the end */
function laundry(s: Shape): void {
  const y = DOWN; for (const z of [-3, -7.4, -11.4, -15.6]) for (const x of [-2.6, 2.6]) { s.box([x - .8, y + 3.32, z - .08], [x + .8, y + 3.4, z + .08], INOX); s.tube([[x - .75, y + 3.28, z], [x + .75, y + 3.28, z]], .026, HOT, 6, true); }
  for (const e of [-1, 1]) for (let i = 0; i < 9; i++) { const z = -5.5 + .62 - i * 1.32, x = e * 5.5; s.box([x - .5, y, z - .62], [x + .5, y + 1.2, z + .62], MACHINE, { bevel: .02 }); s.at([e * 5, y + .62, z], -e * 90, () => { turned(s, [0, 0, 0], [[.3, 0], [.3, .03], [.25, .04], [.24, .01], [0, -.06]], INOX, 20); }); s.box([e * 5 - .012, y + 1.02, z - .5], [e * 5 + .012, y + 1.13, z + .5], BLACK); }
  for (const z of LINES) for (const q of [-.03, .03]) s.box([-5.9, y + 2.72, z + q - .006], [5.9, y + 2.732, z + q + .006], INOX, { skip: 'xX' });
  s.box([2.6, y, -2.1], [3.6, y + .72, -1.3], dyed([.34, .33, .3]), { bevel: .05 }); soft(s, [3.1, y + .78, -1.7], [.9, .3, .7], plain([.62, .64, .65]), 6);
  // the lift: its doorway, a lamp, the handle on its wall
  for (const e of [-1, 1]) s.box([e * (CAR.half + .05) - .05, y, LAUNDRY.z0 - .02], [e * (CAR.half + .05) + .05, y + CAR.high + .08, LAUNDRY.z0 + .03], INOX); s.box([-CAR.half - .1, y + CAR.high, LAUNDRY.z0 - .02], [CAR.half + .1, y + CAR.high + .1, LAUNDRY.z0 + .03], INOX); s.box([-.24, y + CAR.high - .03, -19.5], [.24, y + CAR.high, -19.1], plain([1, .82, .55], { glow: .8 }));
  s.box([CAR.half - .1, y + 1, -18.75], [CAR.half, y + 1.3, -18.5], BLACK, { bevel: .01 }); s.tube([[CAR.half - .1, y + 1.15, -18.62], [CAR.half - .2, y + 1.32, -18.62]], .014, BRASS, 7); ball(s, [CAR.half - .2, y + 1.34, -18.62], .028, plain([.5, .04, .03]), 9);
}
export function rooms(s: Shape): void { for (const [x0, x1, y0, y1, z0, z1, paint] of boxes()) s.box([x0, y0, z0], [x1, y1, z1], paint ?? WALL); living(s); hers(s); nursery(s); laundry(s); }

// ---------------------------------------------------------------- what moves, each round its own zero
/** a sheet on its line: 1.9 m wide, down to the knee */
export const sheet = (s: Shape): void => cloth(s, (u, v) => [-.95 + u * 1.9, -v * 2.05, Math.sin(u * 13 + 1) * .035 * (.3 + v)], 16, 4, plain([.72, .76, .78], { glow: .05 }), { wide: 1.9, tall: 2.05 });
/** the lift's grille: bars that cross */
export const grille = (s: Shape): void => { const w = CAR.half * 2, n = 9; for (let i = 0; i < n; i++) { const a = -CAR.half + i * w / n, b = a + w / n; for (let k = 0; k < 4; k++) { const y = .1 + k * .6; s.tube([[a, y, 0], [b, y + .6, 0]], .009, INOX, 4); s.tube([[b, y, .012], [a, y + .6, .012]], .009, INOX, 4); } s.box([a - .01, .05, -.012], [a + .01, CAR.high - .02, .012], INOX, { skip: 'yY' }); } };
/** The goods lift as it goes down past everybody he has woken (the laundry isn't drawn then): the car with a hole in its roof, and the well round it, as high as twelve floors */
export const FLOOR_HIGH = 2.6, WELL = { x: 1.42, z0: -20.75, z1: -17.62, up: 31 } as const;
export const well = (s: Shape): void => {
  const y = DOWN, { half: h, high, z0, z1 } = CAR, SIDE = plain([.2, .21, .2], { metal: .5, grime: .5, wet: .4 }), ROOF = plain([.16, .16, .155], { metal: .4, grime: .5 }), ROCK: Paint = { scan: 'concrete-plain', tint: [.5, .5, .48], grime: .6, wet: .3 };
  s.box([-h, y - .2, z0], [h, y, z1], plain([.12, .12, .115], { metal: .6, grime: .6 })); s.box([-h, y, z0 - .06], [h, y + high, z0], SIDE); for (const e of [-1, 1]) { s.box([e > 0 ? h : -h - .06, y, z0 - .06], [e > 0 ? h + .06 : -h, y + high, z1], SIDE); for (const z of [-19.8, -19.1, -18.4]) s.box([e > 0 ? h - .03 : -h, y, z - .025], [e > 0 ? h : -h + .03, y + high, z + .025], ROOF); }
  // the roof: a rim round the hole, and the beam the ropes hang from
  s.box([-h, y + high, z0], [h, y + high + .07, -19.75], ROOF); for (const e of [-1, 1]) s.box([e > 0 ? .86 : -h, y + high, -19.75], [e > 0 ? h : -.86, y + high + .07, z1], ROOF); s.box([-h - .06, y + high + .3, -19.95], [h + .06, y + high + .46, -19.8], SIDE); for (const x of [-.12, .12]) s.tube([[x, y + high + .4, -19.88], [x, y + WELL.up, -19.88]], .014, INOX, 5);
  const { x, z0: a, z1: b, up } = WELL; s.box([-x - .1, y - 3, b], [x + .1, y + up, b + .1], ROCK, { skip: 'yY' }); s.box([-x - .1, y - 3, a - .1], [x + .1, y + up, a], ROCK, { skip: 'yY' }); for (const e of [-1, 1]) { s.box([e > 0 ? x : -x - .1, y - 3, a], [e > 0 ? x + .1 : -x, y + up, b], ROCK, { skip: 'yY' }); s.box([e * (x - .05) - .05, y - 3, -19.2], [e * (x - .05) + .05, y + up, -19.08], INOX, { skip: 'yY' }); }
};
/** one landing of it, going by: the slab's edge, two doors with a pane each; `lit`: somebody up there has put the light on */
export const landing = (lit: boolean) => (s: Shape): void => {
  const E = plain([.1, .1, .095], { grime: .6 }), D = plain([.13, .15, .14], { metal: .5, grime: .4, wet: .3 }), P = lit ? plain([1, .72, .4], { glow: .85 }) : plain([.012, .014, .018], { wet: 1 }), w = CAR.half; s.box([-w, 0, -.09], [w, .24, .02], E); s.box([-w, 2.34, -.05], [w, 2.44, .02], E); for (const e of [-1, 1]) s.box([e > 0 ? w - .1 : -w, .24, -.05], [e > 0 ? w : -w + .1, 2.34, .02], E);
  for (const e of [-1, 1]) { const a = e > 0 ? .02 : -w + .1, b = e > 0 ? w - .1 : -.02; s.box([a, .24, -.02], [b, 2.34, .01], D); s.box([a + .13, .52, -.03], [b - .13, 2.12, -.018], P); for (let k = 1; k < 4; k++) s.box([a + .13, .52 + k * .4 - .012, -.036], [b - .13, .52 + k * .4 + .012, -.03], D); }
  if (lit) s.box([-.95, 2.35, -.07], [.95, 2.41, -.05], plain([1, .84, .6], { glow: 1 }));
};
const SKIN: Paint = plain([.44, .29, .2], { wet: .2 }), HAIRB: Paint = plain([.02, .017, .016]), BLANKET: Paint = dyed([.1, .2, .3]);
/** Yat asleep, sideways; `out`: one foot out from under the blanket */
export const asleep = (out: boolean) => (s: Shape): void => {
  const y = BED.high; soft(s, [.03, y + .13, -.63], [.19, .19, .22], SKIN, 2); soft(s, [.0, y + .16, -.68], [.22, .2, .2], HAIRB, 3); soft(s, [.02, y + .06, -.28], [.4, .24, .56], BLANKET, 5); soft(s, [-.06, y + .05, .18], [.48, .2, .62], BLANKET, 6); s.box([-.5, y - .1, -.42], [.5, y + .07, .86], BLANKET, { bevel: .035 });
  if (out) { s.tube([[.2, y + .08, .3], [.46, y + .09, .36]], .042, SKIN, 8, true); soft(s, [.55, y + .1, .38], [.2, .075, .08], SKIN, 9); }
};
/** the bed when he has got up: the blanket thrown back */
export const left = (s: Shape): void => { soft(s, [-.16, BED.high + .06, .1], [.62, .2, 1.1], BLANKET, 8); };
/** a strap that sticks out from under the bed */
export const strap = (s: Shape): void => s.tube([[-.2, .03, 0], [-.02, .02, .03], [.1, .016, .09], [.05, .016, .17], [-.12, .025, .15], [-.22, .035, .12]], .013, dyed([.3, .1, .05]), 5);
const slipper = (s: Shape, x: number, y: number, z: number, turn: number): void => s.at([x, y, z], turn, () => { s.box([-.045, 0, -.125], [.045, .018, .125], plain([.05, .04, .035]), { bevel: .008 }); soft(s, [0, .018, .045], [.095, .07, .14], dyed([.42, .12, .16]), 3); });
/** the bag pulled out and open: pyjamas, a toothbrush, half a packet of biscuits, a pair of slippers, a woman's. The strap points to the bed */
export const bag = (s: Shape): void => {
  const c = dyed([.3, .1, .05], { grime: .2 }), stripe = dyed([.12, .22, .36]); s.box([-.2, 0, -.13], [.2, .05, .13], c, { bevel: .02 }); for (const e of [-1, 1]) { s.box([e * .19 - .015, 0, -.13], [e * .19 + .015, .2, .13], c, { bevel: .01 }); s.box([-.2, 0, e * .12 - .012], [.2, .2, e * .12 + .012], c, { bevel: .01 }); }
  s.box([-.16, .1, -.1], [.02, .19, .1], plain([.5, .53, .56]), { bevel: .025 }); for (let i = 0; i < 4; i++) s.box([-.14 + i * .045, .188, -.095], [-.125 + i * .045, .193, .095], stripe); s.tube([[.05, .2, -.09], [.07, .2, .08]], .006, plain([.05, .3, .5]), 6); s.box([.062, .2, .06], [.08, .215, .1], CHINA); s.box([.09, .1, -.09], [.16, .2, .02], plain([.55, .32, .05]), { bevel: .008 });
  slipper(s, .05, .012, .24, 80); slipper(s, .1, .012, .37, 96); strap(s);
};
/** hers, on his feet: the origin is one heel */
export const slippers = (s: Shape): void => { slipper(s, -.07, 0, .06, 5); slipper(s, .09, 0, .06, -7); };
/** the small bag shut, as he carries it out on to the step */
export const shutBag = (s: Shape): void => { const c = dyed([.3, .1, .05], { grime: .2 }); s.box([-.2, 0, -.12], [.2, .24, .12], c, { bevel: .05 }); s.tube([[-.13, .23, 0], [-.08, .36, 0], [.08, .36, 0], [.13, .23, 0]], .013, c, 6); };
/** her shoes, held by their heels */
export const shoes = (s: Shape): void => { for (const x of [-.045, .045]) { s.box([x - .036, -.2, -.05], [x + .036, 0, -.03], plain([.02, .018, .018]), { bevel: .008 }); soft(s, [x, -.13, -.015], [.075, .15, .07], plain([.02, .018, .018], { wet: .5 }), 2); } };
/** her small window before the tower's own: she stands behind it from the chest up. Along x, the way out is +z, the sill at 0; `open` a hand's width, to its catch */
export const smallWindow = (s: Shape): void => {
  const W = plain([.5, .49, .45], { wet: .3 }), CURTAIN = dyed([.4, .36, .28]); s.box([-.62, -1.15, -.02], [.62, 0, .02], WALL); s.box([-.66, -.03, -.03], [.66, .03, .13], W, { bevel: .01 }); for (const x of [-.62, .57]) s.box([x, 0, -.03], [x + .05, 1.05, .05], W); s.box([-.62, 1.02, -.03], [.62, 1.07, .05], W); s.quad([-.6, 0, -.3], [.6, 0, -.3], [.6, 1.05, -.3], [-.6, 1.05, -.3], plain([.7, .5, .3], { glow: .12 }));
  s.at([.57, 0, .03], -14, () => { for (const x of [-.56, -.03]) s.box([x, .03, 0], [x + .03, 1.02, .025], W); for (const y of [.03, .99]) s.box([-.56, y, 0], [0, y + .03, .025], W); }); s.tube([[.02, .06, .02], [.03, .05, .15]], .006, BRASS, 6); cloth(s, (u, v) => [-.58 + u * .3, 1.02 - v * 1, -.05 + Math.sin(u * 22) * .015], 8, 2, CURTAIN, { wide: .3, tall: 1 });
};
/** the kitchen's door on to the cradle, standing open a hand's width; along x, the way out is +z */
export const balconyDoor = (s: Shape): void => { const W = plain([.5, .49, .45], { wet: .3 }); s.box([-.6, 0, -.04], [.6, 2.2, -.02], plain([.06, .05, .04])); for (const x of [-.62, .56]) s.box([x, 0, -.04], [x + .06, 2.24, .06], W); s.box([-.62, 2.2, -.04], [.62, 2.26, .06], W); s.at([-.56, 0, .03], -20, () => { s.box([.06, .3, 0], [1.02, 2.1, .012], plain([.09, .11, .15], { wet: 1, metal: .2 })); for (const x of [0, 1.02]) s.box([x, .02, -.01], [x + .07, 2.18, .03], W); for (const y of [.02, 2.1]) s.box([0, y, -.01], [1.09, y + (y > 1 ? .08 : .28), .03], W); }); };

// What only the chess yard has: the board in the ground with its river, the frame of masts and wires over it, the players' high seats, the steps for those who watch, the stone tables and the mender's rack.
// The lanterns themselves move: play.ts.
import type { Solid } from '../../core/place';
import type { Block } from '../../look/kit/block';
import { line } from '../../look/green/washing';
import { lantern } from '../../look/parts/parts';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { plain, turned, wire } from '../../look/things/make';
import { SIGN, drum, written } from './lanterns';
import { BOARD, MASTS, RACK, SEATS, STEPS, TABLES, UP, WIRES, Y, point } from './where';

const POLE: Paint = { scan: 'wood-dark', tint: [1.05, .5, .34], grime: .4, wet: .35 }, WOOD: Paint = { scan: 'wood-planks', tint: [1.1, .82, .54], grime: .4, wet: .3 }, INK = plain([.07, .014, .01], { wet: .3, grime: .1 }), DECK = (v: number): Paint => plain([.62 * v, .43 * v, .22 * v], { grime: .35, wet: .35 }), WHITE = plain([.8, .84, .84], { grime: .15 }), RIVER = plain([.02, .13, .22], { wet: 1 }), STONE: Paint = { scan: 'concrete-stained', tint: [.95, .92, .86], grime: .5, wet: .4 }, IRON = plain([.05, .055, .06], { wet: .5, metal: .4 }), CREAM = plain([.8, .7, .5]), WARM = [1, .5, .18] as const, COOL = [.42, .72, 1] as const;
const LOW = Y + .03, LINE = Y + .045;
/** flat on the ground, from x to x and z to z */
const flat = (s: Shape, x0: number, z0: number, x1: number, z1: number, y: number, paint: Paint): void => { s.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], paint, { normal: [0, 1, 0], uv: [[x0, z1], [x1, z1], [x1, z0], [x0, z0]] }); };
const ribbon = (s: Shape, a: readonly [number, number], b: readonly [number, number], wide: number, y: number, paint: Paint): void => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / d * wide / 2, nz = (b[0] - a[0]) / d * wide / 2; s.quad([a[0] + nx, y, a[1] + nz], [b[0] + nx, y, b[1] + nz], [b[0] - nx, y, b[1] - nz], [a[0] - nx, y, a[1] - nz], paint, { normal: [0, 1, 0] }); };

function board(s: Shape): void {
  const { step } = BOARD, [x0, z0] = point(0, 0), [x1, z1] = point(8, 9), m = .85, far = x1 + m, near = x0 - m, south = z0 + m, north = z1 - m, bank = point(0, 4)[1], over = point(0, 5)[1];
  // boards of worn wood let into the paving, and across them, between the two halves, the river
  const n = 24, w = (south - north) / n; for (let i = 0; i < n; i++) { const a = north + i * w, v = .84 + ((i * 7) % 5) * .07; flat(s, near, a + .012, far, a + w - .012, LOW, DECK(v)); } flat(s, near, north, far, south, LOW - .006, INK);
  flat(s, near, over + .06, far, bank - .06, LINE - .006, RIVER); for (const z of [over + .06, bank - .06]) ribbon(s, [near, z], [far, z], .09, LINE + .002, INK);
  for (let k = 0; k < 4; k++) { const z = over + .32 + k * (step - .64) / 3; for (let x = near + .3 + (k % 2) * .5; x < far - .5; x += 1.02) if ((Math.round(x * 3) + k) % 4) ribbon(s, [x, z], [x + .42, z + .05], .03, LINE, WHITE); }
  for (const [sign, f] of [['楚', 1.4], ['河', 2.8], ['漢', 5.2], ['界', 6.6]] as const) { const [x, z] = point(f, 4.5), big = 1.28; written(s, sign, .085, WHITE, (u, v) => [x + (u - .5) * big, LINE + .008, z - (v - .5) * big], () => [0, 1, 0]); }
  for (let r = 0; r < 10; r++) ribbon(s, point(0, r), point(8, r), .085, LINE, INK); for (let f = 0; f < 9; f++) if (f === 0 || f === 8) ribbon(s, point(f, 0), point(f, 9), .085, LINE, INK); else for (const [a, b] of [[0, 4], [5, 9]] as const) ribbon(s, point(f, a), point(f, b), .085, LINE, INK);
  for (const r of [0, 7]) { ribbon(s, point(3, r), point(5, r + 2), .07, LINE, INK); ribbon(s, point(5, r), point(3, r + 2), .07, LINE, INK); }
  for (const [a, b] of [[[near, north], [far, north]], [[near, south], [far, south]], [[near, north], [near, south]], [[far, north], [far, south]]] as const) ribbon(s, a, b, .16, LINE + .002, INK);
  // where cannons and soldiers begin, four small angles round the point
  for (const [f, r] of [[1, 2], [7, 2], [1, 7], [7, 7], ...[0, 2, 4, 6, 8].flatMap((q) => [[q, 3], [q, 6]] as const)] as const) { const [x, z] = point(f, r); for (const i of [-1, 1]) for (const j of [-1, 1]) if ((f > 0 || i > 0) && (f < 8 || i < 0)) { ribbon(s, [x + i * .12, z + j * .12], [x + i * .34, z + j * .12], .035, LINE, INK); ribbon(s, [x + i * .12, z + j * .12], [x + i * .12, z + j * .34], .035, LINE, INK); } }
}
function frame(s: Shape): void {
  const T = Y + WIRES, [a, b, c, d] = MASTS; for (const [x, z] of MASTS) { s.box([x - .32, Y, z - .32], [x + .32, Y + .3, z + .32], STONE, { bevel: .04 }); s.tube([[x, Y + .2, z], [x, T + .55, z]], .13, POLE, 10, true); s.tube([[x, T + .45, z], [x, T + .7, z]], .17, IRON, 8, true); }
  for (const [p, q] of [[a, b], [c, d], [a, c], [b, d]] as const) s.tube([[p[0], T + .28, p[1]], [q[0], T + .28, q[1]]], .075, POLE, 8);
  for (let f = 0; f < 9; f++) { const [x] = point(f, 0); wire(s, [x, T, a[1]], [x, T, c[1]], .05, .011, IRON, 5); } for (let r = 0; r < 10; r++) { const [, z] = point(0, r); wire(s, [a[0], T + .03, z], [b[0], T + .03, z], .05, .011, IRON, 5); }
  // the two racks at the sides, where what is taken hangs
  for (const f of [-1.2, 9.2]) { const [x] = point(f, 0); s.tube([[x, T, a[1]], [x, T, c[1]]], .05, POLE, 7, true); for (const z of [a[1], c[1]]) s.tube([[x, T, z], [f < 0 ? a[0] : b[0], T + .28, z]], .04, POLE, 6); }
}
/** a seat on four long legs with rungs to climb, and a lantern of its own colour */
function high(s: Shape, k: number): void {
  const [x, z, turn] = SEATS[k]!; s.at([x, Y, z], turn, () => {
    for (const i of [-1, 1]) for (const j of [-1, 1]) s.tube([[i * .4, 0, j * .36], [i * .3, UP, j * .27]], .04, POLE, 7, true); for (let q = 0; q < 5; q++) s.tube([[-.37 + q * .012, .35 + q * .4, -.34], [.37 - q * .012, .35 + q * .4, -.34]], .024, POLE, 6); for (const i of [-1, 1]) s.tube([[i * .37, .5, -.33], [i * .37, .5, .33]], .022, POLE, 5);
    s.box([-.36, UP, -.32], [.36, UP + .05, .32], WOOD, { bevel: .012 }); for (const i of [-1, 1]) s.tube([[i * .3, UP, -.28], [i * .3, UP + .85, -.34]], .028, POLE, 6, true); for (const y of [.45, .8]) s.tube([[-.31, UP + y, -.31], [.31, UP + y, -.31]], .026, POLE, 6, true); s.box([-.34, UP - .52, .3], [.34, UP - .47, .55], WOOD);
    s.tube([[.3, UP + .85, -.34], [.62, UP + 1.25, -.2], [.62, UP + 1.18, -.1]], .016, IRON, 5); s.at([.62, UP + .86, -.1], 0, () => { lantern(s, { size: .2, colour: k ? [.35, .7, 1] : [1, .36, .1] }); });
  });
}
function steps(s: Shape): void { const { x, z0, z1, high: h, deep, many } = STEPS; for (let k = 0; k < many; k++) { const a = x + k * deep, y = Y + (k + 1) * h; s.box([a, y - .06, z0], [a + deep, y, z1], WOOD, { bevel: .012 }); for (const z of [z0 + .1, (z0 + z1) / 2, z1 - .1]) s.box([a + .04, Y, z - .05], [a + .14, y - .06, z + .05], POLE); s.box([a + .02, Y, z0], [a + .05, y - .08, z1], { ...WOOD, tint: [.5, .36, .24] }); } }
function table(s: Shape, x: number, z: number, turn: number, k: number): void {
  s.at([x, Y, z], turn, () => {
    turned(s, [0, 0, 0], [[.3, 0], [.3, .05], [.13, .12], [.12, .62], [.46, .68], [.5, .7], [.5, .75], [0, .752]], STONE, 16); for (const side of [-1, 1]) turned(s, [0, 0, side * .92], [[.17, 0], [.2, .12], [.2, .34], [.17, .44], [0, .445]], STONE, 12);
    const h = .755, c = .066, p = (f: number, r: number): V3 => [(f - 4) * c, h, (4.5 - r) * c]; s.box([-.31, .752, -.34], [.31, h, .34], CREAM); for (let f = 0; f < 9; f++) s.box([(f - 4) * c - .002, h, -4.5 * c], [(f - 4) * c + .002, h + .0015, 4.5 * c], INK, { skip: 'Y' }); for (let r = 0; r < 10; r++) s.box([-4 * c, h, (4.5 - r) * c - .002], [4 * c, h + .0015, (4.5 - r) * c + .002], INK, { skip: 'Y' });
    for (let i = 0; i < 17; i++) { const f = (i * 5 + k * 2) % 9, r = (i * 7 + k * 3) % 10, [u, , w] = p(f, r); s.tube([[u, h, w], [u, h + .02, w]], .026, i % 2 ? plain([.62, .2, .08]) : plain([.62, .55, .4]), 9, true); }
  });
}
function mender(s: Shape): void {
  const { x0, x1, z } = RACK; for (const x of [x0, x1]) for (const k of [-1, 1]) s.tube([[x, Y, z + k * .5], [x, Y + 2.5, z]], .035, POLE, 6, true); s.tube([[x0 - .2, Y + 2.46, z], [x1 + .2, Y + 2.46, z]], .035, POLE, 6, true);
  for (const [i, kind] of ['p', 'C', 'h', 'P'].entries()) s.at([x0 + .62 + i * (x1 - x0 - 1.24) / 3, Y + 1.5 - (i % 2) * .16, z], 180 + (i * 37) % 30 - 15, () => { drum(s, kind, false, .95 + (i % 2) * .16); });
}
/** on the bare house beside the lane somebody has painted the pieces, as large as a door: the two generals towards the square, and in the court two of the south's */
const RED = plain([.42, .03, .015], { grime: .45 }), BLUE = plain([.02, .09, .26], { grime: .45 }), CHALK = plain([.74, .62, .42], { grime: .55 });
export const PAINTED = [['K', 66.88, -23.3, 1.15, -72], ['k', 67.72, -20.7, 1.15, -72], ['R', 68.6, -26.62, .92, -162], ['H', 70.7, -27.3, .92, -162]] as const;
function painted(s: Shape): void {
  for (const [kind, x, z, r, turn] of PAINTED) s.at([x, Y + (r > 1 ? 1.6 : 1.8), z], turn, () => { const n = 28, ink = kind < 'a' ? RED : BLUE, p = (i: number, q: number, out: number): V3 => { const a = i / n * Math.PI * 2; return [Math.sin(a) * q, Math.cos(a) * q, out]; }; for (let i = 0; i < n; i++) for (const [q0, q1, out, paint] of [[.02, r, .05, CHALK], [r * .84, r * .92, .06, ink]] as const) s.quad(p(i, q0, out), p(i + 1, q0, out), p(i + 1, q1, out), p(i, q1, out), paint, { normal: [0, 0, 1] }); written(s, SIGN[kind]!, .085, ink, (u, v) => [(u - .5) * r * 1.3, (v - .5) * r * 1.3, .07], () => [0, 0, 1]); });
}
export function made(b: Block): void {
  const s = b.walls; painted(s); line(b.washing, s, [59.1, Y + 5.2, -34.4], [66.7, Y + 4.1, -26.2], { seed: 31, near: 0 });
  const n = s.lamps.length; board(s); frame(s); high(s, 0); high(s, 1); steps(s); for (const [i, [x, z, turn]] of TABLES.entries()) table(s, x, z, turn, i); mender(s); s.lamps.length = n;
  // under the lanterns the board lies half in warm light and half in cool; they are too many to be lamps themselves
  for (const f of [1.6, 6.4]) { for (const [r, colour] of [[1.6, WARM], [7.4, COOL]] as const) { const [x, z] = point(f, r); s.lamp({ at: [x, Y + 3, z], colour, power: 34, reach: 9, kind: 'lamp' }); } }
  for (const [x, z] of TABLES) s.lamp({ at: [x + .3, Y + 2.3, z], colour: WARM, power: 11, reach: 4.5, kind: 'lamp' });
}
export function also(): Solid[] {
  const wall = (x: number, z: number, hx: number, hz: number, y0: number, y1: number): Solid => ({ tone: 'wall', x, y: Y + (y0 + y1) / 2, z, hx, hy: (y1 - y0) / 2, hz }), { x, z0, z1, high: h, deep, many } = STEPS;
  return [...MASTS.flatMap(([a, b]) => [wall(a, b, .32, .32, 0, .3), wall(a, b, .13, .13, .3, WIRES)]), ...SEATS.map(([a, b]) => wall(a, b, .4, .36, 0, UP)), ...Array.from({ length: many }, (_, k): Solid => ({ ...wall(x + (k + .5) * deep, (z0 + z1) / 2, deep / 2, (z1 - z0) / 2, 0, (k + 1) * h), floor: 'wood' })),
    ...TABLES.map(([a, b]) => wall(a, b, .42, .42, 0, .75)), wall((RACK.x0 + RACK.x1) / 2, RACK.z, (RACK.x1 - RACK.x0) / 2 + .1, .3, 0, 2.4)];
}

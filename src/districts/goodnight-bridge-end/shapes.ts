// The shapes of the eastern end: all of it stands still, so that a worker can draw it (src/zone/city/shapes.ts).
import type { Block } from '../../look/kit/block';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { facade } from '../../look/street/dress';
import { streetShapes } from '../../look/street/look';
import { p, painted, plain } from '../../look/things/make';
import type { Shapes } from '../../zone/city/shapes';
import { bars, plates, rail, railings } from '../goodnight-bridge/deck';
import { gateGreens, gateHouse } from '../goodnight-bridge/gate';
import { handStops } from '../goodnight-bridge/hands';
import { GATES } from '../goodnight-bridge/high';
import { backs } from '../goodnight-bridge/west';
import { DECK, MID } from '../goodnight-bridge/where';
import { yardLamp } from '../station-road/along';
import { walls, wallSolids } from '../station-road/walls';
import { cords } from '../west-market/dressing';
import { BOARD, BOARDS, NET, NETS, PLAN, POLES, SEAT, SEATS, SILLS, solidsOf, TREADS, WALLS } from './plan';
import { PUT } from './props';
import { ANNEX, COURT, deck, ENDS, type Flat, FROM, HOMES, LANTERNS, LOW, OVER, RAILS, rock, STILE, TO, west } from './where';

/** the height that ../station-road/walls.ts draws at */ const THEIRS = 250.1;
const BLUE: Paint = p('wood-planks', [.3, .46, .62], { grime: .6, wet: .35 }), PLANK: Paint = p('wood-planks', [.95, .7, .46], { grime: .65, wet: .3 }), OLD: Paint = p('wood-planks', [.62, .5, .38], { grime: .8, wet: .4 }), IRON = painted([.05, .13, .1], { wet: .5, grime: .6 }), WIRE: Paint = p('metal-flaking', [.62, .64, .62], { wet: .3, grime: .5 }), WHITE = plain([.5, .5, .47], { wet: .4, grime: .5 }), RED: Paint = p('wood-planks', [.7, .12, .07], { grime: .5, wet: .3 }), STONE: Paint = p('concrete-stained', [.8, .77, .7], { grime: .9, wet: .5 }), DARK: Paint = p('metal-sheet', [.5, .52, .52], { wet: .55, grime: .7 });
const by = (id: string) => HOMES.find((h) => h.id === id)!;
/** walls that no neighbour covers */
function sides(b: Block): void {
  const wall = (id: string, east: boolean, from: number, seed: number): void => { const h = by(id), a = MID + h.side * h.from, c = MID + h.side * h.to, lo = Math.min(a, c), hi = Math.max(a, c), x = east ? h.x1 + .02 : h.x0 - .02; facade(b, { left: [x, east ? hi : lo], right: [x, east ? lo : hi], from, top: h.top, seed, reach: .3, bare: true }); };
  for (const [id, east, seed] of [['end s1', true, 741], ['end s2', false, 743], ['end s2', true, 745], ['end s3', false, 747], ['end s3', true, 749], ['end n1', false, 751], ['end n3', true, 753], ['end n4', false, 755], ['end n4', true, 757]] as const) wall(id, east, DECK + .1, seed);
  wall('end n2', false, by('end n1').top, 759); wall('end n2', true, by('end n3').top, 761);
}
/** the square of lanterns: poles on feet of stone, cords from each to all its neighbours and to the railings */
function lanterns(b: Block): void {
  const s = b.walls, cord = cords(s), { xs, qs, high } = LANTERNS, y = DECK + high;
  for (const [x, z] of POLES) { s.box([x - .2, DECK, z - .2], [x + .2, DECK + .34, z + .2], STONE, { bevel: .04 }); s.tube([[x, DECK + .3, z], [x, y + .25, z]], .055, RED, 8, true); for (const h of [1.2, 3.4]) s.tube([[x, DECK + h, z], [x, DECK + h + .1, z]], .075, WHITE, 8); }
  xs.forEach((x, i) => { const next = xs[i + 1]; cord([x, y, MID + qs[0]], [x, y, MID + qs[1]], 7, .75, i % 2 ? 7 : 3); for (const q of qs) { if (next) cord([x, y, MID + q], [next, y, MID + q], 4, .5, 4); s.tube([[x, y, MID + q], [x, DECK + 1.16, MID + Math.sign(q) * 9.8]], .009, IRON, 4); } });
  // the makers' own, still dark, on a line over their table
  cord([149, DECK + 3.4, MID - 9.4], [xs[0], y - .9, MID + qs[0]], 5, .3, 5);
  cord([143.6, DECK + 5.4, MID + 3.4], [xs[0], y, MID + qs[1]], 5, .5, 5);
  for (const [x, q] of SEATS) b.at([x, DECK, MID + q], 90, () => { const { long: l, half: h, high: up } = SEAT; s.box([-l, up - .06, -h], [l, up, h], PLANK, { bevel: .012 }); for (const e of [-1, 1]) s.box([e * (l - .3) - .07, 0, -h + .03], [e * (l - .3) + .07, up - .06, h - .03], RED, { bevel: .012 }); });
}
/** between two places: boards with a kick strip below and a rail on top */
function boards(s: Shape, [ax, az]: Flat, [bx, bz]: Flat): void {
  const long = Math.hypot(bx - ax, bz - az), y = COURT.y; s.at([ax, y, az], Math.atan2(-(bz - az), bx - ax) * 180 / Math.PI, () => {
    s.box([0, -.42, -.06], [long, .3, .06], RED, { skip: 'y' }); s.box([0, .3, -.045], [long, BOARD - .06, .045], WHITE); s.box([0, BOARD - .06, -.08], [long, BOARD, .08], BLUE, { bevel: .012 });
    const n = Math.max(1, Math.round(long / 2)); for (let i = 0; i <= n; i++) s.box([long * i / n - .05, -.42, -.11], [long * i / n + .05, BOARD - .04, .11], IRON, { bevel: .01 }); });
}
/** and the net over them, up to the city's four posts */
function net(s: Shape, [ax, az]: Flat, [bx, bz]: Flat): void {
  const long = Math.hypot(bx - ax, bz - az), low = COURT.y + BOARD, at = (t: number, y: number): V3 => [ax + (bx - ax) * t, y, az + (bz - az) * t], n = Math.max(1, Math.round(long / 4));
  for (let i = 0; i <= n; i++) s.tube([at(i / n, COURT.y - .4), at(i / n, NET)], .04, IRON, 6, true); for (const y of [low + .06, NET]) s.tube([at(0, y), at(1, y)], .026, IRON, 5);
  for (let y = low + .4; y < NET - .1; y += .36) s.tube([at(0, y), at(1, y)], .007, WIRE, 3); const m = Math.round(long / .36); for (let i = 1; i < m; i++) s.tube([at(i / m, low), at(i / m, NET)], .007, WIRE, 3);
}
/** the stile over the pipe: strings, treads, and a handrail that leans outward on both sides of the top */
function stile(s: Shape): void {
  const { half, top, flat, steps, tread } = STILE, y0 = COURT.y; s.at([STILE.x, 0, STILE.z], STILE.turn, () => {
    for (let b = -flat, i = 0; b < flat - .05; b += .238, i++) s.box([-half, top - .05, b], [half, top - (i % 2) * .004, b + .225], i % 3 ? PLANK : OLD, { bevel: .008 });
    for (const { b0, b1, y } of TREADS) s.box([-half, y - .05, b0 + .005], [half, y, b1 - .005], (b0 * 10 | 0) % 2 ? PLANK : OLD, { bevel: .01 });
    const far = flat + steps * tread; for (const a of [-half + .08, half - .08]) { for (const k of [-1, 1]) { s.tube([[a, top - .16, k * flat], [a, y0 + .06, k * far]], .055, RED, 6, true); s.tube([[a, y0, k * (flat - .08)], [a, top - .06, k * (flat - .08)]], .055, RED, 6); } s.tube([[a, top - .11, -flat], [a, top - .11, flat]], .055, RED, 6); }
    for (const a of [-half - .03, half + .03]) { for (const b of [-flat + .05, 0, flat - .05]) s.tube([[a, top - .2, b], [a, top + 1, b]], .034, IRON, 6, true); for (const up of [.5, 1]) s.tube([[a, top + up, -flat], [a, top + up, flat]], up === 1 ? .036 : .018, up === 1 ? RED : IRON, 6, true); for (const k of [-1, 1]) s.tube([[a, top + 1, k * flat], [a, y0 + 1.05, k * far], [a, y0, k * far]], .03, RED, 6); } });
}
const CHALK_RED = plain([.42, .05, .03], { wet: .4, grime: .7 }), CHALK_BLUE = plain([.05, .1, .3], { wet: .4, grime: .7 });
/** lines on the court's floor: the middle, a circle, and a box before each end; the pipe lies where it likes */
export function lines(wet: Shape): void {
  const t = 60 * Math.PI / 180, c: Flat = [170, -85], y = COURT.y + .012, at = (u: number, v: number): V3 => [c[0] + Math.cos(t) * -u + Math.sin(t) * -v, y, c[1] - Math.sin(t) * -u + Math.cos(t) * -v], bit = (u0: number, u1: number, v0: number, v1: number): void => { const q: [V3, V3, V3, V3] = [at(u0, v1), at(u1, v1), at(u1, v0), at(u0, v0)]; wet.quad(...q, u0 * u1 < 0 ? CHALK_RED : CHALK_BLUE, { normal: [0, 1, 0] }); };
  bit(-.05, .05, -6.4, 6.4); for (const k of [-1, 1]) { bit(k * 8 - .05, k * 8 + .05, -3, 3); for (const v of [-3, 3]) bit(Math.min(k * 8, k * 11.3), Math.max(k * 8, k * 11.3), v - .05, v + .05); }
  for (let i = 0; i < 32; i++) { const a = i / 32 * 6.2832, b = (i + 1) / 32 * 6.2832; wet.quad(at(Math.cos(a) * 2.1, Math.sin(a) * 2.1), at(Math.cos(b) * 2.1, Math.sin(b) * 2.1), at(Math.cos(b) * 2, Math.sin(b) * 2), at(Math.cos(a) * 2, Math.sin(a) * 2), CHALK_RED, { normal: [0, 1, 0] }); }
}
/** tall lamps on the rock: x, z, and the turn of their arm */
const LAMPS: readonly (readonly [number, number, number])[] = [[183.8, -77.4, -120], [163.2, -91, 60], [160.4, -98.2, -60], [143.6, -92.2, 180]];
/** `phone`: the gate house is drawn here too, for what is always there of it is only a light one (goodnight-bridge/tall.ts) */
export function byHand(b: Block, phone = false): void {
  const s = b.walls; bars(s, FROM, TO, []); railings(b, RAILS, []); backs(b, HOMES, 667); (phone ? gateHouse : gateGreens)(b, OVER, GATES.end.seed, GATES.end.paint); sides(b); lanterns(b);
  ENDS.forEach(({ from: [a, c], to: [d, e], out }, i) => b.at([(a + d) / 2, DECK, (c + e) / 2], out, () => rail(s, Math.hypot(d - a, e - c), 70 + i)));
  const cord = cords(s); for (const [a, c, y] of [[118.6, 121.6, 5.6], [130.4, 128, 5.4], [139, 142, 5.4]] as const) cord([a, DECK + y, MID + 3.1], [c, DECK + y, MID - 3.1], 4, .6, 2);
  // the annex has plates of its own, and a lamp over the stair's head
  s.at(deck(TO - .3, -10.45), -90, () => yardLamp(s));
  s.at([0, LOW - THEIRS, 0], 0, () => walls(s, WALLS)); for (const [x, z, turn] of LAMPS) s.at(rock(x, z), turn, () => yardLamp(s));
  for (const [a, c] of BOARDS) boards(s, a, c); for (const [a, c] of NETS) net(s, a, c); stile(s); for (const { at: [x, z], turn, long } of SILLS) s.at(rock(x, z), turn, () => { s.box([-long / 2, -.05, -.24], [long / 2, .23, .24], STONE, { bevel: .03 }); });
  // two floodlights on the city's posts
  for (const [[x, z], [tx, tz]] of [[COURT.ne, west(12)], [COURT.sw, [176, -84]]] as const) { s.box([x - .2, NET - .1, z - .2], [x + .2, NET + .25, z + .2], IRON, { bevel: .03 }); const l = Math.hypot(tx - x, tz - z); s.lamp({ at: [x + (tx - x) / l * 1.2, NET - .2, z + (tz - z) / l * 1.2], colour: [1, .86, .66], power: 170, reach: 20, kind: 'lamp' }); }
}
export const shapes: Shapes = ({ phone }) => {
  const { look, lamps, prints, solids } = streetShapes(PLAN, (b) => { byHand(b, phone); }), own = solidsOf(); plates(look.wet, FROM, TO); lines(look.wet);
  look.wet.quad([ANNEX.x0, DECK + .012, ANNEX.z1], [ANNEX.x1, DECK + .012, ANNEX.z1], [ANNEX.x1, DECK + .012, ANNEX.z0], [ANNEX.x0, DECK + .012, ANNEX.z0], DARK, { u0: 0, v0: 0 });
  const put = handStops(PUT).map(({ at: [x, y, z], half: [hx, hy, hz], turn }) => ({ x, y: y + hy, z, hx, hy, hz, yaw: turn * Math.PI / 180 })), brick = wallSolids(WALLS).map((q) => ({ ...q, y: q.y + LOW - THEIRS }));
  return { look, lamps, prints, solids: [...solids, ...put.filter((q) => q.hx * q.hz > .2 && q.hy > .2)], ground: { solids: [...own, ...brick, ...put.map(({ yaw, ...q }) => ({ ...q, tone: 'wall' as const, rot: { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) } }))] } };
};

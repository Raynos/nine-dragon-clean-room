// The houses, rails and lights along the three turns, bay by bay. In a bay's own metres (../white-wards/where.ts).
import { hash2 } from '../../core/rng';
import { ROOMS } from '../../look/parts/panes';
import { DOOR, awning, balcony, cooler, door, pipes, plant, shutFront, signBoard, wallWith, window, type Hole } from '../../look/parts/parts';
import type { Shape, V3 } from '../../look/parts/shape';
import { ball, plain } from '../../look/things/make';
import { line, posts, rises, risen } from '../ring-rail';
import { HALF, STEP } from '../white-wards/where';
import { COATS, CHROME, COPPER, DARK, IRON, OLD, ROOF, STEEL } from './paint';
import { CEILING, HOUSES, NEXT, ROOMS_AT, SKIN, UP, on, tradeOf, turnOf, type Kind, type Trade } from './where';
import { room } from './rooms';

const W = HALF + .02, INSIDE: Readonly<Record<Trade, readonly number[]>> = { wash: [ROOMS.tailor, ROOMS.goods, ROOMS.workshop], herb: [ROOMS.herbs, ROOMS.tea, ROOMS.herbs], hair: [ROOMS.goods, ROOMS.repairs, ROOMS.noodles] }, HOME = [ROOMS.living, ROOMS.bedroom, ROOMS.kitchen, ROOMS.corridor];
/** the hole in a house's ground floor, left of the steps */
export const mouth = (kind: Kind): Hole => (kind === 'pane' ? [-2.3, .02, .15, 2.75] : kind === 'shut' ? [-2.3, 0, .1, 2.7] : [-1.85, 0, -1.85 + DOOR.wide, DOOR.high]);
/** two windows a storey, one of them open to a balcony or with a box under it */
function upstairs(s: Shape, bay: number, from: number, to: number, x0: number, seed: number, plainly: boolean): { holes: Hole[]; dress(): void } {
  const k = (n: number): number => hash2(seed, n), c = COATS[tradeOf(bay)], holes: Hole[] = [], rows = Math.floor((to - from - .4) / 3); for (let q = 0; q < rows; q++) for (const x of [-x0, x0]) { const h = .5 + k(q * 5 + x) * .22, y = from + .75 + q * 3; holes.push([x - h, y, x + h, Math.min(to - .35, y + 1.35 + k(q + x * 3) * .3)]); }
  return { holes, dress() { holes.forEach(([a, b, d, e], i) => { window(s, { at: [a, b], wide: d - a, tall: e - b, lit: k(i + 20) < .72 ? .5 + k(i + 21) * .45 : 0, room: HOME[Math.floor(k(i + 22) * 4)]!, panes: 2, tint: c.frame }); if (plainly) return; const n = k(i + 30), m = (a + d) / 2;
    if (n < .22) s.at([m, b - .7, .01], 0, () => balcony(s, { wide: d - a + .5, out: .65, kind: 'rail', plants: 1, seed: seed + i })); else if (n < .42) s.at([m, b - .8, 0], 0, () => cooler(s)); else if (n < .6) for (const e2 of [.25, .72]) s.at([a + (d - a) * e2, b, .05], 0, () => plant(s, { size: .24 + k(i + e2) * .1, seed: i * 3 + bay })); else if (n < .76) s.at([m, e + .3, .02], 0, () => awning(s, { wide: d - a + .4, out: .6, drop: .32, tint: c.cloths[i % 3] })); }); } };
}
/** a house: hip-high band, one wall in one of its trade's paints, ledges, windows; on a low one a roof with a parapet, and behind it the next house's wall */
function house(s: Shape, bay: number): void {
  const [high, kind, sign] = HOUSES[bay]!, c = COATS[tradeOf(bay)], hole = mouth(kind), top = Math.min(high, SKIN), wall = c.walls[Math.abs(bay * 5) % 3]!, seed = 700 - bay * 7, up = upstairs(s, bay, 3.55, top, 1.2, seed, false), low: Hole = [.72, 1.75, 1.95, 2.95];
  wallWith(s, [-W, 0, W, top], [hole, low, ...up.holes], wall, .3); up.dress(); window(s, { at: [low[0], low[1]], wide: low[2] - low[0], tall: low[3] - low[1], lit: .75, room: ROOMS.corridor, tint: c.frame, panes: 2 });
  let x = -W; for (const [a, b] of [[hole[0], hole[2]], [W, W]] as const) { if (a - x > .03) { s.box([x, 0, 0], [a, 1.2, .016], c.low, { skip: 'z' }); s.box([x, 1.2, 0], [a, 1.26, .03], c.line, { skip: 'z' }); } x = b; }
  for (const y of top > 7 ? [3.32, top - .1] : [3.32]) s.box([-W, y, -.05], [W, y + .14, y > 4 ? .22 : .14], c.sill, { bevel: .02 }); s.at([W - .24, 0, 0], 0, () => pipes(s, { from: 1.3, to: top, count: 1, radius: .05, paint: STEEL }));
  const m = (hole[0] + hole[2]) / 2, wide = hole[2] - hole[0], goods = INSIDE[tradeOf(bay)];
  if (kind === 'door') s.at([m, 0, 0], 0, () => door(s, { open: false, tint: c.frame }));
  if (kind === 'shut') s.at([m, 0, 0], 0, () => shutFront(s, { wide, high: hole[3], tint: [c.frame[0] * .55, c.frame[1] * .6, c.frame[2] * .6] }));
  if (kind === 'pane') {
    s.pane({ at: [hole[0], .85, -.2], wide, tall: hole[3] - .85, room: goods[Math.abs(bay) % 3]!, lit: 1 }); s.box([hole[0], 0, -.3], [hole[2], .8, -.03], c.low); s.box([hole[0] - .05, .8, -.24], [hole[2] + .05, .87, .16], c.sill, { bevel: .012 }); for (const q of [hole[0], (hole[0] + hole[2]) / 2, hole[2]]) s.box([q - .035, .85, -.18], [q + .035, hole[3], -.08], c.sill); s.box([hole[0], 2.2, -.18], [hole[2], 2.26, -.08], c.sill); s.lamp({ at: [m, 1.9, .55], colour: c.lamp, power: 17, reach: 6, kind: 'room' });
  }
  if (kind !== 'door') s.at([m, hole[3] + .38, .02], 0, () => awning(s, { wide: wide + .35, out: .95, drop: .38, tint: c.cloths[Math.abs(bay) % 3] }));
  if (sign) { const z = 1.45, y = 3.95; s.tube([[1.5, y + .95, 0], [1.5, y + .95, z + .75]], .035, IRON, 6); s.tube([[1.5, y + 1.7, 0], [1.5, y + .98, z]], .012, IRON, 4); s.at([1.5, y, z], 90, () => signBoard(s, sign, { wide: 1.35, tall: .82, glow: .75, both: true, light: c.lamp })); }
  if (high < SKIN) {
    // its roof, and what stands behind it up to the floor of the next turn
    s.box([-W, high, -3.3], [W, high + .06, .1], ROOF); s.box([-W, high, -.05], [W, high + .75, .06], wall, { bevel: .015 }); s.box([-W, high + .75, -.09], [W, high + .82, .1], c.sill, { bevel: .015 }); for (const q of [-1.6, .3, 1.4]) s.at([q, high + .06, -.45], q * 40, () => plant(s, { size: .5, seed: bay + Math.round(q) }));
    back(s, bay, high, -3.3, seed);
  } else if (high < 19) back(s, bay, high, -.35, seed);
}
/** the wall behind a low house, or over a room, up to the next turn: windows of many homes */
function back(s: Shape, bay: number, from: number, z: number, seed: number): void {
  const c = COATS[tradeOf(bay)], w = z < -1 ? W + .4 : W, up = upstairs(s, bay, 0, NEXT - from, 1.2, seed + 3, true); s.at([0, from, z], 0, () => { wallWith(s, [-w, 0, w, NEXT - from], up.holes, c.walls[Math.abs(bay * 7 + 1) % 3]!, .2); up.dress(); }); if (bay % 2) s.lamp({ at: [0, from + 4, z + 1.6], colour: c.lamp, power: 11, reach: 9, kind: 'lamp' });
}
/** an open room: two piers, a beam with a board, a curtain of strips half drawn aside, and over it the wall of the homes */
function gap(s: Shape, bay: number): void {
  const c = COATS[tradeOf(bay)], a = 2.09; for (const e of [-1, 1]) { s.box([e < 0 ? -W : a, 0, -.3], [e < 0 ? -a : W, CEILING, .04], c.walls[0]!, { skip: 'y' }); s.box([e < 0 ? -W : a, 0, .03], [e < 0 ? -a : W, 1.2, .06], c.low, { skip: 'yz' }); }
  s.box([-W, CEILING - .02, -.3], [W, CEILING + .34, .1], OLD, { bevel: .02 }); room(s, bay); back(s, bay, CEILING + .3, -.02, 900 - bay * 11);
  const sign = SIGN[ROOMS_AT[bay]!]; if (sign) s.at([-.75, CEILING + .42, .12], 0, () => signBoard(s, sign, { wide: 1.9, tall: .62, glow: .55, light: c.lamp }));
}
const SIGN: Readonly<Partial<Record<string, string>>> = { coppers: 'laundry', drawers: 'herbalist', boiling: 'herbal', salon: 'barber' };
/** The one line that runs down all three turns over the fronts, so that from anywhere in the hollow one sees how the street winds: a steam pipe, then a string of bulbs, then two tubes of neon */
function ribbon(s: Shape, bay: number): void {
  const trade = tradeOf(bay), y = 3.62, up = y + STEP, x = W - .62, z = .2, line = (dy: number, dz: number): V3[] => [[-W, y + dy, z + dz], [x - .08, y + dy, z + dz], [x, y + .08 + dy, z + dz], [x, up - .08 + dy, z + dz], [x + .08, up + dy, z + dz], [W, up + dy, z + dz]];
  if (trade === 'wash') { s.tube(line(0, 0), .065, COPPER, 8); for (const q of [-1.9, -.3, 1.2]) s.box([q - .03, y - .09, 0], [q + .03, y + .09, z + .05], IRON); if (bay % 3 === 0) { s.tube([[-1.1, y, z + .06], [-1.1, y, z + .2]], .03, IRON, 6); s.tube([[-1.1, y, z + .18], [-1.1, y, z + .21]], .12, plain([.5, .04, .03], { wet: .5 }), 10, true); } }
  else if (trade === 'herb') { s.tube(line(.1, .1), .012, DARK, 4); for (let i = 0; i < 6; i++) { const q = -2.35 + i * .72; ball(s, [q, y - .02, z + .1], .06, plain([1, .55, .2], { glow: .9 }), 7); } }
  else { s.tube(line(0, 0), .024, plain([1, .1, .2], { glow: .85 }), 6); s.tube(line(.13, 0), .024, plain([.2, .75, 1], { glow: .7 }), 6); for (const q of [-1.7, .6]) s.box([q - .02, y - .07, 0], [q + .02, y + .2, z + .03], CHROME); }
  if (bay % 2 === 0) s.lamp({ at: [-.6, y - .2, 1.7], colour: trade === 'hair' ? [1, .36, .42] : COATS[trade].lamp, power: 17, reach: 9, kind: 'lamp' });
}
/** the rail over the hollow, and a handrail on both sides of the steps */
export const RAIL = { x0: -3.55, x1: .8, z: 4.33, high: 1.12 } as const;
function railing(s: Shape, bay: number): void {
  const c = COATS[tradeOf(bay)], { x0, x1, z, high } = RAIL, thick = tradeOf(bay) === 'herb' ? .045 : .03;
  for (const x of posts(x0, x1, 1.45)) s.box([x - thick, -.05, z - thick], [x + thick, high + risen(x), z + thick], c.rail, { bevel: .01 }); s.tube(line(x0, x1, high + .03, z), .045, c.grip, 7, true); for (const [y, wide] of [[.12, .02], [.635, .015]] as const) s.tube(line(x0, x1, y, z), wide, c.rail, 4);
  for (let k = 1; k < 18; k++) { const x = x0 + k * (x1 - x0) / 18; s.tube([[x, .12 + risen(x), z], [x, high + risen(x), z]], .011, c.rail, 4); }
  // the city's steps lie square to the next bay, not to this one: so do their handrails, and the worn paint on their edges
  s.at([.53, 0, 2.07], -15, () => { for (const zz of [1.55, -1.75]) s.tube([[-.85, 0, zz], [-.85, .92, zz], [.8, .92 + STEP, zz], [.8, STEP - .1, zz]], .026, c.grip, 6); });
  for (const [x, z, half, high] of [[.53, 2.07, .75, .16], [.23, 1.99, .15, .32], [.53, 2.07, .15, .48], [.82, 2.15, .15, .64], [1.1, 2.22, .15, .8]] as const) s.at([x, 0, z], -15, () => { s.box([-half - .008, high - .05, -2.05], [-half + .05, high + .005, 2.05], c.line); });
  // the edge of the slab as it is seen from below and across: a band in the turn's own colour
  s.box([x0 + .1, -.62, z + .1], [x1 + .1, -.1, z + .16], c.low, { skip: 'z' });
}
export function bayOf(s: Shape, bay: number): void { s.at(on(bay, 0, 0, 0), turnOf(bay), () => { if (ROOMS_AT[bay]) gap(s, bay); else house(s, bay); ribbon(s, bay); railing(s, bay); }); }
export { UP };

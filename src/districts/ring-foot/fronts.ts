// The houses, rails and lights along the spiral, bay by bay. In a bay's own metres (../white-wards/where.ts).
import { hash2 } from '../../core/rng';
import { ROOMS } from '../../look/parts/panes';
import { DOOR, awning, balcony, cooler, door, neonSign, pipes, plant, shutFront, signBoard, wallWith, window, type Hole } from '../../look/parts/parts';
import type { Shape, V3 } from '../../look/parts/shape';
import { ball, plain } from '../../look/things/make';
import { line, posts, rises, risen } from '../ring-rail';
import { HALF, STEP } from '../white-wards/where';
import { BRASS, CHROME, COATS, DARK, IRON, OLD, ROOF, STEEL, TUBES, WOOD } from './paint';
import { room } from './rooms';
import { CEILING, FENCE, GATE, HOUSES, LATE, NEXT, OPEN, RAIL, ROOMS_AT, SKIN, on, tradeOf, turnOf, type Kind, type Room, type Trade } from './where';

const W = HALF + .02, INSIDE: Readonly<Record<Trade, readonly number[]>> = { cloth: [ROOMS.tailor, ROOMS.tailor, ROOMS.goods], wire: [ROOMS.repairs, ROOMS.goods, ROOMS.workshop], glass: [ROOMS.noodleShop, ROOMS.mahjong, ROOMS.tea] }, HOME = [ROOMS.living, ROOMS.bedroom, ROOMS.kitchen, ROOMS.corridor];
/** the hole in a house's ground floor, left of the steps */
const mouth = (kind: Kind): Hole => (kind === 'pane' ? [-2.3, .02, .15, 2.75] : kind === 'shut' ? [-2.3, 0, .1, 2.7] : [-1.85, 0, -1.85 + DOOR.wide, DOOR.high]);
/** two windows a storey, one of them open to a balcony or with a box under it */
function upstairs(s: Shape, bay: number, from: number, to: number, seed: number, plainly: boolean): { holes: Hole[]; dress(): void } {
  const k = (n: number): number => hash2(seed, n), c = COATS[tradeOf(bay)], holes: Hole[] = [], rows = Math.floor((to - from - .4) / 3); for (let q = 0; q < rows; q++) for (const x of [-1.2, 1.2]) { const h = .5 + k(q * 5 + x) * .22, y = from + .75 + q * 3; holes.push([x - h, y, x + h, Math.min(to - .35, y + 1.35 + k(q + x * 3) * .3)]); }
  return { holes, dress() { holes.forEach(([a, b, d, e], i) => { window(s, { at: [a, b], wide: d - a, tall: e - b, lit: k(i + 20) < .72 ? .5 + k(i + 21) * .45 : 0, room: HOME[Math.floor(k(i + 22) * 4)]!, panes: 2, tint: c.frame }); if (plainly) return; const n = k(i + 30), m = (a + d) / 2;
    if (n < .22) s.at([m, b - .7, .01], 0, () => balcony(s, { wide: d - a + .5, out: .65, kind: 'rail', plants: 1, seed: seed + i })); else if (n < .46) s.at([m, b - .8, 0], 0, () => cooler(s)); else if (n < .58) s.at([m, b, .05], 0, () => plant(s, { size: .3, seed: i * 3 + bay })); else if (n < .76) s.at([m, e + .3, .02], 0, () => awning(s, { wide: d - a + .4, out: .6, drop: .32, tint: c.cloths[i % 3] })); }); } };
}
/** the letters that hang out over the way, by bay: they who bend them live here, and try them on their neighbours. Text, size, colour */
const LETTERS: Readonly<Record<number, readonly [text: string, size: number, tube: number]>> = { [-95]: ['酒家', .8, 2], [-106]: ['電器', 1, 3], [-113]: ['冰室', 1, 1], [-120]: ['麵', 1.1, 2], [-125]: ['麻雀館', .85, 5], [-128]: ['旅館', 1.05, 4], [-132]: ['押', 1.2, 0] };
/** a house: hip-high band, one wall in one of its trade's paints, ledges, windows; on a low one a roof with a parapet, and behind it the next house's wall */
function house(s: Shape, bay: number): void {
  const [high, kind, sign] = HOUSES[bay]!, c = COATS[tradeOf(bay)], hole = mouth(kind), top = Math.min(high, SKIN), wall = c.walls[Math.abs(bay * 5) % 3]!, seed = 1700 - bay * 7, up = upstairs(s, bay, 3.55, top, seed, false), low: Hole = [.72, 1.75, 1.95, 2.95];
  wallWith(s, [-W, 0, W, top], [hole, low, ...up.holes], wall, .3); up.dress(); window(s, { at: [low[0], low[1]], wide: low[2] - low[0], tall: low[3] - low[1], lit: .75, room: ROOMS.corridor, tint: c.frame, panes: 2 });
  let x = -W; for (const [a, b] of [[hole[0], hole[2]], [W, W]] as const) { if (a - x > .03) { s.box([x, 0, 0], [a, 1.2, .016], c.low, { skip: 'z' }); s.box([x, 1.2, 0], [a, 1.26, .03], c.line, { skip: 'z' }); } x = b; }
  for (const y of top > 7 ? [3.32, top - .1] : [3.32]) s.box([-W, y, -.05], [W, y + .14, y > 4 ? .22 : .14], c.sill, { bevel: .02 }); s.at([W - .24, 0, 0], 0, () => pipes(s, { from: 1.3, to: top, count: tradeOf(bay) === 'wire' ? 3 : 1, radius: .045, paint: STEEL }));
  const m = (hole[0] + hole[2]) / 2, wide = hole[2] - hole[0], goods = INSIDE[tradeOf(bay)];
  if (kind === 'door') s.at([m, 0, 0], 0, () => door(s, { open: false, tint: c.frame }));
  if (kind === 'shut') s.at([m, 0, 0], 0, () => shutFront(s, { wide, high: hole[3], tint: [c.frame[0] * .55, c.frame[1] * .6, c.frame[2] * .6] }));
  if (kind === 'pane') {
    s.pane({ at: [hole[0], .85, -.2], wide, tall: hole[3] - .85, room: goods[Math.abs(bay) % 3]!, lit: 1 }); s.box([hole[0], 0, -.3], [hole[2], .8, -.03], c.low); s.box([hole[0] - .05, .8, -.24], [hole[2] + .05, .87, .16], c.sill, { bevel: .012 }); for (const q of [hole[0], m, hole[2]]) s.box([q - .035, .85, -.18], [q + .035, hole[3], -.08], c.sill); s.box([hole[0], 2.2, -.18], [hole[2], 2.26, -.08], c.sill); s.lamp({ at: [m, 1.9, .55], colour: c.lamp, power: 17, reach: 6, kind: 'room' });
  }
  if (kind !== 'door') s.at([m, hole[3] + .38, .02], 0, () => awning(s, { wide: wide + .35, out: .95, drop: .38, tint: c.cloths[Math.abs(bay) % 3], tin: tradeOf(bay) === 'wire' }));
  if (sign) { const z = 1.45, y = 3.95; s.tube([[1.5, y + .95, 0], [1.5, y + .95, z + .75]], .035, IRON, 6); s.tube([[1.5, y + 1.7, 0], [1.5, y + .98, z]], .012, IRON, 4); s.at([1.5, y, z], 90, () => signBoard(s, sign, { wide: 1.35, tall: .82, glow: .75, both: true, light: c.lamp })); }
  const letters = LETTERS[bay]; if (letters) { const [text, size, n] = letters, tall = size * ([...text].length + .4), y = 5.1; for (const q of [y + .2, y + tall - .2]) s.tube([[-1.7, q, 0], [-1.7, q, 1.35 + size]], .035, IRON, 6); s.at([-1.7, y, 1 + size * .7], 90, () => neonSign(s, text, { size, colour: TUBES[n]!, edge: TUBES[(n + 2) % 6]!, upright: true, both: true, power: 20, glow: .85 })); }
  if (high < SKIN) {
    // its roof, and what stands behind it up to the floor of the next turn
    s.box([-W, high, -3.3], [W, high + .06, .1], ROOF); s.box([-W, high, -.05], [W, high + .75, .06], wall, { bevel: .015 }); s.box([-W, high + .75, -.09], [W, high + .82, .1], c.sill, { bevel: .015 }); for (const q of [-1.6, 1.4]) s.at([q, high + .06, -.45], q * 40, () => plant(s, { size: .5, seed: bay + Math.round(q) }));
    if (tradeOf(bay) === 'wire') mast(s, .2, high + .06, -1.4); back(s, bay, high, -3.3, seed);
  } else if (high < 19) back(s, bay, high, -.35, seed);
}
/** an aerial on a low roof */
const mast = (s: Shape, x: number, y: number, z: number): void => { s.tube([[x, y, z], [x, y + 3.2, z]], .03, STEEL, 6); for (const [k, h] of [1.6, 2.1, 2.6, 3].entries()) s.tube([[x - .7 + k * .13, y + h, z], [x + .7 - k * .13, y + h, z]], .012, CHROME, 4); ball(s, [x, y + 3.24, z], .05, plain([1, .08, .05], { glow: 1 }), 6); };
/** the wall behind a low house, or over a room, up to the next turn: windows of many homes */
function back(s: Shape, bay: number, from: number, z: number, seed: number): void {
  const c = COATS[tradeOf(bay)], w = z < -1 ? W + .4 : W, up = upstairs(s, bay, 0, NEXT - from, seed + 3, true); s.at([0, from, z], 0, () => { wallWith(s, [-w, 0, w, NEXT - from], up.holes, c.walls[Math.abs(bay * 7 + 1) % 3]!, .2); up.dress(); }); if (bay % 2) s.lamp({ at: [0, from + 4, z + 1.6], colour: c.lamp, power: 11, reach: 9, kind: 'lamp' });
}
const SIGN: Readonly<Partial<Record<Room, string>>> = { bolts: 'tailor', cutting: 'tailor', press: 'laundry', radios: 'radio-repair', bench: 'electric', coils: 'hardware', bender: 'electric' };
/** an open room: two piers, a beam with a board, and over it the wall of the homes */
function gap(s: Shape, bay: number): void {
  const c = COATS[tradeOf(bay)], a = 2.09, kind = ROOMS_AT[bay]!; for (const e of [-1, 1]) { s.box([e < 0 ? -W : a, 0, -.3], [e < 0 ? -a : W, CEILING, .04], c.walls[0]!, { skip: 'y' }); s.box([e < 0 ? -W : a, 0, .03], [e < 0 ? -a : W, 1.2, .06], c.low, { skip: 'yz' }); }
  s.box([-W, CEILING - .02, -.3], [W, CEILING + .34, .1], OLD, { bevel: .02 }); room(s, bay); back(s, bay, CEILING + .3, -.02, 2900 - bay * 11);
  const sign = SIGN[kind]; if (sign && bay !== -98) s.at([-.75, CEILING + .42, .12], 0, () => signBoard(s, sign, { wide: 1.9, tall: .62, glow: .55, light: c.lamp }));
  if (kind === 'door') { for (const e of [-1, 1]) s.box([e * 1.95 - .16, 0, -.34], [e * 1.95 + .16, CEILING, .2], BRASS, { bevel: .03 }); s.at([0, CEILING + .5, .16], 0, () => neonSign(s, bay === -122 ? '電器' : '九龍城', { size: .85, colour: TUBES[bay === -122 ? 1 : 0]!, edge: TUBES[2]!, power: 26 })); }
}
/** The one line that runs down the whole street over the fronts, so that from anywhere in the hollow one sees how it winds: lanterns of cloth, then fat cables with lamps, then three tubes of neon */
function ribbon(s: Shape, bay: number): void {
  const trade = tradeOf(bay), y = 3.62, up = y + STEP, x = W - .62, z = .2, line = (dy: number, dz: number): V3[] => [[-W, y + dy, z + dz], [x - .08, y + dy, z + dz], [x, y + .08 + dy, z + dz], [x, up - .08 + dy, z + dz], [x + .08, up + dy, z + dz], [W, up + dy, z + dz]];
  if (trade === 'cloth') { s.tube(line(.1, .1), .012, DARK, 4); for (let i = 0; i < 4; i++) { const q = -2.2 + i * 1.1; ball(s, [q, y - .06, z + .1], .13, plain([1, i % 2 ? .5 : .24, i % 2 ? .12 : .08], { glow: .55 }), 8, .8); } }
  else if (trade === 'wire') { for (const [k, r] of [.055, .04, .03].entries()) s.tube(line(k * .11, 0), r, k === 1 ? plain([.4, .06, .04], { wet: .5 }) : DARK, 7); for (const q of [-1.9, .1]) { s.box([q - .03, y - .09, 0], [q + .03, y + .3, z + .05], STEEL); s.tube([[q + .5, y - .02, z + .02], [q + .5, y - .22, z + .1]], .05, plain([.8, 1, 1], { glow: .9 }), 7, true); } }
  else { for (const [k, n] of [0, 3, 4].entries()) s.tube(line(k * .13, 0), .024, plain(TUBES[n]!, { glow: .85 }), 6); for (const q of [-1.7, .6]) s.box([q - .02, y - .07, 0], [q + .02, y + .33, z + .03], CHROME); }
  if (bay % 2 === 0) s.lamp({ at: [-.6, y - .2, 1.7], colour: COATS[trade].lamp, power: 17, reach: 9, kind: 'lamp' });
}
/** the rail over the hollow, open where a stair or a floor meets the street, and a handrail on both sides of the steps */
export const railsOf = (bay: number): readonly (readonly [number, number])[] => (OPEN.has(bay) ? [[RAIL.x0, GATE.x0], [GATE.x1, RAIL.x1]] : [[RAIL.x0, RAIL.x1]]);
function railing(s: Shape, bay: number): void {
  const c = COATS[tradeOf(bay)], { x0, x1, z, high } = RAIL, late = LATE.has(bay);
  for (const [a, b] of railsOf(bay)) {
    for (const x of posts(a, b, 1.45, late)) s.box([x - .032, -.05, z - .032], [x + .032, high + risen(x, late), z + .032], c.rail, { bevel: .01 }); if (b - a < .3) continue;
    s.tube(line(a, b, high + .03, z, late), .045, c.grip, 7, true); for (const [y, thick] of [[.12, .02], [.635, .015]] as const) s.tube(line(a, b, y, z, late), thick, c.rail, 4); for (let x = a + .24; x < b; x += .24) s.tube([[x, .12 + risen(x, late), z], [x, high + risen(x, late), z]], .011, c.rail, 4);
  }
  // the city's steps lie square to the next bay, not to this one: so do their handrails, and the worn paint on their edges
  s.at([.53, 0, 2.07], -15, () => { for (const zz of [1.55, -1.75]) s.tube([[-.85, 0, zz], [-.85, .92, zz], [.8, .92 + STEP, zz], [.8, STEP - .1, zz]], .026, c.grip, 6); });
  for (const [x, q, half, y] of [[.53, 2.07, .75, .16], [.23, 1.99, .15, .32], [.53, 2.07, .15, .48], [.82, 2.15, .15, .64], [1.1, 2.22, .15, .8]] as const) s.at([x, 0, q], -15, () => { s.box([-half - .008, y - .05, -2.05], [-half + .05, y + .005, 2.05], c.line); });
  // the edge of the slab as it is seen from below and across: a band in the trade's own colour
  s.box([x0 + .1, -.62, z + .1], [x1 + .1, -.1, z + .16], c.low, { skip: 'z' });
}
/** planks nailed to two bars, each a little higher or lower than the next, climbing with the steps */
export const fence = (s: Shape): void => { for (const bay of FENCE.bays) s.at(on(bay, 0, 0, 0), turnOf(bay), () => {
  const { x0, x1, z, high } = FENCE, n = 21, wide = (x1 - x0) / n; for (const y of [.45, 1.35]) s.tube(line(x0, x1, y, z + .05), .035, OLD, 4, true);
  for (let i = 0; i < n; i++) { const x = x0 + (i + .5) * wide, q = hash2(bay, i); s.box([x - wide * .47, -.3 + risen(x), z - .02], [x + wide * .47, high + risen(x) + (q - .5) * .16, z + .02], q > .75 ? OLD : WOOD, { bevel: .006 }); }
}); };
export const bayOf = (s: Shape, bay: number): void => { s.at(on(bay, 0, 0, 0), turnOf(bay), () => { if (ROOMS_AT[bay]) gap(s, bay); else house(s, bay); ribbon(s, bay); railing(s, bay); }); };

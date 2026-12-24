// The dark stair's shapes, for the worker (src/zone/city/shapes.ts): steps, two rows of beams on posts, tarpaulins against the drop, dead lamps. All of it in
// the street's own metres: x along it to the south, y over the city's floor, z out to the drop. What burns here is brought: this gives only the grey that comes in
// between the cloths.
import type { Solid } from '../../core/place';
import { Shape, type Paint, type V3 } from '../../look/parts/shape';
import { p } from '../../look/things/make';
import type { Yawed } from '../../look/street/look';
import { bar } from '../../zone/city/railing';
import type { Shapes } from '../../zone/city/shapes';
import { HALF, LONG, OUT } from '../sparrow-town/where';
import { beam, DARK, hangs, IRON, PLANK, rod, ROPE } from '../sparrow-town/steel';
import { stopsOf } from '../sparrow-town/props';
import { PUTS, rope } from './homes';
import { BEAMS, CLOTH, DEEP, FROM, HIGH, POSTS, ROWS, STEPS, TO, rise, spot } from './where';

const TURN = OUT * Math.PI / 180, STONE: Paint = p('concrete-cast', [.62, .6, .6], { grime: .7, wet: .25 }), CLOTHS: readonly Paint[] = [p('plain', [.085, .09, .085], { grime: .6 }), p('plain', [.125, .1, .075], { grime: .6 }), p('plain', [.085, .115, .085], { grime: .5 })];
/** the far end of the last step: from there on it is one level */
const END = LONG - .6, TOPS = rise(LONG);
/** behind the steps: the posts, and the cloths between them, from where to where */
const BACKS = [48, 52, 56], ENDS = [[48.02, 51.98], [53.3, 55.98], [56.02, END]] as const;

/** a cloth hung by its upper edge from post to post, belly to the wind, its foot tied to the railing */
function hung(s: Shape, from: number, to: number, high: number, foot: number, n: number): void {
  const paint = CLOTHS[n % CLOTHS.length]!, U = 8, V = 6, at = (i: number, k: number): V3 => { const u = i / U, v = k / V; return [from + (to - from) * u, high - .16 * Math.sin(u * Math.PI) * (1 - v) - (high - foot) * v, POSTS + .1 + Math.sin(u * Math.PI) * Math.sin(v * Math.PI) * .34 + Math.sin(u * 19 + n) * .03 * v]; };
  for (let i = 0; i < U; i++) for (let k = 0; k < V; k++) { const a = at(i, k + 1), b = at(i + 1, k + 1), c = at(i + 1, k), d = at(i, k); s.quad(b, a, d, c, paint); s.quad(a, b, c, d, paint); }
  for (let i = 0; i <= U; i += 2) { const [x, y, z] = at(i, 0); s.tube([[x, y - .02, z], [x, high + .06, POSTS]], .012, ROPE, 4); }
}
/** one more over the way, from the posts up to the homes: without it the day falls in from above */
function over(s: Shape, from: number, to: number, high: number, n: number): void {
  const paint = CLOTHS[(n + 1) % CLOTHS.length]!, U = 6, V = 8, at = (i: number, k: number): V3 => { const u = i / U, v = k / V; return [from + (to - from) * u, high + .75 * v - Math.sin(v * Math.PI) * .42 - Math.sin(u * Math.PI) * .12, POSTS + .1 - (POSTS + HALF) * v]; };
  for (let i = 0; i < U; i++) for (let k = 0; k < V; k++) { const a = at(i, k), b = at(i + 1, k), c = at(i + 1, k + 1), d = at(i, k + 1); s.quad(a, b, c, d, paint); s.quad(b, a, d, c, paint); }
}
/** s of its middle, 0, how high */ const CRATES = [[4.9, 0, 1.1], [6.1, 0, 2.2]] as const;
/** The homes' side and the level before the steps, drawn anew: the city's plain wall and floor don't know that it is dark here. Shut doors, boarded windows,
 *  a drain; nobody who lives here shows a light */
function wall(s: Shape): void {
  const F = -HALF + .06, PLASTER = p('concrete-cast', [.5, .47, .45], { grime: .85, wet: .15 }), LOW = p('concrete-cast', [.27, .31, .3], { grime: .9, wet: .3 }), SHUT = (n: number): Paint => ({ ...PLANK, tint: ([[.34, .2, .17], [.22, .3, .28], [.36, .31, .24]] as const)[n % 3]! });
  s.box([-.4, 0, -HALF - .4], [LONG - .4, 15.1, F], PLASTER); s.box([-.4, 0, F], [LONG - .4, 3.3, F + .025], LOW, { bevel: .01 }); s.box([-.2, 0, -HALF], [FROM + .02, .025, HALF - .1], STONE);
  for (let x = .1, n = 0; x < LONG - 1; x += 4.2, n++) s.box([x - .19, 0, F], [x + .19, 15.1, F + .13], { ...PLASTER, tint: [.42 + n % 3 * .04, .4 + n % 3 * .04, .39 + n % 2 * .04] }, { bevel: .02 });
  for (let x = 2.2, n = 0; x < LONG - 3; x += 4.2, n++) {
    const y = Math.max(rise(x - .5), rise(x + .5));
    if (n % 2) { s.box([x - .56, y, F], [x + .56, y + 2.18, F + .07], DARK, { bevel: .01 }); s.box([x - .46, y + .04, F + .05], [x + .46, y + 2.08, F + .1], SHUT(n), { bevel: .01 }); s.box([x + .32, y + 1, F + .1], [x + .37, y + 1.1, F + .14], IRON); }
    else { s.box([x - .72, y + 1.05, F], [x + .72, y + 2.25, F + .06], DARK, { bevel: .01 }); for (let k = 0; k < 4; k++) s.box([x - .68, y + 1.1 + k * .28, F + .05], [x + .68 - k % 2 * .07, y + 1.34 + k * .28, F + .085], SHUT(n + k), { bevel: .008 }); }
    s.box([x - .75, y + 6.6, F], [x + .75, y + 8, F + .06], DARK, { bevel: .01 });
  }
  s.tube([[11.3, 15, F + .1], [11.3, rise(11.3) + .1, F + .1]], .06, IRON, 7); s.tube([[36.4, 15, F + .1], [36.4, rise(36.4) + .1, F + .1]], .06, IRON, 7);
}
function draws(s: Shape): void {
  wall(s); rope(s);
  // the steps, each a slab with a worn edge, and the level behind them
  for (let i = 0; i < STEPS; i++) { const x = FROM + i * DEEP, y = (i + 1) * HIGH; s.box([x, 0, -HALF], [i === STEPS - 1 ? END : x + DEEP + .02, y, HALF - .12], { ...STONE, tint: [.62 - i % 3 * .05, .6 - i % 3 * .05, .6 - i % 2 * .05] }, { bevel: .02 }); }
  // posts, bars across, and on them two rows of planked beams that climb with the steps
  for (let x = FROM - 2; x <= TO + 2; x += 4) { const y = rise(x), h = y + CLOTH; s.box([x - .07, 0, POSTS - .07], [x + .07, h, POSTS + .07], IRON, { bevel: .01 }); beam(s, [x, y + BEAMS - .1, -HALF], [x, y + BEAMS - .1, POSTS], .24, .16, IRON); rod(s, x, -HALF + .05, y + BEAMS - .1, h + .5, .02, DARK); s.tube([[x, h, POSTS], [x, h + .75, -HALF]], .03, DARK, 6); }
  for (const x of BACKS) { const h = TOPS + CLOTH; s.box([x - .07, 0, POSTS - .07], [x + .07, h, POSTS + .07], IRON, { bevel: .01 }); s.tube([[x, h, POSTS], [x, h + .75, -HALF]], .03, DARK, 6); }
  for (const y of [.55, 1.05]) s.tube([[TO + 2, TOPS + y, POSTS - .02], [END, TOPS + y, POSTS - .02]], .028, IRON, 6);
  for (let i = -1; i <= STEPS; i++) { const x = FROM + i * DEEP, y = rise(x + .5) + BEAMS; for (const q of ROWS) for (const k of [-1, 0, 1]) { const w = .8 + ((i * 7 + k * 3 + 20) % 5) * .06; s.box([x - .04, y - .06, q + k * .29 - .13], [x + DEEP + .03, y, q + k * .29 + .13], { ...PLANK, tint: [.6 * w, .5 * w, .4 * w] }, { bevel: .008 }); } }
  // his way up: crates by the wall, each a jump higher, to the end of the inner row
  for (const [x, , high] of CRATES) for (let y = 0, n = 0; y < high - .1; y += 1.1, n++) { const o = (n % 2) * .04; s.box([x - .6 + o, y, -2.42], [x + .56 + o, y + 1.08, -1.0 - o], { ...PLANK, tint: [.5 + n * .06, .42 + n * .05, .33] }, { bevel: .015 }); for (const h of [.12, .84]) s.box([x - .62 + o, y + h, -2.44], [x + .58 + o, y + h + .12, -.97 - o], IRON, { bevel: .006 }); }
  // the cloths: whole ones, a gap a hand wide now and then
  for (let x = FROM - 6, n = 0; x < TO + 6; x += 4, n++) { const y = rise(x); hung(s, x + (n % 3 === 1 ? .22 : .02), x + 3.98, y + CLOTH, y + .5, n); over(s, x, x + 4, y + CLOTH, n); }
  // over the level behind the steps too, but one is pulled aside: a blade of evening falls in on what the carriers have put down
  for (const [n, [from, to]] of ENDS.entries()) { hung(s, from, to, TOPS + CLOTH, TOPS + .5, n + 1); over(s, n === 1 ? 52 : from, to, TOPS + CLOTH, n + 1); }
  // its far end is boarded up: old doors and tin side by side, no two of one height
  for (let i = 0, q = -HALF; q < HALF - .1; i++) { const w = Math.min([.86, .62, .94, .7][i % 4]!, HALF - q), y = rise(LONG), h = y + 3.1 + (i * 5 % 4) * .22; s.box([END - .1 - i % 2 * .04, y - .1, q + .01], [END - .04, h, q + w - .01], i % 3 === 1 ? { ...DARK, tint: [.5, .46, .42] } : { ...PLANK, tint: [.42 + i % 2 * .1, .36 + i % 2 * .06, .3] }, { bevel: .01 }); q += w; }
  for (const y of [.8, 2.4]) s.box([END - .2, rise(LONG) + y, -HALF], [END - .13, rise(LONG) + y + .12, HALF], PLANK, { bevel: .01 });
  { const y = rise(LONG), c = CLOTHS[1]!, x = END - .06; s.quad([x, y + 2.6, -HALF], [x, y + 2.6, HALF], [x + .1, 15, HALF], [x + .1, 15, -HALF], c); s.quad([x, y + 2.6, HALF], [x, y + 2.6, -HALF], [x + .1, 15, -HALF], [x + .1, 15, HALF], c); }
  // lamps that no longer burn
  s.dead = true; for (const x of [13, 21, 29, 37]) hangs(s, x, rise(x) + 4.5, 0, rise(x) + CLOTH, 0); s.dead = false;
}
const box = (x: number, y: number, z: number, hx: number, hy: number, hz: number, turn = 0): Yawed => { const [X, Y, Z] = spot(x, z, y); return { x: X, y: Y + hy, z: Z, hx, hy, hz, yaw: TURN + turn * Math.PI / 180 }; };
const solid = ({ yaw, ...b }: Yawed): Solid => ({ tone: 'wall', ...b, rot: { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) } });
const steps = (): Yawed[] => Array.from({ length: STEPS }, (_, i) => { const x = FROM + i * DEEP, to = i === STEPS - 1 ? END : x + DEEP; return box((x + to) / 2, 0, 0, (to - x) / 2, (i + 1) * HIGH / 2, HALF); });
const walks = (): Yawed[] => Array.from({ length: STEPS + 2 }, (_, i) => FROM + (i - 1) * DEEP).flatMap((x) => ROWS.map((q) => box(x + DEEP / 2, rise(x + .5) + BEAMS - .14, q, DEEP / 2 + .02, .07, .43)));
const crates = (): Yawed[] => CRATES.map(([x, , high]) => box(x, 0, -1.7, .59, high / 2, .72));
const bars = (): Yawed[] => Array.from({ length: 10 }, (_, i) => FROM - 2 + i * 4).map((x) => box(x, rise(x) + BEAMS - .34, 0, .09, .12, HALF));
/** what stands outside the homes, and the carriers' load */ const owned = (): Yawed[] => stopsOf(PUTS).map(({ at, half, turn }) => box(...at, ...half, turn));
/** the cloths as what keeps the day out */
const shade = (): Yawed[] => Array.from({ length: 11 }, (_, n) => FROM - 6 + n * 4).flatMap((x) => [box(x + 2, rise(x) + .5, POSTS + .12, 1.95, (CLOTH - .5) / 2, .04), box(x + 2, rise(x) + CLOTH + .2, 0, 2, .05, HALF)]);
const ends = (): Yawed[] => [...ENDS.map(([a, b]) => box((a + b) / 2, TOPS + .5, POSTS + .12, (b - a) / 2, (CLOTH - .5) / 2, .04)), box((48 + END) / 2, TOPS + CLOTH + .2, 0, (END - 48) / 2, .05, HALF)];
/** The cloths hold him as they hang, and past them the iron rail on its two bars: whoever ran at them ran through them, down to the river. Nothing unseen stands there */
const side = (): Solid[] => [...[...shade(), ...ends()].filter((b) => b.hy > .1).map(solid), bar(spot(TO + 2, POSTS - .02, TOPS), spot(END, POSTS - .02, TOPS))];
/** (up to the storey above: he climbs whatever ends lower) */ const end = (): Yawed => box(END - .1, 0, 0, .08, 7.4, HALF);
/** all that one stands on here, or that stands in the way, and the city hasn't got (floors.ts) */
export const laid = (): Solid[] => [...steps(), ...walks(), ...crates(), ...owned(), end()].map(solid);
export const shapes: Shapes = () => {
  const walls = new Shape(); walls.at(spot(0, 0), OUT, () => {
    draws(walls);
    // the grey that comes in between the cloths, so that a hand's breadth of each step is to be seen: no lamp of anybody's
    for (const x of [4, 13, 22, 31, 40, 50]) walls.lamp({ at: [x, rise(x) + 2.7, -.1], colour: [.46, .54, .76], power: 46, reach: 13, kind: 'lamp' });
  });
  return { look: { shapes: { walls }, /* (or from the beams one looks down on the cloths, and he is gone under them) */ lens: [...shade(), ...ends()].map((b) => ({ ...b, /* (they sag .45 m under what holds the light: over the outer beams the lens stood on top of them) */ ...(b.hy < .1 ? { y: b.y - .55 } : {}), rot: solid(b).rot! })) }, lamps: walls.lamps, prints: [], solids: [...steps(), ...shade(), ...ends(), ...crates(), ...owned(), end()], ground: { solids: [...steps().map(solid), ...walks().map(solid), ...bars().map(solid), ...crates().map(solid), ...owned().map(solid), solid(end()), ...side()] } };
};

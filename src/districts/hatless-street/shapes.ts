// The hat street's shapes, for a worker (src/zone/city/shapes.ts). The street kit makes the fronts and the steps; by hand here: the lane to it, the backs over the gorge, the roofs with all that stands on them,
// the iron stair up to them, and the tenth home's one room. In the street's own metres: x up the street, z to the rock, y over the deck.
import { hash2 } from '../../core/rng';
import { doorway } from '../../look/doors/doors';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { streetShapes, type Yawed } from '../../look/street/look';
import { can, p, painted, plain, turned, wire, WOOD } from '../../look/things/make';
import { settledBy } from '../../zone/city/district';
import type { Shapes } from '../../zone/city/shapes';
import { yardLamp } from '../station-road/along';
import { OUT, PLAN } from './plan';
import states from './states.json';
import { BACK, DECK, DOORS, EDGES, END, FENCE, FIRST, HALF, JOIN, LANE, LANE_HALF, LEVEL, N, PARAPET, PLANKS, RAIL, RAILS, RIDGE, RISE, ROOM, SILL, STACKS, STAIR, STEPS, STOREY, TENTH, TERRACE, TREAD, TURN, ground, levelOf, roofAt, roofOf, solids, spot } from './where';

/** the city's power is off, from the end of mission 18 to the end of mission 19 */
export const isOut = (): boolean => { const done = settledBy(); return done.includes(states.out) && !done.includes(states.back); };
const IRON: Paint = p('metal-flaking', [.36, .34, .33], { grime: .8, wet: .4 }), GREEN: Paint = painted([.05, .12, .1], { grime: .8, wet: .5 }), TAR: Paint = p('concrete-stained', [.46, .44, .42], { grime: .8, wet: .7 }), COPING: Paint = p('concrete-cast', [.7, .67, .6], { grime: .8, wet: .6 });
const BRICK: Paint = p('paving-blocks', [1, .62, .48], { grime: .6, wet: .5 }), CLAY: Paint = plain([.36, .15, .08], { grime: .5 }), SOOT: Paint = plain([.03, .028, .026]), BOARD: Paint = p('wood-planks', [.62, .5, .38], { grime: .6, wet: .5 }), STONE: Paint = p('paving-slabs', [.62, .6, .6], { grime: .55, wet: .8 });
const SHEETS: readonly Paint[] = [p('roof-tin', [.55, .42, .36], { grime: .8, wet: .5 }), p('metal-sheet', [.4, .5, .5], { grime: .8, wet: .5 }), p('wood-planks', [.5, .4, .3], { grime: .7, wet: .4 }), p('roof-tin', [.4, .46, .44], { grime: .8, wet: .5 }), p('metal-flaking', [.52, .26, .2], { grime: .8, wet: .4 })];
const WALLS: readonly Paint[] = [p('plaster-mossy', [.72, .7, .62], { grime: .9, wet: .5 }), p('concrete-stained', [.74, .7, .64], { grime: .9, wet: .5 }), p('plaster-teal', [.6, .72, .66], { grime: .9, wet: .5 }), p('concrete-cast', [.66, .6, .54], { grime: .9, wet: .5 }), p('plaster-mossy', [.8, .66, .54], { grime: .9, wet: .5 })];
const PANE: Paint = plain([.02, .024, .03], { wet: 1 }), LIT: Paint = plain([1, .66, .34], { glow: .5 });

/** a railing from a to b in the frame it is called in: two rails and a post at every 1.4 m */
function railing(s: Shape, a: V3, b: V3): void {
  const long = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.round(long / 1.4)), at = (k: number, up: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k + up, a[2] + (b[2] - a[2]) * k];
  for (const up of [.5, RAIL]) s.tube([at(0, up), at(1, up)], .026, GREEN, 6); for (let i = 0; i <= n; i++) s.tube([at(i / n, 0), at(i / n, RAIL)], .024, GREEN, 6);
}
/** what one sees of the houses from over the gorge, and of their sides at the street's foot: walls, windows with a sill and a cooler or a cage, pipes down */
function backs(s: Shape, out: boolean): void {
  for (let k = 0; k < N; k++) for (const side of [1, -1]) {
    const a = FIRST + k * TERRACE, b = a + TERRACE, top = roofOf(k), paint = WALLS[(k * 2 + (side > 0 ? 3 : 0)) % 5]!, z = side * BACK; s.box([a, -1.2, side > 0 ? z - .24 : z], [b, top, side > 0 ? z : z + .24], paint, { skip: 'y' });
    if (side > 0) continue; s.box([a, levelOf(k) - .12, z - .1], [b, levelOf(k) + .06, z], COPING);
    for (const [i, x] of [a + 1.5, a + 4, a + 6.4].entries()) {
      const y = levelOf(k) + 1, lit = !out && hash2(k * 7 + i, 31) < .45; s.box([x - .55, y, z - .02], [x + .55, y + 1.25, z + .02], lit ? LIT : PANE); for (const q of [-.55, 0, .55]) s.box([x + q - .035, y - .03, z - .06], [x + q + .035, y + 1.28, z], GREEN); for (const q of [0, 1.25]) s.box([x - .6, y + q - .035, z - .07], [x + .6, y + q + .035, z], GREEN); s.box([x - .68, y - .12, z - .2], [x + .68, y - .05, z], COPING);
      if ((k + i) % 3 === 0) { s.box([x - .42, y - .72, z - .5], [x + .32, y - .2, z - .12], p('metal-sheet', [.8, .78, .7], { grime: .9, wet: .4 }), { bevel: .02 }); for (const q of [-.3, .2]) s.tube([[x + q, y - .74, z], [x + q, y - .74, z - .46]], .016, IRON, 4); }
      else if ((k + i) % 3 === 1) for (let h = 0; h < 7; h++) s.tube([[x - .66 + h * .22, y - .05, z - .34], [x - .66 + h * .22, y + 1.35, z - .34]], .011, IRON, 4);
    }
    s.tube([[a + .3, top, z - .08], [a + .3, -1.2, z - .08]], .055, IRON, 7); s.tube([[b - .25, top - .4, z - .07], [b - .25, -1.2, z - .07]], .04, IRON, 6);
  }
  // at the street's foot both first houses show a side
  for (const side of [1, -1]) { const lo = side > 0 ? HALF : -BACK, hi = side > 0 ? BACK : -HALF; s.box([FIRST - .02, -.2, lo], [FIRST + .2, roofOf(0), hi], WALLS[side > 0 ? 1 : 4]!, { skip: 'y' }); s.box([FIRST - .06, 0, lo], [FIRST, .9, hi], COPING, { skip: 'y' }); s.tube([[FIRST - .09, roofOf(0), side * (BACK - .5)], [FIRST - .09, 0, side * (BACK - .5)]], .05, IRON, 7); }
  // the house that ends the street
  s.box([END + .05, -1.2, -BACK], [END + 4, levelOf(N - 1) + 7.38, BACK], WALLS[3]!, { skip: 'yx' });
}
/** the letterboxes' paints: post green, red, slate, cream, rust */ const TINS: readonly V3[] = [[.022, .055, .036], [.11, .022, .014], [.028, .042, .062], [.13, .105, .07], [.075, .034, .018]];
/** The first house's side, 2 m before whoever comes up the lane: a letterbox for each of the ten doors with a lamp over them, a barred window, a bench. It hangs in the street's own frame, its face at x = FIRST */
function foot(s: Shape, out: boolean): void {
  const x = FIRST - .02;
  // two rows of five, no two of one tin; a slot, a little door and its knob
  s.box([x - .03, 1.12, 3.24], [x, 1.94, 5.08], BOARD, { bevel: .008 });
  for (let i = 0; i < 10; i++) { const z = 3.32 + (i % 5) * .345, y = i < 5 ? 1.56 : 1.18, dye = TINS[(i * 3 + (i > 4 ? 1 : 0)) % 5]!, lid = (k: number): Paint => plain([dye[0] * k, dye[1] * k, dye[2] * k], { grime: .9, wet: .3 }); s.box([x - .17, y, z], [x - .03, y + .31, z + .3], lid(.75), { bevel: .014 }); s.box([x - .185, y + .285, z - .012], [x - .03, y + .315, z + .312], lid(.55), { bevel: .006 }); s.box([x - .178, y + .222, z + .06], [x - .168, y + .25, z + .24], SOOT); s.box([x - .18, y + .025, z + .03], [x - .17, y + .195, z + .27], lid(1), { bevel: .004 }); s.box([x - .19, y + .1, z + .235], [x - .174, y + .125, z + .255], COPING); }
  // the lamp: an iron arm, a tin shade, a warm bulb
  s.dead = out; s.tube([[x, 2.62, 4.16], [x - .16, 2.86, 4.16], [x - .5, 2.88, 4.16], [x - .62, 2.74, 4.16]], .02, IRON, 6, true); turned(s, [x - .62, 2.5, 4.16], [[.24, 0], [.25, .01], [.19, .08], [.06, .17], [.04, .25], [0, .26]], GREEN, 16); turned(s, [x - .62, 2.46, 4.16], [[0, 0], [.035, .01], [.05, .05], [.03, .1], [0, .12]], plain([1, .74, .42], { glow: .9 }), 10);
  s.lamp({ at: [x - .7, 2.34, 4.16], colour: [1, .7, .4], power: 34, reach: 9, kind: 'lamp' }); s.dead = false;
  // the window of whoever lives there, its curtain drawn half over it
  s.box([x - .05, 1.2, 5.5], [x, 2.52, 6.62], WOOD, { bevel: .01 }); s.box([x - .058, 1.29, 5.59], [x - .05, 2.43, 6.53], out ? PANE : plain([1, .56, .24], { glow: .07 })); s.box([x - .064, 1.29, 5.59], [x - .058, 2.43, 6.0], p('concrete-plain', [.62, .2, .13], { grime: .3 })); for (const q of [5.6, 5.83, 6.06, 6.29, 6.52]) s.tube([[x - .16, 1.18, q], [x - .16, 2.54, q]], .012, GREEN, 5); for (const y of [1.18, 1.86, 2.54]) s.tube([[x - .16, y, 5.5], [x - .16, y, 6.62]], .014, GREEN, 5);
  s.box([x - .24, 1.1, 5.42], [x + .02, 1.17, 6.7], COPING, { bevel: .01 }); s.box([x - .3, 2.66, 5.36], [x, 2.7, 6.76], SHEETS[0]!); for (const z of [5.5, 6.62]) s.tube([[x, 2.46, z], [x - .27, 2.66, z]], .012, IRON, 4);
  // a bench to wait for the postman on, and two pots
  for (const z of [5.5, 6.5]) s.box([x - .5, 0, z - .04], [x - .14, .4, z + .04], WOOD); for (let i = 0; i < 3; i++) s.box([x - .54 + i * .145, .4, 5.3], [x - .54 + i * .145 + .13, .44, 6.7], BOARD, { bevel: .01 });
  for (const [z, seed] of [[2.98, 2], [5.24, 5]] as const) { can(s, [x - .25, 0, z - .06], .13, .24, CLAY, 12, SOOT); for (let i = 0; i < 11; i++) { const u = i * 2.4 + seed, w = .05 + (i % 3) * .05; s.quad([x - .25, .22, z - .06], [x - .25 + Math.cos(u) * w, .5 + (i % 4) * .05, z - .06 + Math.sin(u) * w], [x - .25 + Math.cos(u + .5) * w * 1.7, .44 + (i % 4) * .05, z - .06 + Math.sin(u + .5) * w * 1.7], [x - .25, .24, z - .06], p('concrete-plain', [.16, .34, .12])); } }
  // the wire to the lamp, and damp under the coping: a second pipe where the two walls meet
  s.tube([[x - .02, 2.62, 4.16], [x - .02, 3.4, 4.2], [x - .02, 3.42, 7.0]], .011, SOOT, 4); s.tube([[x - .07, roofOf(0), HALF + .2], [x - .07, .1, HALF + .2]], .035, IRON, 6);
}
function roofs(s: Shape): void {
  for (let k = 0; k < N; k++) for (const side of [1, -1]) {
    const a = FIRST + k * TERRACE, b = a + TERRACE, y = roofOf(k), lo = side > 0 ? HALF : -BACK, hi = side > 0 ? BACK : -HALF; s.box([a, y - .02, lo + .02], [b, y + .012, hi - .02], TAR, { skip: 'yxXzZ' });
    // seams of tar, and a gutter to the street
    for (let x = a + 1.3; x < b; x += 1.9) s.box([x, y + .012, lo + .1], [x + .07, y + .02, hi - .1], SOOT, { skip: 'y' });
    const e = side * BACK; s.box([a, y, e - PARAPET.thick / 2], [b, y + PARAPET.high - .08, e + PARAPET.thick / 2], WALLS[(k * 2 + (side > 0 ? 3 : 0)) % 5]!, { skip: 'y' }); s.box([a - .01, y + PARAPET.high - .08, e - PARAPET.thick / 2 - .05], [b + .01, y + PARAPET.high, e + PARAPET.thick / 2 + .05], COPING, { bevel: .015 });
    // up to the next roof: old beams in a row, as one lays them down oneself
    if (k) { const h = roofOf(k - 1); for (let i = 0; i < 2; i++) s.box([a - SILL.deep + i * .25, h, lo + .12 + i * .05], [a - SILL.deep + (i + 1) * .25 - .012, h + SILL.high - i * .006, hi - .12 - i * .07], BOARD, { bevel: .014 }); s.box([a - .02, h, lo], [a + .1, y, hi], WALLS[(k + 2) % 5]!, { skip: 'yX' }); s.box([a - .05, y - .1, lo], [a + .16, y + .016, hi], COPING, { bevel: .012 }); }
  }
  // the ends below: a wall as high as the outer ones
  for (const side of [1, -1]) { const lo = side > 0 ? HALF : -BACK, hi = side > 0 ? BACK : -HALF, y = roofOf(0); s.box([FIRST, y, lo], [FIRST + .16, y + PARAPET.high - .08, hi], WALLS[2]!, { skip: 'y' }); s.box([FIRST - .05, y + PARAPET.high - .08, lo - .05], [FIRST + .21, y + PARAPET.high, hi + .05], COPING, { bevel: .015 }); }
  // the boards over the street, on two beams
  { const y = roofOf(PLANKS.k), n = 6; for (const q of [-.55, .55]) s.box([PLANKS.s + q - .06, y - .16, -HALF - .3], [PLANKS.s + q + .06, y - .03, HALF + .3], WOOD); for (let i = 0; i < n; i++) { const w = PLANKS.wide / n, x = PLANKS.s - PLANKS.wide / 2 + i * w; s.box([x + .012, y - .03, -HALF - .3 - (i % 3) * .09], [x + w - .012, y + .02, HALF + .25 + ((i + 1) % 3) * .1], BOARD, { bevel: .008 }); } }
  // chimneys, each with its pots
  for (const [a, b, hs, ht] of STACKS) { const y = roofAt(a); s.at([a, y, b], 0, () => {
    s.box([-hs, 0, -ht], [hs, 1.78, ht], BRICK, { skip: 'y', bevel: .015 }); s.box([-hs - .07, 1.76, -ht - .07], [hs + .07, 1.9, ht + .07], COPING, { bevel: .02 }); s.box([-hs - .05, 0, -ht - .05], [hs + .05, .14, ht + .05], COPING);
    for (const q of [-.6, 0, .6]) { s.tube([[0, 1.9, q * ht], [0, 2.34 + (q ? 0 : .12), q * ht]], .12, CLAY, 12, true); s.tube([[0, 2.28 + (q ? 0 : .12), q * ht], [0, 2.35 + (q ? 0 : .12), q * ht]], .15, CLAY, 12, true); s.tube([[0, 2.351 + (q ? 0 : .12), q * ht], [0, 2.356 + (q ? 0 : .12), q * ht]], .1, SOOT, 12, true); }
  }); }
  // the skylight whose ridge one can sit on
  { const { s: a, t, hs, ht, high } = RIDGE, y = roofAt(a); s.at([a, y, t], 0, () => { s.box([-hs, 0, -ht], [hs, .2, ht], COPING, { skip: 'y', bevel: .012 }); for (const q of [-1, 1]) { s.quad([-hs, .2, q * ht], [hs, .2, q * ht], [hs, high - .03, 0], [-hs, high - .03, 0], PANE); s.quad([hs, .2, q * ht], [-hs, .2, q * ht], [-hs, high - .03, 0], [hs, high - .03, 0], PANE); for (const x of [-hs, -hs / 3, hs / 3, hs]) s.tube([[x, .2, q * ht], [x, high - .03, 0]], .018, GREEN, 5); } s.box([-hs - .04, high - .05, -.09], [hs + .04, high, .09], GREEN, { bevel: .012 }); }); }
  // aerials with a wire between them, a tank on legs, tins with something green in them, and a line that nobody hung anything on tonight
  const mast = (a: number, t: number, high: number): V3 => { const y = roofAt(a); s.tube([[a, y, t], [a, y + high, t]], .022, IRON, 6); for (let i = 0; i < 4; i++) s.tube([[a - .42 + i * .05, y + high - .1 - i * .16, t], [a + .42 - i * .05, y + high - .1 - i * .16, t]], .009, IRON, 4); return [a, y + high - .3, t]; };
  const m = [mast(8.2, -6.9, 2.6), mast(17, 6.9, 3), mast(33.4, 6.8, 2.7), mast(40.6, -6.9, 3)]; wire(s, m[0]!, m[1]!, .7); wire(s, m[1]!, m[2]!, .9); wire(s, m[2]!, m[3]!, .8);
  { const a = 40.6, t = 6.1, y = roofAt(a); for (const x of [-.5, .5]) for (const z of [-.5, .5]) s.box([a + x - .04, y, t + z - .04], [a + x + .04, y + .5, t + z + .04], IRON); can(s, [a, y + .5, t], .72, 1.25, p('metal-green', [.6, .9, .8], { grime: .8, wet: .4 }), 18, IRON); for (const h of [.75, 1.2, 1.6]) s.tube([[a, y + h - .015, t], [a, y + h + .015, t]], .74, IRON, 18, true); s.tube([[a - .6, y + .6, t], [a - .9, y + .55, t - .4], [a - .9, y - .2, t - 3.46]], .03, IRON, 6); }
  for (const [a, t, seed] of [[10.6, 6.75, 1], [11.1, 6.8, 2], [30.9, -6.8, 3], [31.5, -6.75, 4], [43, -6.7, 5]] as const) { const y = roofAt(a); can(s, [a, y, t], .13, .24, SHEETS[seed % 5]!, 10, SOOT); for (let i = 0; i < 9; i++) { const u = i * 2.4 + seed, w = .05 + (i % 3) * .04; s.quad([a, y + .22, t], [a + Math.cos(u) * w, y + .42 + (i % 4) * .05, t + Math.sin(u) * w], [a + Math.cos(u + .4) * w * 1.7, y + .5 + (i % 4) * .05, t + Math.sin(u + .4) * w * 1.7], [a + Math.cos(u + .7) * w, y + .38, t + Math.sin(u + .7) * w], plain([.06, .13, .05], { grime: .3 })); } }
  for (const t of [3.3, 6.7]) s.tube([[26.2, roofAt(26.2), t], [26.2, roofAt(26.2) + 1.9, t]], .025, IRON, 6); wire(s, [26.2, roofAt(26.2) + 1.85, 3.3], [26.2, roofAt(26.2) + 1.85, 6.7], .12);
}
/** the edge of every step in a paler stone, trodden hollow and mended here and there: without it the flights look like a slope from below */
function nosings(s: Shape): void {
  for (let k = 0; k < N; k++) for (let i = 0; i < STEPS; i++) { const x = FIRST + k * TERRACE + i * TREAD, y = ground(x + .01); for (let j = 0; j < 3; j++) { const w = HALF * 2 / 3, z = -HALF + j * w, h = hash2(k * 40 + i * 3 + j, 23); s.box([x - .02, y - RISE / STEPS - .01, z + .004], [x + .07, y + .006, z + w - .004], { ...COPING, tint: [1.05, 1, .9].map((v) => v * (.8 + h * .35)) as unknown as V3 }, { bevel: .012 }); } }
}
/** a nail beside every door, 1.72 m over its sill */
function nails(s: Shape): void { for (const d of DOORS) { const z = d.side * HALF, y = levelOf(d.k) + 1.72; s.tube([[d.s + .98, y - .012, z + d.side * .02], [d.s + .98, y, z - d.side * .055]], .006, IRON, 6, true); s.tube([[d.s + .98, y, z - d.side * .055], [d.s + .98, y + .001, z - d.side * .06]], .013, IRON, 8, true); } }
/** Where the wire is dead they have put oil lamps on the steps, beside whoever sits there (../../one/stories/hatless-street), and one before the tenth door */
function oil(s: Shape): void {
  const at: readonly V3[] = [...([[1, 1], [2, -1], [3, 1], [4, -1]] as const).map(([k, side]): V3 => { const x = FIRST + k * TERRACE + .6; return [x, ground(x), side * 1.6]; }), [TENTH.s - 1, levelOf(TENTH.k), -HALF + .3]];
  for (const [x, y, z] of at) { can(s, [x, y, z], .075, .07, IRON, 12); turned(s, [x, y + .07, z], [[.045, 0], [.06, .04], [.055, .1], [.035, .15]], plain([1, .62, .28], { glow: .75 }), 12); can(s, [x, y + .22, z], .05, .03, IRON, 10); s.tube([[x - .07, y + .06, z], [x - .08, y + .2, z], [x, y + .33, z], [x + .08, y + .2, z], [x + .07, y + .06, z]], .005, IRON, 5); s.lamp({ at: [x, y + .36, z], colour: [1, .6, .3], power: 20, reach: 7.5, kind: 'lamp' }); }
}
/** the iron stair up to the roof: open treads between two strings, a rail on the street's side */
function stair(s: Shape): void {
  const { s0, s1, t0, t1, steps } = STAIR, y = levelOf(N - 1), at = (k: number, up: number, x: number): V3 => [x, y + STOREY * k + up, t0 + (t1 - t0) * k];
  for (let i = 0; i < steps; i++) { const top = y + STOREY * (i + 1) / steps, a = t0 + (t1 - t0) * i / steps, b = t0 + (t1 - t0) * (i + 1) / steps; s.box([s0 + .03, top - .035, a - .02], [s1 - .03, top, b], IRON, { bevel: .006 }); s.box([s0 + .03, top - .03, a - .024], [s1 - .03, top + .003, a + .02], plain([.4, .27, .04], { grime: .7 })); }
  for (const x of [s0, s1]) { s.tube([at(0, .05, x), at(1, -.05, x)], .05, IRON, 6); s.tube([at(0, 1, x), at(1, 1, x)], .024, GREEN, 6); for (const k of [0, .25, .5, .75, 1]) s.tube([at(k, 0, x), at(k, 1, x)], .018, GREEN, 5); }
  for (const k of [.5, .97]) for (const x of [s0 + .02, s1 - .02]) s.tube([at(k, -.05, x), [x, y, t0 + (t1 - t0) * k]], .035, IRON, 6);
}
/** One room, behind the tenth door: a bed box, a stove, a table with two bowls, a tap that drips, and the chair he waits on */
function room(s: Shape): void {
  const { s0, s1, front, back, up, high, chair } = ROOM, LIME = p('plaster-teal', [.62, .6, .52], { grime: .6 }), DADO = p('wood-dark', [.7, .55, .45], { grime: .5 }), FLOOR = p('wood-planks', [.6, .46, .34], { grime: .6 });
  s.box([s0, up - .03, back], [s1, up + .006, -HALF], FLOOR, { skip: 'yxXzZ' }); s.box([s0, up + high, back], [s1, up + high + .05, front], LIME, { skip: 'Y' });
  for (const [a, b, c, d] of [[s0 - .05, s0, back, front], [s1, s1 + .05, back, front], [s0, s1, back - .05, back]] as const) s.box([a, up, c], [b, up + high, d], LIME); for (const [a, b, c, d] of [[s0, s0 + .012, back, front], [s1 - .012, s1, back, front], [s0, s1, back, back + .012]] as const) s.box([a, up, c], [b, up + .95, d], DADO);
  // the wall with the door in it, from inside
  for (const [a, b] of [[s0, TENTH.s - .55], [TENTH.s + .55, s1]] as const) { s.box([a, up, front - .02], [b, up + high, front], LIME); s.box([a, up, front - .034], [b, up + .95, front - .02], DADO); } s.box([TENTH.s - .55, up + 2.1, front - .02], [TENTH.s + .55, up + high, front], LIME);
  for (const q of [-1, 1]) s.box([TENTH.s + q * .55 - .05, up, front - .06], [TENTH.s + q * .55 + .05, up + 2.14, -HALF + .04], WOOD, { bevel: .008 }); s.box([TENTH.s - .6, up + 2.08, front - .06], [TENTH.s + .6, up + 2.18, -HALF + .04], WOOD, { bevel: .008 });
  // the bed along the wall, the stove opposite with a pan on it, the basin with its tap
  s.box([s1 - .95, up, back + .05], [s1 - .02, up + .42, back + 2], WOOD, { bevel: .012 }); s.box([s1 - .92, up + .42, back + .08], [s1 - .05, up + .52, back + 1.97], p('concrete-plain', [.9, .8, .62], { grime: .4 }), { bevel: .04 }); s.box([s1 - .85, up + .52, back + .12], [s1 - .12, up + .64, back + .45], p('concrete-plain', [1.6, 1.5, 1.3], { grime: .3 }), { bevel: .05 });
  s.box([s0 + .02, up, back + .3], [s0 + .55, up + .7, back + .9], IRON, { bevel: .015 }); s.box([s0 + .55, up + .28, back + .46], [s0 + .556, up + .4, back + .74], plain([1, .22, .04], { glow: .5 })); can(s, [s0 + .28, up + .7, back + .6], .17, .1, SOOT, 16); s.tube([[s0 + .12, up + .7, back + .45], [s0 + .12, up + high, back + .45]], .05, IRON, 8);
  s.box([s0 + .02, up + .62, back + 1.3], [s0 + .5, up + .82, back + 1.9], plain([.6, .6, .55], { wet: .8, grime: .4 }), { bevel: .03 }); s.tube([[s0 + .02, up + 1.15, back + 1.6], [s0 + .2, up + 1.18, back + 1.6], [s0 + .24, up + 1.06, back + 1.6]], .018, plain([.5, .34, .12], { metal: 1, wet: .5 }), 6);
  // the chair faces the door
  s.at([chair.s, up, chair.t], 0, () => { for (const x of [-.19, .19]) for (const z of [-.18, .18]) s.box([x - .02, 0, z - .02], [x + .02, z < 0 ? .92 : .43, z + .02], WOOD); s.box([-.22, .43, -.21], [.22, .465, .22], BOARD, { bevel: .01 }); for (const h of [.62, .82]) s.box([-.2, h, -.2], [.2, h + .06, -.17], WOOD, { bevel: .006 }); });
  s.box([s0 + .04, up + 1.5, back + 2.2], [s0 + .28, up + 1.53, front - .3], BOARD); for (const [i, z] of [back + 2.4, back + 2.65, back + 2.9].entries()) turned(s, [s0 + .16, up + 1.53, z], [[.03, 0], [.05, .02], [.07, .06 + i * .01], [.064, .06 + i * .01], [.03, .02], [0, .02]], plain([.56, .56, .5], { wet: .7 }), 12);
}
/** the way to the street, in the city's metres: slabs over the deck, a railing over the gorge, and to the rock a fence of old doors and tin */
function lane(s: Shape, wet: Shape, out: boolean): void {
  const y = DECK + .03, flat = (a: readonly [number, number], b: readonly [number, number], half: number): void => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l] as const, n = Math.ceil(l / 1.6); for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { const p0 = l * i / n, p1 = l * (i + 1) / n, q0 = -half + 2 * half * j / 3, q1 = q0 + 2 * half / 3, c = (d: number, q: number): V3 => [a[0] + u[0] * d + u[1] * q, y + .004, a[1] + u[1] * d - u[0] * q]; wet.quad(c(p0, q0), c(p1, q0), c(p1, q1), c(p0, q1), { ...STONE, tint: [.62, .6, .6].map((v) => v * (.86 + hash2(i * 3 + j, 7) * .3)) as unknown as V3 }, { normal: [0, 1, 0], u0: d0(i, j), v0: 0 }); }
  }, d0 = (i: number, j: number): number => i * 1.7 + j * .6;
  flat(JOIN, LANE[0]!, LANE_HALF); LANE.slice(1).forEach((b, i) => flat(LANE[i]!, b, LANE_HALF)); { const [x, , z] = spot(2.6, BACK); flat(LANE.at(-1)!, [x, z], LANE_HALF); }
  const [gorge, rock] = EDGES; for (let i = 0; i + 1 < gorge.length; i++) railing(s, [gorge[i]![0], DECK, gorge[i]![1]], [gorge[i + 1]![0], DECK, gorge[i + 1]![1]]);
  for (let i = 0, n = 0; i + 1 < rock.length; i++) { const [a, b] = [rock[i]!, rock[i + 1]!], l = Math.hypot(b[0] - a[0], b[1] - a[1]), turn = Math.atan2(-(b[1] - a[1]), b[0] - a[0]) * 180 / Math.PI; s.at([a[0], DECK, a[1]], turn, () => {
    for (let x = 0; x < l; n++) { const w = Math.min(l - x, .8 + hash2(n, 3) * .7), high = FENCE - .35 + hash2(n, 5) * .5, z = n % 2 * .03; if (n % 6 === 4 && w > 1) { s.dead = out; s.at([x + w / 2, .02, .04], 180, () => { doorway(s, { seed: 700 + n, open: false }); }); s.dead = false; } else s.box([x - .02, .02, z - .02], [x + w + .02, high, z + .02], SHEETS[n % 5]!, { bevel: .004 }); x += w; }
    for (const h of [.5, 1.9]) s.box([0, h, .05], [l, h + .09, .12], WOOD); });
  }
}
export const shapes: Shapes = () => {
  const out = isOut(), { look, solids: more, lamps, prints } = streetShapes(out ? OUT : PLAN, ({ walls: s }) => {
    s.at(spot(0, 0), TURN, () => { backs(s, out); foot(s, out); roofs(s); nosings(s); nails(s); if (out) oil(s); stair(s); room(s); for (const [a, b] of RAILS) railing(s, [a[0], .03, a[1]], [b[0], .03, b[1]]); });
    // three lamps on the way there, which hang on the city's wire like everything here
    s.dead = out; for (const [x, z, turn] of [[LANE[1]![0] + 1.9, LANE[1]![1] - .6, -80], [LANE[3]![0] + 1.95, LANE[3]![1], -90]] as const) s.at([x, DECK, z], turn, () => yardLamp(s)); s.dead = false;
  });
  lane(look.shapes['hatless-street']!, look.wet, out); { const c = (s: number, t: number): V3 => spot(s, t, .035); for (let i = 0; i < 4; i++) for (let j = 0; j < 8; j++) { const a = .1 + i * 1.225, b = -BACK + j * 2.13; look.wet.quad(c(a, b + 2.13), c(a + 1.225, b + 2.13), c(a + 1.225, b), c(a, b), { ...STONE, tint: [.62, .6, .6].map((v) => v * (.86 + hash2(i * 9 + j, 17) * .3)) as unknown as V3 }, { normal: [0, 1, 0], u0: a, v0: b }); } }
  // (the kit's own paving follows the free way and leaves the walls' feet open where a flight begins: every step and every level is laid by hand, a hair over it)
  const lays = (a: number, b: number, up: number, n: number): void => { const c = (s: number, t: number): V3 => spot(s, t, up + .004), w = (b - a) / n; for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const s0 = a + i * w, t0 = -HALF + j * HALF / 2; look.wet.quad(c(s0, t0 + HALF / 2), c(s0 + w, t0 + HALF / 2), c(s0 + w, t0), c(s0, t0), { ...STONE, tint: [.62, .6, .6].map((v) => v * (.86 + hash2(Math.round(s0 * 7) + j, 29) * .3)) as unknown as V3 }, { normal: [0, 1, 0], u0: s0, v0: t0 }); } };
  for (let k = 0; k < N; k++) { const s = FIRST + k * TERRACE; for (let i = 0; i < STEPS; i++) lays(s + i * TREAD, s + (i + 1) * TREAD, k * RISE + RISE / STEPS * (i + 1), 1); lays(s + TERRACE - LEVEL, s + TERRACE, levelOf(k), 5); }
  const shade = (a0: number, a1: number, y0: number, y1: number, t0: number, t1: number): Yawed => { const [x, y, z] = spot((a0 + a1) / 2, (t0 + t1) / 2, (y0 + y1) / 2); return { x, y, z, hx: (a1 - a0) / 2, hy: (y1 - y0) / 2, hz: (t1 - t0) / 2, yaw: TURN * Math.PI / 180 }; }, y4 = levelOf(N - 1);
  return { look, prints, lamps, solids: [...more, shade(ROOM.s0 - .1, ROOM.s1 + .1, y4 + ROOM.high, roofOf(N - 1), -BACK, -HALF), shade(ROOM.s0 - .1, ROOM.s1 + .1, -.2, roofOf(N - 1), -BACK, ROOM.back)], ground: { solids: solids() } };
};

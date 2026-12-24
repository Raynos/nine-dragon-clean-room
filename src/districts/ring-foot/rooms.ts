// The open rooms of the spiral, where the city left a gap between two houses: bolts of cloth, a hall of sewing machines, radios, wire, and the bench where glass is bent. In a bay's own
// metres: z -.3 the street's edge, z -6 the back wall.
import { hash2 } from '../../core/rng';
import { ROOMS } from '../../look/parts/panes';
import { window } from '../../look/parts/parts';
import type { Shape, V3 } from '../../look/parts/shape';
import { ball, hung, plain, turned, type RGB } from '../../look/things/make';
import { aside } from '../white-wards/where';
import { BAKELITE, BRASS, CHROME, COATS, COPPER, DARK, DYES, GLASS, IRON, LINEN, OLD, STEEL, TUBES, WOOD } from './paint';
import { CEILING, DEEP, ROOMS_AT, tradeOf, type Room } from './where';

type Draw = (s: Shape, bay: number) => void;
/** a bulb under a tin shade, on its cord */
const bulb = (s: Shape, x: number, y: number, z: number, colour: RGB, power: number, reach = 6.5): void => { s.tube([[x, CEILING, z], [x, y + .1, z]], .008, DARK, 4); turned(s, [x, y, z], [[.2, 0], [.17, .05], [.05, .13], [.02, .18]], IRON, 10); ball(s, [x, y + .02, z], .055, plain(colour, { glow: 1 }), 7); s.lamp({ at: [x, y - .25, z], colour, power, reach, kind: 'room', inside: true }); };
/** a long tube under the ceiling, as in every workshop */
const strip = (s: Shape, x: number, z: number, long: number, colour: RGB, power: number): void => { s.box([x - .06, CEILING - .62, z - long / 2], [x + .06, CEILING - .54, z + long / 2], STEEL); s.tube([[x, CEILING - .66, z - long / 2 + .05], [x, CEILING - .66, z + long / 2 - .05]], .022, plain(colour, { glow: 1 }), 6); for (const e of [-.35, .35]) s.tube([[x, CEILING, z + long * e], [x, CEILING - .54, z + long * e]], .008, DARK, 4); s.lamp({ at: [x, CEILING - 1, z], colour, power, reach: 7.5, kind: 'room', inside: true }); };
/** floor, ceiling, side walls, and at the back a wall with a window to somebody's home. `through`: no back wall */
function shell(s: Shape, bay: number, through = false): void {
  const c = COATS[tradeOf(bay)], a = aside(-.3), b = aside(-DEEP), y = .025, z0 = -.3, z1 = -DEEP, band = 1.25;
  s.quad([-a, y, z0], [a, y, z0], [b, y, z1], [-b, y, z1], c.floor); s.quad([-b, CEILING, z1], [b, CEILING, z1], [a, CEILING, z0], [-a, CEILING, z0], c.walls[1]!);
  const wall = (p: V3, q: V3): void => { const at = (v: V3, k: number): V3 => [v[0], k, v[2]]; s.quad(at(p, y), at(q, y), at(q, band), at(p, band), c.low); s.quad(at(p, band), at(q, band), at(q, band + .05), at(p, band + .05), c.line); s.quad(at(p, band + .05), at(q, band + .05), at(q, CEILING), at(p, CEILING), c.inside, { v0: band }); };
  wall([-a, 0, z0], [-b, 0, z1]); if (!through) wall([-b, 0, z1], [b, 0, z1]); wall([b, 0, z1], [a, 0, z0]);
  if (!through) s.at([0, 0, z1 + .16], 0, () => { window(s, { at: [1.2, 2.2], wide: 1.1, tall: 1.3, lit: .8, room: ROOMS.corridor, tint: c.frame }); });
  for (const z of [-1.7, -3.9]) s.box([-aside(z) - .02, CEILING - .16, z - .07], [aside(z) + .02, CEILING, z + .07], OLD, { bevel: .015 });
}
const shelves = (s: Shape, x0: number, x1: number, z: number, ys: readonly number[], put: (x: number, y: number, i: number) => void, every: number, paint = WOOD): void => { for (const x of [x0, x1]) s.box([x - .03, 0, z - .18], [x + .03, ys.at(-1)! + .5, z + .18], OLD); ys.forEach((y, j) => { s.box([x0, y - .03, z - .19], [x1, y, z + .19], paint); for (let x = x0 + every * .55, i = 0; x < x1 - every * .4; x += every, i++) put(x, y, j * 20 + i); }); };
const dye = (i: number): ReturnType<typeof plain> => plain(DYES[((i % DYES.length) + DYES.length) % DYES.length]!, { grime: .15 });
/** a bolt of cloth on end, or lying with its end to the street */
const bolt = (s: Shape, a: V3, b: V3, r: number, i: number): void => { s.tube([a, b], r, dye(i), 9, true); const d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), u = [0, 1, 2].map((k) => (b[k]! - a[k]!) / d); s.tube([b, [b[0] + u[0]! * .03, b[1] + u[1]! * .03, b[2] + u[2]! * .03]], r * .3, OLD, 6, true); };
/** a treadle machine on its iron table, he who sews sits at z +: black arm with a line of gold, wheel, needle light, and what goes through it */
function sews(s: Shape, x: number, z: number, turn: number, i: number): void {
  s.at([x, 0, z], turn, () => {
    s.box([-.52, .72, -.24], [.52, .765, .24], WOOD, { bevel: .01 }); for (const e of [-.44, .44]) { s.box([e - .02, .04, -.2], [e + .02, .72, -.16], IRON); s.box([e - .02, .04, .16], [e + .02, .72, .2], IRON); s.box([e - .025, 0, -.24], [e + .025, .05, .24], IRON); s.tube([[e, .1, -.18], [e, .66, .18]], .012, IRON, 4); s.tube([[e, .1, .18], [e, .66, -.18]], .012, IRON, 4); } s.box([-.44, .14, -.02], [.44, .17, .02], IRON);
    s.box([-.2, .765, -.09], [.3, .8, .09], BAKELITE, { bevel: .01 }); s.box([.19, .8, -.055], [.29, 1.03, .055], BAKELITE, { bevel: .02 }); s.box([-.17, .97, -.05], [.29, 1.07, .05], BAKELITE, { bevel: .025 }); s.box([-.17, .86, -.04], [-.09, 1.0, .04], BAKELITE, { bevel: .015 }); s.tube([[-.13, .79, 0], [-.13, .88, 0]], .007, CHROME, 4); s.box([-.05, 1.01, .05], [.17, 1.03, .053], BRASS);
    s.tube([[.3, .98, 0], [.335, .98, 0]], .085, CHROME, 12, true); s.tube([[.05, 1.07, 0], [.05, 1.17, 0]], .03, dye(i + 3), 7, true); s.box([-.46, .768, -.16], [-.14, .79, .2], dye(i), { bevel: .01 }); hung(s, [-.46, -.16], .78, .25 + (i % 3) * .1, -.25, dye(i), { folds: 3, deep: .03, seed: i, fine: .6 });
  });
}
/** one receiver of wood, with a lit dial: the shelves are full of them */
const radio = (s: Shape, x: number, y: number, z: number, i: number): void => { const w = .15 + hash2(i, 3) * .07, h = .2 + hash2(i, 4) * .1, on = hash2(i, 5) < .55; s.box([x - w, y, z - .11], [x + w, y + h, z + .11], i % 3 ? BAKELITE : WOOD, { bevel: .02 }); s.box([x - w * .8, y + h * .55, z + .1], [x + w * .8, y + h * .88, z + .118], on ? plain(i % 2 ? [1, .62, .2] : [.4, 1, .6], { glow: .7 }) : GLASS); s.box([x - w * .75, y + .03, z + .1], [x + w * .2, y + h * .45, z + .115], OLD); s.tube([[x + w * .6, y + h * .25, z + .11], [x + w * .6, y + h * .25, z + .135]], .024, BRASS, 8, true); };
/** a coil of wire on its drum, its axle along x */
export const drum = (s: Shape, x: number, y: number, z: number, r: number, wide: number, i: number): void => { for (const e of [-1, 1]) s.tube([[x + e * wide / 2, y + r, z], [x + e * (wide / 2 + .035), y + r, z]], r, WOOD, 14, true); s.tube([[x - wide / 2, y + r, z], [x + wide / 2, y + r, z]], r * .78, [COPPER, dye(2), dye(0), DARK][i % 4]!, 14); s.tube([[x - wide / 2 - .05, y + r, z], [x + wide / 2 + .05, y + r, z]], .035, IRON, 6, true); };
const ROOM: Readonly<Record<Room, Draw>> = {
  // a wall of bolts, a counter with three unrolled on it, and a sheaf of them on end by the door
  bolts(s, bay) {
    shelves(s, -2.3, 1.9, -5.66, [.45, .95, 1.45, 1.95, 2.45], (x, y, i) => { if (hash2(bay, i) < .9) bolt(s, [x, y + .105, -5.84], [x, y + .105, -5.36 + hash2(bay, i + 50) * .1], .1, Math.floor(hash2(bay, i) * 40)); }, .225);
    s.box([-2.05, 0, -3], [.2, .88, -2.3], COATS.cloth.low, { bevel: .02 }); s.box([-2.12, .88, -3.07], [.27, .94, -2.2], WOOD, { bevel: .015 }); for (const [i, x] of [-1.7, -1.05, -.35].entries()) { bolt(s, [x - .28, 1.03, -2.75], [x + .28, 1.03, -2.75], .09, i * 3 + bay); s.box([x - .27, .945, -2.7], [x + .27, .955, -2.21], dye(i * 3 + bay)); hung(s, [x - .27, x + .27], .95, .42 + i * .12, -2.18, dye(i * 3 + bay), { folds: 4, deep: .03, seed: i, fine: .6 }); }
    for (let i = 0; i < 6; i++) { const x = 1.35 + (i % 3) * .24, z = -1.25 - Math.floor(i / 3) * .3; bolt(s, [x, .03, z], [x + .05, 1.25 + (i * 5 % 4) * .12, z - .08], .095, i + 5 - bay); } bulb(s, -.9, 2.55, -2, COATS.cloth.lamp, 21); bulb(s, .3, 2.9, -4.4, COATS.cloth.lamp, 14);
  },
  // three heads that wear what is nearly ready, a mirror in three wings, a rail of suits
  fitting(s) {
    for (const [i, [x, z]] of ([[-1.6, -1.2], [-.95, -1.5], [1.55, -1.3]] as const).entries()) s.at([x, 0, z], i * 20 - 15, () => { turned(s, [0, 0, 0], [[.2, 0], [.18, .03], [.03, .06], [.025, .8]], OLD, 10); turned(s, [0, .78, 0], [[.03, 0], [.17, .03], [.19, .12], [.135, .3], [.2, .5], [.21, .58], [.09, .68], [.055, .72], [.05, .8], [.01, .82]], i === 1 ? LINEN : dye(i * 4), 14); s.tube([[0, 1.5, 0], [0, 1.66, 0]], .02, BRASS, 6, true); });
    for (const [x, turn] of [[-1.55, 26], [-.55, 0], [.45, -26]] as const) s.at([x, 0, -5.3], turn, () => { s.box([-.52, .1, -.04], [.52, 2.3, 0], WOOD, { bevel: .015 }); s.box([-.44, .2, 0], [.44, 2.2, .012], plain([.42, .46, .46], { metal: 1, wet: 1 }), { skip: 'z' }); });
    s.tube([[-1.95, 1.75, -3], [-1.95, 1.75, -4.6]], .02, BRASS, 6, true); for (const z of [-3, -4.6]) s.tube([[-1.95, 0, z], [-1.95, 1.75, z]], .022, BRASS, 6); for (let i = 0; i < 7; i++) { const z = -3.15 - i * .22; s.box([-2.15, .75, z - .05], [-1.75, 1.62, z + .05], i % 3 ? plain([.05 + i * .008, .05, .07]) : dye(i), { bevel: .045 }); }
    s.box([-.95, 0, -4.4], [-.1, .16, -3.6], COATS.cloth.low, { bevel: .02 }); bulb(s, -.5, 2.6, -2.2, COATS.cloth.lamp, 20); bulb(s, -.5, 2.9, -4.5, COATS.cloth.lamp, 16);
  },
  // four of the machines whose hum the street has its name from, two by two, thread over them and cut pieces under
  machines(s, bay) {
    for (const [i, [x, z]] of ([[-1.35, -1.75], [.75, -1.75], [-1.35, -3.75], [.75, -3.75]] as const).entries()) { sews(s, x, z, 180, i + bay); s.tube([[x - .5, 1.65, z + .1], [x + .5, 1.65, z + .1]], .012, STEEL, 5); for (const e of [-.5, .5]) s.tube([[x + e, 1.65, z + .1], [x + e, CEILING - .5, z + .1]], .006, DARK, 3); for (let k = 0; k < 4; k++) turned(s, [x - .36 + k * .24, 1.66, z + .1], [[.05, 0], [.045, .02], [.025, .16], [.01, .17]], dye(k * 3 + i - bay), 8); s.box([x + .66, 0, z - .2], [x + 1.02, .42, z + .2], plain([.34, .24, .13]), { bevel: .02 }); ball(s, [x + .84, .42, z], .19, dye(i * 2 + bay), 7, .5); }
    shelves(s, -2.3, .7, -5.72, [.5, 1.1, 1.7], (x, y, i) => { const h = .12 + hash2(bay * 3, i) * .3; s.box([x - .19, y, -5.86], [x + .19, y + h, -5.55], dye(Math.floor(hash2(bay, i) * 30)), { bevel: .03 }); }, .46); strip(s, -.3, -2, 2.4, [1, .82, .58], 20); strip(s, -.3, -4.5, 2, [1, .82, .58], 15);
  },
  // irons on a long board, steam out of the wall, shirts on two rails
  press(s) {
    s.box([-2, .8, -3.1], [.4, .87, -2.3], LINEN, { bevel: .02 }); for (const x of [-1.9, .3]) for (const z of [-3, -2.4]) s.box([x - .03, 0, z - .03], [x + .03, .8, z + .03], STEEL); for (const [i, x] of [-1.5, -.2].entries()) { s.box([x - .08, .875, -2.8], [x + .08, .95, -2.5], CHROME, { bevel: .02 }); s.tube([[x, 1.0, -2.76], [x, 1.03, -2.56]], .018, BAKELITE, 6, true); s.tube([[x, 1.02, -2.78], [x + .1, 1.7, -3], [x, CEILING - .3, -3.2]], .012, DARK, 5); s.box([x + .2, .875, -2.95], [x + .75, .9, -2.4], dye(i * 5 + 1)); }
    s.tube([[-2.1, 3.3, -5.6], [1.9, 3.3, -5.6]], .07, COPPER, 9); s.tube([[-1.9, .1, -5.6], [-1.9, 3.3, -5.6]], .07, COPPER, 9); turned(s, [-1.35, .05, -5.35], [[.34, 0], [.36, .1], [.36, 1.1], [.2, 1.35], [.05, 1.4]], COPPER, 16); s.tube([[-1.35, .75, -5], [-1.35, .75, -4.97]], .09, plain([.7, .72, .68], { glow: .1 }), 10, true);
    for (const z of [-1.2, -4.4]) { s.tube([[-aside(z), 2.65, z], [aside(z), 2.65, z]], .02, STEEL, 5); for (let i = 0; i < 9; i++) { const x = -1.8 + i * .42; if (z < -4 || x > .2) hung(s, [x - .17, x + .17], 2.6, 1.55, z, i % 4 === 1 ? dye(i) : LINEN, { folds: 3, deep: .05, seed: i, fine: .6 }); } } strip(s, -.6, -2.7, 2, [1, .86, .66], 20); bulb(s, .6, 2.9, -4.9, [1, .75, .45], 10);
  },
  // the long table: chalked cloth, paper patterns, shears; patterns on hooks behind it
  cutting(s) {
    s.box([-2, .82, -4.2], [.9, .88, -2.6], WOOD, { bevel: .015 }); for (const x of [-1.9, .8]) for (const z of [-4.1, -2.7]) s.box([x - .04, 0, z - .04], [x + .04, .82, z + .04], OLD); s.box([-1.95, .885, -4.1], [.6, .9, -2.75], dye(2)); for (const [x, z, w, d, t] of [[-1.4, -3.5, .3, .42, 8], [-.6, -3.3, .24, .4, -12], [.1, -3.6, .3, .3, 20]] as const) s.at([x, .902, z], t, () => { s.box([-w, 0, -d], [w * .8, .004, d], plain([.62, .54, .38])); }); s.tube([[-.1, .92, -2.9], [.18, .92, -3.05]], .014, CHROME, 4); bolt(s, [.72, .98, -4], [.72, .98, -2.85], .09, 2);
    for (let i = 0; i < 8; i++) { const x = -2 + i * .46; s.box([x - .15, 1.35 + (i % 2) * .1, -DEEP + .04], [x + .15, 2.55, -DEEP + .055], plain(i % 3 ? [.6, .5, .34] : [.5, .42, .3])); s.tube([[x, 2.6, -DEEP], [x, 2.6, -DEEP + .1]], .012, BRASS, 5, true); } strip(s, -.5, -3.4, 2.4, [1, .84, .6], 22);
  },
  // sets from floor to ceiling, half of them on, and a counter with the best
  radios(s, bay) {
    shelves(s, -2.35, 1.95, -5.7, [.35, .85, 1.35, 1.85, 2.35], (x, y, i) => { if (hash2(bay, i) < .92) radio(s, x, y, -5.68, i - bay); }, .42, STEEL); for (const e of [-1]) for (let i = 0; i < 8; i++) { const z = -3 - (i % 4) * .52, y = 1.15 + Math.floor(i / 4) * .5; s.at([e * (aside(z) - .14), 0, z], -e * 90, () => { if (i < 4) { s.box([-.26, 1.12, -.12], [.26, 1.15, .14], STEEL); s.box([-.26, 1.62, -.12], [.26, 1.65, .14], STEEL); } radio(s, 0, y, 0, i * 3 + 7); }); }
    s.box([-2.1, 0, -2.35], [.3, .9, -1.7], COATS.wire.low, { bevel: .02 }); s.box([-2.16, .9, -2.41], [.36, .96, -1.64], STEEL, { bevel: .015 }); for (const [i, x] of [-1.75, -1.15].entries()) radio(s, x, .96, -2, i + 60); strip(s, -.7, -2.2, 1.8, [.82, .96, 1], 20); bulb(s, .5, 2.8, -4.4, [1, .72, .36], 15);
  },
  // open sets on the bench, valves alight in them, a board of dials that all want something else
  bench(s) {
    s.box([-2.2, .8, -5.8], [1.4, .87, -5], WOOD, { bevel: .015 }); for (const x of [-2.1, -.4, 1.3]) s.box([x - .04, 0, -5.7], [x + .04, .8, -5.1], STEEL); for (const [i, x] of [-1.7, -.75, .3].entries()) { s.box([x - .3, .88, -5.65], [x + .3, .94, -5.25], STEEL, { bevel: .01 }); for (let k = 0; k < 4; k++) { const q = x - .21 + k * .14; turned(s, [q, .94, -5.45], [[.03, 0], [.034, .05], [.034, .12], [.01, .16]], (i + k) % 3 ? plain([1, .48, .14], { glow: .8 }) : GLASS, 8); } }
    s.box([-2.1, 1.45, -DEEP + .02], [.9, 2.75, -DEEP + .1], STEEL, { bevel: .02 }); for (let i = 0; i < 15; i++) { const x = -1.85 + (i % 5) * .62, y = 1.68 + Math.floor(i / 5) * .4, lit = plain(i % 4 ? [1, .78, .42] : [.3, 1, .6], { glow: .45 }); s.tube([[x, y, -DEEP + .1], [x, y, -DEEP + .125]], .15, IRON, 14, true); s.tube([[x, y, -DEEP + .12], [x, y, -DEEP + .132]], .125, lit, 14, true); const a = hash2(i, 9) * 2.4 + .4; s.tube([[x, y - .03, -DEEP + .14], [x + Math.cos(a) * .1, y - .03 + Math.sin(a) * .1, -DEEP + .14]], .006, DARK, 3); }
    s.box([-2.15, .76, -2.6], [-1.15, .82, -1.3], WOOD, { bevel: .015 }); for (const z of [-2.5, -1.4]) s.box([-2.05, 0, z - .03], [-1.25, .76, z + .03], STEEL); radio(s, -1.65, .82, -1.7, 4); s.tube([[-1.6, .82, -2.35], [-1.6, 1.3, -2.35], [-1.35, 1.45, -2.2]], .014, CHROME, 5); bulb(s, -.5, 2.5, -4.5, [1, .8, .5], 17); strip(s, .3, -2.4, 1.8, [.82, .96, 1], 17);
  },
  // drums and hanks of wire, and in between what they have thrown about: somebody holds it
  coils(s, bay) {
    const odd = bay % 2 !== 0; for (const [i, [x, y, z, r]] of ([[-1.75, 0, -4.9, .55], [-1.75, 1.1, -4.9, .42], [-.95, 0, -5.1, .48], [1.45, 0, -4.6, .5]] as const).entries()) drum(s, x, y, z, r, .6, i + (odd ? 1 : 0)); for (const e of [-1, 1]) for (let i = 0; i < 5; i++) { const z = -1.2 - i * .6, x = e * (aside(z) - .07); s.at([x, 2.2 + (i % 2) * .35, z], -e * 90, () => { s.tube(Array.from({ length: 13 }, (_, k): V3 => { const a = k / 12 * Math.PI * 2; return [Math.cos(a) * .2, Math.sin(a) * .27 - .27, .02 + (k % 2) * .03]; }), .045, [COPPER, dye(0), DARK, dye(4)][(i + (e > 0 ? 1 : 0)) % 4]!, 6); s.tube([[0, .02, -.06], [0, .02, .1]], .015, IRON, 5, true); }); }
    shelves(s, -.4, 1.9, -5.74, [1.25, 1.8, 2.35], (x, y, i) => { if (hash2(bay, i) < .75) s.tube([[x, y, -5.72], [x, y + .22, -5.72]], .09, [COPPER, dye(i), DARK][i % 3]!, 9, true); }, .24, STEEL); strip(s, -.3, -1.8, 2, odd ? [1, .5, .3] : [.8, .95, 1], 18); bulb(s, .4, 2.8, -4, [1, .6, .3], 13);
  },
  // burners in a row, blue and gold; tubes in a rack; and on the back wall everything they have tried, still burning
  bender(s) {
    s.box([-2.1, .8, -3], [.4, .86, -2], STEEL, { bevel: .015 }); for (const x of [-2, .3]) for (const z of [-2.9, -2.1]) s.box([x - .035, 0, z - .035], [x + .035, .8, z + .035], IRON); for (const [i, x] of [-1.7, -.9, -.1].entries()) { s.box([x - .22, .86, -2.6], [x + .22, .98, -2.45], BRASS, { bevel: .01 }); for (let k = 0; k < 7; k++) turned(s, [x - .19 + k * .063, .98, -2.525], [[.02, 0], [.024, .06], [.003, .2 + (k % 3) * .03]], plain(k % 2 ? [.2, .5, 1] : [1, .6, .2], { glow: 1 }), 5); s.lamp({ at: [x, 1.3, -2.5], colour: [.6, .7, 1], power: 5, reach: 3, kind: 'room', inside: true }); if (i < 2) s.tube([[x - .5, 1.22, -2.52], [x, 1.18, -2.52], [x + .12, 1.35, -2.52]], .013, GLASS, 5); }
    for (let i = 0; i < 16; i++) s.tube([[-2.2 + (i % 8) * .09, .05, -4.2 - Math.floor(i / 8) * .15], [-2.3 + (i % 8) * .09, 2.55, -4.5 - Math.floor(i / 8) * .15]], .013, i % 5 ? GLASS : plain(TUBES[i % 6]!, { glow: .8 }), 5); s.box([-2.35, .7, -4.45], [-1.45, .74, -4.05], IRON); s.box([-2.35, 1.9, -4.75], [-1.45, 1.94, -4.35], IRON);
    const z = -DEEP + .1; s.box([-1.3, 1, -DEEP + .01], [1.8, 3.6, -DEEP + .05], DARK); const round = (x: number, y: number, r: number, n: number, k = 24, q = 0): void => { s.tube(Array.from({ length: k + 1 }, (_, i): V3 => { const a = i / k * Math.PI * 2 + q, w = q ? (i % 2 ? r * .42 : r) : r; return [x + Math.cos(a) * w, y + Math.sin(a) * w, z]; }), .018, plain(TUBES[n]!, { glow: .95 }), 6); };
    round(-.75, 3, .38, 0); round(-.75, 3, .26, 2); round(.25, 3.05, .42, 2, 10, Math.PI / 2); round(1.25, 2.9, .4, 4); round(1.25, 2.9, .18, 3); s.tube(Array.from({ length: 25 }, (_, i): V3 => [-1.1 + i * .115, 2.25 + Math.sin(i * .9) * .16, z]), .018, plain(TUBES[1]!, { glow: .95 }), 6); s.tube([[-1, 1.7, z], [-.4, 1.95, z], [.1, 1.55, z], [.7, 1.95, z], [1.2, 1.55, z], [1.6, 1.8, z]], .018, plain(TUBES[5]!, { glow: .95 }), 6); s.tube([[-1.1, 1.3, z], [1.6, 1.3, z]], .018, plain(TUBES[0]!, { glow: .95 }), 6);
    for (const [x, y, n] of [[-.6, 2.7, 0], [1.1, 2.6, 4], [.2, 1.7, 1]] as const) s.lamp({ at: [x, y, z + .9], colour: TUBES[n]!, power: 12, reach: 6, kind: 'sign', inside: true });
  },
  // the way out through the wall: a lamp each side, and boards with who lives in the tower
  door(s, bay) {
    for (const e of [-1, 1]) for (const [k, z] of [-1.4, -4.4].entries()) { const x = e * (aside(z) - .05); s.box([x - .05, 2.1, z - .12], [x + .05, 2.6, z + .12], plain([1, .74, .42], { glow: .8 }), { bevel: .02 }); if (e < 0) s.lamp({ at: [0, 2.6, z], colour: [1, .72, .42], power: 18, reach: 7, kind: 'room', inside: true }); if (!k) s.at([x, 1.45, z - 1.5], -e * 90, () => { s.box([-.7, 0, 0], [.7, 1.3, .05], OLD, { bevel: .01 }); for (let i = 0; i < 12; i++) s.box([-.62 + (i % 3) * .43, .1 + Math.floor(i / 3) * .3, .05], [-.27 + (i % 3) * .43, .3 + Math.floor(i / 3) * .3, .062], i % 4 ? BRASS : LINEN); }); }
    if (bay === -122) drum(s, 1.6, 0, -5.2, .45, .5, 0);
  },
};
export const room = (s: Shape, bay: number): void => { const kind = ROOMS_AT[bay]!; shell(s, bay, kind === 'door'); ROOM[kind](s, bay); };
/** what of it stands in his way: x0, x1, height, z0, z1 */
export const STANDS: Readonly<Record<Room, readonly (readonly [x0: number, x1: number, y: number, z0: number, z1: number])[]>> = {
  bolts: [[-2.35, 1.95, 2.9, -5.95, -5.35], [-2.12, .27, .94, -3.07, -2.2], [1.25, 1.95, 1.3, -1.7, -1.1]], fitting: [[-2.1, .95, 2.3, -5.6, -4.95], [-2.2, -1.7, 1.75, -4.65, -2.95]], machines: [[-1.87, .19, .8, -2, -1.5], [.23, 1.8, .8, -2, -1.5], [-1.87, .19, .8, -4, -3.5], [.23, 1.8, .8, -4, -3.5], [-2.35, .75, 2.2, -5.95, -5.5]],
  press: [[-2, .4, .9, -3.1, -2.3], [-1.75, -.95, 1.45, -5.75, -4.95]], cutting: [[-2, .9, .9, -4.2, -2.6]], radios: [[-2.4, 2, 2.9, -5.92, -5.5], [-2.16, .36, .96, -2.41, -1.64]], bench: [[-2.2, 1.4, .9, -5.8, -5], [-2.15, -1.15, .85, -2.6, -1.3]],
  coils: [[-2.1, -1.4, 2, -5.4, -4.3], [-1.3, -.6, 1, -5.6, -4.6], [1.1, 1.8, 1, -5.1, -4.1]], bender: [[-2.1, .4, 1, -3, -2]], door: [],
};

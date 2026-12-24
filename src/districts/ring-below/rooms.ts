// The open rooms of the three turns: where the city left a gap between two houses. In a bay's own metres: z -.3 the street's edge, z -6 the back wall.
import { ROOMS } from '../../look/parts/panes';
import { window } from '../../look/parts/parts';
import type { Shape, V3 } from '../../look/parts/shape';
import { hash2 } from '../../core/rng';
import { ball, bowl, can, hung, plain, turned, type RGB } from '../../look/things/make';
import { aside } from '../white-wards/where';
import { BRASS, CHROME, CLAY, COATS, COPPER, DARK, EMBER, IRON, LINEN, OLD, STEEL, WOOD } from './paint';
import { CEILING, DEEP, ROOMS_AT, tradeOf, type Room } from './where';

type Draw = (s: Shape, bay: number) => void;
/** a bulb under a tin shade, on its cord */
const bulb = (s: Shape, x: number, y: number, z: number, colour: RGB, power: number, reach = 6.5): void => { s.tube([[x, CEILING, z], [x, y + .1, z]], .008, DARK, 4); s.tube([[x, y + .1, z], [x, y, z]], .17, IRON, 10); s.tube([[x, y + .05, z], [x, y - .03, z]], .05, plain(colour, { glow: 1 }), 7, true); s.lamp({ at: [x, y - .25, z], colour, power, reach, kind: 'room', inside: true }); };
/** floor, ceiling, three walls, and at the back a window to somebody's home */
function shell(s: Shape, bay: number): void {
  const c = COATS[tradeOf(bay)], a = aside(-.3), b = aside(-DEEP), y = .025, z0 = -.3, z1 = -DEEP, band = 1.25;
  s.quad([-a, y, z0], [a, y, z0], [b, y, z1], [-b, y, z1], c.floor); s.quad([-b, CEILING, z1], [b, CEILING, z1], [a, CEILING, z0], [-a, CEILING, z0], c.walls[1]!);
  const wall = (p: V3, q: V3): void => { const at = (v: V3, k: number): V3 => [v[0], k, v[2]]; s.quad(at(p, y), at(q, y), at(q, band), at(p, band), c.low); s.quad(at(p, band), at(q, band), at(q, band + .05), at(p, band + .05), c.line); s.quad(at(p, band + .05), at(q, band + .05), at(q, CEILING), at(p, CEILING), c.inside, { v0: band }); };
  wall([-a, 0, z0], [-b, 0, z1]); wall([-b, 0, z1], [b, 0, z1]); wall([b, 0, z1], [a, 0, z0]);
  s.at([0, 0, z1 + .16], 0, () => { window(s, { at: [1.2, 2.2], wide: 1.1, tall: 1.3, lit: .8, room: ROOMS.corridor, tint: c.frame }); });
  for (const z of [-1.7, -3.9]) s.box([-aside(z) - .02, CEILING - .16, z - .07], [aside(z) + .02, CEILING, z + .07], OLD, { bevel: .015 });
}
const shelves = (s: Shape, x0: number, x1: number, z: number, ys: readonly number[], put: (x: number, y: number, i: number) => void, every = .34): void => { for (const x of [x0, x1]) s.box([x - .03, 0, z - .16], [x + .03, ys.at(-1)! + .35, z + .16], OLD); ys.forEach((y, j) => { s.box([x0, y - .03, z - .17], [x1, y, z + .17], WOOD); for (let x = x0 + .22, i = 0; x < x1 - .12; x += every, i++) put(x, y, j * 20 + i); }); };
/** a stack of folded linen, one piece of it in colour now and then */
const stack = (s: Shape, x: number, y: number, z: number, n: number, seed: number): void => { for (let i = 0; i < n; i++) { const k = hash2(seed, i) * .03; s.box([x - .17 + k, y + i * .062, z - .13], [x + .15 + k, y + i * .062 + .056, z + .13], i === seed % 5 ? plain([.16, .38, .5]) : LINEN, { bevel: .014 }); } };
export const herbs: readonly RGB[] = [[.05, .075, .022], [.13, .07, .022], [.085, .03, .03], [.15, .105, .04], [.06, .042, .06]];
/** a bunch that hangs head down: tied stalks, leaves, and a point */
export const bunch = (s: Shape, at: V3, long: number, wide: number, i: number): void => { const c = plain(herbs[(i % 5 + 5) % 5]!, { grime: .5 }), tie = plain([.3, .2, .09]); turned(s, at, [[.01, -long], [wide * .6, -long * .9], [wide, -long * .66], [wide * .75, -long * .4], [.03, -long * .16], [.018, 0]], c, 7, { paints: [c, c, c, c, tie] }); };
const ROOM: Readonly<Record<Room, Draw>> = {
  // two coppers as high as one's hip, a fire under each, a paddle in the first
  coppers(s, bay) {
    for (const [x, z] of [[-1.25, -2.7], [.75, -3.3]] as const) { s.tube([[x, .02, z], [x, .5, z]], .78, COATS.wash.low, 16); s.tube([[x, .5, z], [x, 1.02, z]], .72, COPPER, 18); s.tube([[x, 1.0, z], [x, 1.07, z]], .76, BRASS, 18); s.tube([[x, .9, z], [x, .94, z]], .7, plain([.55, .62, .62], { wet: 1 }), 16, true); for (const k of [-.3, .05, .34]) ball(s, [x + k, .95, z + k * .7], .19, LINEN, 7, .45); s.box([x - .24, .1, z + .7], [x + .24, .4, z + .8], DARK); s.box([x - .19, .13, z + .79], [x + .19, .3, z + .815], EMBER); s.lamp({ at: [x, .4, z + 1.2], colour: [1, .42, .12], power: 9, reach: 3.5, kind: 'room', inside: true }); s.tube([[x, .5, z - .74], [x, 3.6, z - .8], [x + .3, CEILING - .1, z - 1.2]], .11, STEEL, 8); }
    s.tube([[-1.0, .8, -2.5], [-.55, 2.05, -1.95]], .025, WOOD, 6, true); shelves(s, -2.2, .9, -5.75, [.9, 1.5, 2.1], (x, y, i) => { if (hash2(bay, i) < .75) stack(s, x, y, -5.75, 2 + (i % 4), i + bay * -3); }); bulb(s, -.3, 2.75, -1.5, [1, .78, .5], 16); bulb(s, .4, 2.9, -4.6, [1, .78, .5], 11);
  },
  // the mangle, and sheets that dry over it on five bars
  mangle(s) {
    for (const x of [-1.75, .15]) { s.box([x - .06, 0, -3.1], [x + .06, 1.55, -2.5], IRON, { bevel: .02 }); s.box([x - .1, 0, -3.3], [x + .1, .09, -2.3], IRON, { bevel: .02 }); } for (const [y, r] of [[.92, .13], [1.2, .13]] as const) s.tube([[-1.72, y, -2.8], [.12, y, -2.8]], r, LINEN, 14, true); s.box([-1.7, .8, -2.65], [.1, .84, -2.05], WOOD, { bevel: .01 });
    s.tube(Array.from({ length: 17 }, (_, i): V3 => [.3, 1.1 + Math.sin(i / 8 * Math.PI) * .42, -2.8 + Math.cos(i / 8 * Math.PI) * .42]), .025, STEEL, 6); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; s.tube([[.3, 1.1, -2.8], [.3, 1.1 + Math.sin(a) * .42, -2.8 + Math.cos(a) * .42]], .013, STEEL, 4); }
    for (const [i, z] of [-1.5, -3.6, -4.3, -5].entries()) { s.tube([[-aside(z), 3.7, z], [aside(z), 3.7, z]], .025, WOOD, 6); for (const [x0, x1] of i ? [[-2.1, -.4], [-.2, 1.7]] as const : [[.6, 1.9]] as const) hung(s, [x0, x1], 3.72, 1.7 + (i % 2) * .25, z, i === 2 ? plain([.2, .42, .55], { glow: .01 }) : { ...LINEN, glow: .012 }, { folds: 4, deep: .04, seed: i * 7, fine: .8 }); } bulb(s, -.8, 2.6, -1.9, [1, .84, .62], 17); bulb(s, 1.5, 2.7, -4, [1, .84, .62], 9);
  },
  // the long table and the wall of parcels, one for each ward and each house
  folding(s, bay) {
    s.box([-1.95, .82, -2.5], [.7, .88, -1.5], WOOD, { bevel: .015 }); for (const x of [-1.85, .6]) for (const z of [-2.4, -1.6]) s.box([x - .04, 0, z - .04], [x + .04, .82, z + .04], OLD); for (const [i, x] of [-1.6, -1.1, -.1, .35].entries()) stack(s, x, .88, -2.15 + (i % 2) * .2, 3 + i * 2 % 5, i + 4); s.box([-.85, .885, -2.35], [-.3, .9, -1.65], LINEN);
    shelves(s, -2.35, 1.9, -5.72, [.4, .95, 1.5, 2.05], (x, y, i) => { const q = hash2(bay * 3, i); if (q < .82) s.box([x - .13, y, -5.86], [x + .13, y + .2 + q * .14, -5.6], q < .5 ? plain([.36, .25, .13]) : q < .66 ? LINEN : plain([.12, .3, .42]), { bevel: .02 }); }, .31); bulb(s, -.6, 2.35, -2, [1, .84, .62], 20); bulb(s, .3, 2.9, -4.6, [1, .84, .62], 10);
  },
  // a wall of a hundred small drawers, and the counter before it
  drawers(s, bay) {
    const w = 3.7, x0 = -2.05, nx = 12, ny = 8, z = -4.3; s.box([x0 - .06, 0, z - .35], [x0 + w + .06, 2.75, z], OLD, { bevel: .015 }); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const a = x0 + w * i / nx, y = .5 + j * .27, out = hash2(bay * 40 + i, j) < .05 ? .16 : 0; s.box([a + .015, y + .015, z - .01], [a + w / nx - .015, y + .255, z + .025 + out], (i + j) % 7 ? WOOD : { ...WOOD, tint: [1.3, .8, .36] }, { skip: 'z' }); s.box([a + w / nx / 2 - .02, y + .1, z + .02 + out], [a + w / nx / 2 + .02, y + .14, z + .05 + out], BRASS, { skip: 'z' }); }
    for (let i = 0; i < 9; i++) can(s, [x0 + .2 + i * .41, 2.75, z - .17], .12 + (i % 3) * .02, .26 + (i % 2) * .1, i % 3 ? CLAY : plain([.3, .5, .45], { wet: .9 }), 9, DARK);
    s.box([-2.2, 0, -2.2], [.5, .92, -1.6], COATS.herb.low, { bevel: .02 }); s.box([-2.26, .92, -2.26], [.56, .98, -1.54], WOOD, { bevel: .015 }); for (const [i, x] of [-1.9, -1.45, -1].entries()) { bowl(s, [x, .98, -1.9], .17, .1, CLAY, CLAY, 10); ball(s, [x, 1.05, -1.9], .13, plain(herbs[i]!), 7, .5); }
    s.tube([[-.05, .98, -1.95], [-.05, 1.5, -1.95]], .014, BRASS, 6); s.tube([[-.36, 1.46, -1.95], [.26, 1.5, -1.95]], .011, BRASS, 5); for (const x of [-.36, .26]) { s.tube([[x, 1.47, -1.95], [x, 1.16, -1.95]], .005, DARK, 3); s.tube([[x, 1.14, -1.95], [x, 1.16, -1.95]], .11, BRASS, 10, true); } bulb(s, -.9, 2.5, -1.75, [1, .62, .26], 21); bulb(s, -.2, 2.9, -3.5, [1, .62, .26], 11);
  },
  // bundles on bars under the ceiling, trays with what is dry already
  drying(s, bay) {
    for (const [j, z] of [-1.1, -2.3, -3.5, -4.7].entries()) { s.tube([[-aside(z), 3.55, z], [aside(z), 3.55, z]], .025, WOOD, 6); for (let i = 0; i < 9; i++) { const x = -1.95 + i * .47 + hash2(bay + i, j) * .12, long = .45 + hash2(bay + i, j + 9) * .5; bunch(s, [x, 3.56, z], long + .15, .1 + hash2(i, bay) * .05, i + j * 2 - bay); } }
    for (const [x0, x1, z] of [[-2.2, -.45, -5.5], [-.1, 1.65, -5.5]] as const) for (const y of [.35, .8, 1.25, 1.7]) { s.box([x0, y - .03, z - .3], [x1, y, z + .3], OLD); for (const [i, x] of [x0 + .32, x0 + .88, x0 + 1.44].entries()) { s.tube([[x, y, z], [x, y + .05, z]], .26, WOOD, 12); s.tube([[x, y + .02, z], [x, y + .045, z]], .245, plain(herbs[(i + Math.round(y * 7) - bay) % 5]!, { grime: .5 }), 12, true); } }
    bulb(s, -.9, 2.3, -1.7, [1, .62, .26], 17); bulb(s, .6, 2.45, -4.1, [1, .66, .3], 13);
  },
  // clay pots over charcoal, in a row, each with its paper lid; a kettle of brass that serves everybody who goes by
  boiling(s, bay) {
    s.box([-2.1, 0, -1.85], [.55, .78, -1.15], COATS.herb.low, { bevel: .02 }); s.box([-2.16, .78, -1.9], [.6, .84, -1.1], plain([.12, .11, .1], { wet: .4 }), { bevel: .012 }); for (const [i, x] of [-1.85, -1.5, -1.05, -.7, -.35].entries()) { s.tube([[x, .84, -1.5], [x, .9, -1.5]], .16, DARK, 10); s.tube([[x, .87, -1.5], [x, .885, -1.5]], .145, EMBER, 10, true); can(s, [x, .9, -1.5], .13, .24, CLAY, 10, i % 2 ? plain([.5, .42, .28]) : CLAY); s.tube([[x + .13, 1.05, -1.5], [x + .28, 1.1, -1.42]], .022, CLAY, 5, true); }
    s.tube([[.12, .84, -1.5], [.12, 1.3, -1.5]], .22, BRASS, 16, true); s.tube([[.12, 1.3, -1.5], [.12, 1.42, -1.5]], .13, BRASS, 12, true); s.tube([[.3, .98, -1.4], [.44, 1.02, -1.3]], .02, BRASS, 6, true); s.lamp({ at: [-1, 1.0, -.8], colour: [1, .38, .1], power: 9, reach: 3.5, kind: 'room', inside: true });
    shelves(s, -2.35, 1.8, -5.7, [.5, 1.05, 1.6, 2.15], (x, y, i) => { const q = hash2(bay * 5, i); can(s, [x, y, -5.7], .1 + q * .05, .24 + q * .16, q < .6 ? CLAY : plain(q < .8 ? [.12, .22, .2] : [.4, .34, .2], { wet: .8 }), 8, DARK); }, .33); bulb(s, -.9, 2.4, -1.9, [1, .6, .24], 15); bulb(s, 0, 2.9, -4.4, [1, .62, .26], 11);
  },
  // two chairs before two mirrors with bulbs round them
  salon(s, bay) {
    const turn = 82.5, wall = (x: number, z: number, draw: () => void): void => { s.at([x, 0, z], turn, draw); }; for (const z of [-1.9, -3.9]) {
      wall(-aside(z) + .02, z, () => { s.box([-.62, 1.0, 0], [.62, 2.35, .05], WOOD, { bevel: .015 }); s.box([-.52, 1.1, .045], [.52, 2.25, .06], plain([.35, .42, .46], { metal: 1, wet: 1 }), { skip: 'z' }); for (let i = 0; i < 12; i++) { const a = i < 4 ? [-.57, 1.15 + i * .35] : i < 8 ? [.57, 1.15 + (i - 4) * .35] : [-.39 + (i - 8) * .26, 2.3]; ball(s, [a[0]!, a[1]!, .08], .038, plain([1, .8, .62], { glow: 1 }), 6); } s.box([-.6, .86, 0], [.6, .92, .34], CHROME, { bevel: .01 }); for (let i = 0; i < 6; i++) can(s, [-.48 + i * .17, .92, .16], .032, .13 + (i * 7 % 3) * .04, plain([[.5, .1, .15], [.1, .35, .4], [.55, .4, .1]][i % 3] as unknown as RGB, { wet: .9 }), 7, BRASS); s.lamp({ at: [0, 1.8, .7], colour: [1, .74, .58], power: 16, reach: 5, kind: 'room', inside: true }); });
      s.at([-aside(z) + 1.25, 0, z], -97.5, () => { s.tube([[0, .02, 0], [0, .07, 0]], .3, CHROME, 14, true); s.tube([[0, .07, 0], [0, .42, 0]], .07, CHROME, 10); const red = plain(bay % 2 ? [.36, .03, .05] : [.04, .22, .25], { wet: .6 }); s.box([-.27, .42, -.26], [.27, .56, .3], red, { bevel: .05 }); s.box([-.26, .56, -.34], [.26, 1.18, -.22], red, { bevel: .05 }); s.box([-.13, 1.2, -.35], [.13, 1.36, -.25], red, { bevel: .04 }); for (const x of [-.31, .31]) { s.box([x - .04, .72, -.24], [x + .04, .78, .22], CHROME, { bevel: .015 }); s.box([x - .02, .5, -.02], [x + .02, .72, .04], CHROME); } s.box([-.2, .18, .4], [.2, .22, .62], CHROME, { bevel: .01 }); });
    }
    shelves(s, -.6, 1.9, -5.72, [1.1, 1.6, 2.1], (x, y, i) => { can(s, [x, y, -5.72], .05, .2 + (i % 4) * .04, plain([[.5, .12, .2], [.1, .35, .38], [.6, .5, .3], [.3, .1, .3]][i % 4] as unknown as RGB, { wet: .9 }), 7, BRASS); }, .2); bulb(s, .3, 2.75, -2.6, [1, .62, .52], 13);
  },
  // hair on hooks, from black to red; and heads that wear it already (props.ts)
  wigs(s, bay) {
    const hair: readonly RGB[] = [[.012, .01, .012], [.05, .022, .012], [.14, .035, .015], [.3, .2, .08], [.03, .03, .05]]; for (const [j, z] of [-1.6, -3.2, -4.9].entries()) for (const e of [-1, 1]) { const x = e * (aside(z) - .09); s.at([x, 0, z], -e * 82.5, () => { s.box([-.62, 2.38, -.04], [.62, 2.46, .04], OLD); for (let i = 0; i < 6; i++) { const q = -.5 + i * .2, long = .55 + hash2(bay + i, j * 2 + e) * .75, c = plain(hair[(i + j + (e > 0 ? 2 : 0)) % 5]!, { wet: .6 }); s.tube([[q, 2.4, .05], [q, 2.3, .07], [q + .02, 2.3 - long * .6, .08], [q + .01, 2.3 - long, .05]], .055, c, 6, true); s.tube([[q, 2.33, .07], [q, 2.28, .07]], .062, plain(i % 2 ? [.5, .05, .08] : [.55, .4, .12]), 6); } }); }
    s.box([-1.9, .78, -2.7], [.4, .84, -1.95], WOOD, { bevel: .015 }); for (const x of [-1.8, .3]) for (const z of [-2.62, -2.03]) s.box([x - .035, 0, z - .035], [x + .035, .78, z + .035], OLD); shelves(s, -2.2, 1.9, -5.72, [.55, 1.15, 1.75], () => {}); bulb(s, -.8, 2.35, -2.2, [1, .66, .56], 20); bulb(s, .2, 2.9, -4.4, [1, .56, .5], 11);
  },
  // empty but for its walls and what they have thrown about (props.ts): somebody holds it
  store(s, bay) { const red: RGB = tradeOf(bay) === 'herb' ? [1, .5, .2] : [1, .42, .4]; bulb(s, -.6, 2.7, -1.6, red, 17); bulb(s, .3, 2.8, -4.3, red, 15); shelves(s, -2.3, 1.8, -5.72, [.6, 1.3, 2], (x, y, i) => { const q = hash2(bay * 7, i); if (q < .55) s.box([x - .15, y, -5.86], [x + .14, y + .16 + q * .3, -5.58], q < .3 ? OLD : plain([.3, .2, .1]), { bevel: .02 }); }, .42); },
};
export const room = (s: Shape, bay: number): void => { shell(s, bay); ROOM[ROOMS_AT[bay]!](s, bay); };
/** what of it stands in his way: x0, x1, height, z0, z1 */
export const STANDS: Readonly<Record<Room, readonly (readonly [x0: number, x1: number, y: number, z0: number, z1: number])[]>> = {
  coppers: [[-1.98, -.52, 1.07, -3.43, -1.97], [.02, 1.48, 1.07, -4.03, -2.57], [-2.25, .95, 2.4, -5.95, -5.55]], mangle: [[-1.85, .35, 1.55, -3.3, -2.05]], folding: [[-1.95, .7, .9, -2.5, -1.5], [-2.4, 1.95, 2.4, -5.92, -5.5]],
  drawers: [[-2.11, 1.71, 2.75, -4.65, -4.27], [-2.26, .56, .98, -2.26, -1.54]], drying: [[-2.25, 1.7, 1.8, -5.85, -5.2]], boiling: [[-2.16, .6, .9, -1.9, -1.1], [-2.4, 1.85, 2.4, -5.92, -5.5]],
  salon: [[-1.6, -.75, 1.2, -2.25, -1.5], [-1.85, -1, 1.2, -4.25, -3.5], [-.65, 1.95, 2.4, -5.92, -5.5]], wigs: [[-1.9, .4, .84, -2.7, -1.95], [-2.25, 1.95, 2.1, -5.92, -5.5]], store: [[-2.35, 1.85, 2.3, -5.92, -5.5]],
};

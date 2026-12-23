// The goods shed of Station Road: a long brick house with a loading dock along its front, three sliding doors, a tin roof over the dock and lamps under it.
// Drawn from the north end of its front, which looks to +z: x to the south, up to SHED.long.
import type { Solid } from '../../core/place';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { painted, plain, turned } from '../../look/things/make';
import { handcart, stack } from '../../look/things/market';
import { turned as boxTurn } from '../station-road/plan';
import { SHED, Y } from './plan';

const BRICK: Paint = { scan: 'paving-blocks', tint: [.86, .5, .38], wet: .6, grime: 1 }, STONE: Paint = { scan: 'concrete-cast', tint: [.66, .64, .6], wet: .9, grime: 1 }, FLOOR: Paint = { scan: 'concrete-stained', tint: [.7, .68, .64], wet: .8, grime: 1 }, TIN: Paint = { scan: 'metal-sheet', tint: [.42, .46, .42], wet: .8, grime: 1 }, LEAF: Paint = { scan: 'metal-green', tint: [.55, .75, .62], wet: .6, grime: 1 };
const IRON = painted([.03, .07, .055], { wet: .6 }), INSIDE: Paint = { scan: 'plaster-mossy', tint: [.34, .27, .19], glow: .012, grime: .8 }, PANE = plain([1, .66, .34], { glow: .34, wet: .5 }), YELLOW = painted([.5, .32, .03], { wet: .5 }), SHADE = plain([.03, .1, .07], { wet: .9, grime: .8 }), BULB = plain([1, .74, .42], { glow: .7 });
/** metres: the wall's height, the dock (from, to, how deep, how high), the roof over it, and how far the house goes back */
const HIGH = 6.2, DOCK = { from: 9, to: 24, deep: 2.3, high: .95 } as const, ROOF = { y: 4.75, out: 3.2 } as const, BACK = 9, UP = Y + .1;
/** the middles of the sliding doors, which of them stands open, and how wide and high they are */
export const DOORS = [11.6, 16.5, 21.4] as const, OPEN = 1, DOOR = { wide: 2.5, high: 2.7 } as const;
const L = SHED.long, B = DOCK.high;

function lamp(s: Shape, at: V3, power: number): void { turned(s, at, [[.3, 0], [.31, .012], [.23, .1], [.08, .2], [.05, .3], [0, .31]], SHADE, 14); turned(s, [at[0], at[1] - .03, at[2]], [[0, 0], [.05, .015], [.06, .08], [.03, .15]], BULB, 8); s.lamp({ at: [at[0], at[1] - .16, at[2]], colour: [1, .74, .43], power, reach: 9, kind: 'lamp' }); }
export function shed(s: Shape): void {
  s.at([SHED.x, UP, SHED.z], -90, () => {
    // the front between its doors, with a stone foot and a cap; brick piers stand before it
    const holes = DOORS.map((x) => [x - DOOR.wide / 2, x + DOOR.wide / 2] as const); let x0 = 0; for (const [a, b] of [...holes, [L, L] as const]) { s.box([x0, 0, -.3], [a, HIGH, 0], BRICK, { skip: 'yYz' }); if (b > a) { s.box([a, B + DOOR.high, -.3], [b, HIGH, 0], BRICK, { skip: 'yYz' }); s.box([a - .12, B + DOOR.high, -.06], [b + .12, B + DOOR.high + .28, .06], STONE, { bevel: .02 }); } x0 = b; }
    for (const [a, b] of [[0, DOCK.from], [DOCK.to, L]] as const) s.box([a, 0, -.02], [b, .6, .07], STONE, { bevel: .02 }); s.box([-.1, HIGH, -.4], [L + .1, HIGH + .22, .14], STONE, { bevel: .03 });
    for (const x of [.3, 4.6, 9, 14.05, 18.95, 24, L - .3]) { s.box([x - .28, 0, 0], [x + .28, HIGH - .1, .16], BRICK, { skip: 'yYz' }); s.box([x - .34, HIGH - .5, 0], [x + .34, HIGH, .22], STONE, { bevel: .02 }); }
    // side walls and the roof behind, which one sees from the stair
    for (const x of [0, L]) { const o = x ? 1 : -1; s.box([Math.min(x, x + o * .02), 0, -BACK], [Math.max(x, x + o * .02), HIGH, 0], BRICK, { skip: 'yY' }); } s.box([-.05, HIGH - .02, -BACK], [L + .05, HIGH + .1, -.4], TIN, { skip: 'y' }); for (let x = .8; x < L; x += 1.6) s.box([x - .03, HIGH + .1, -BACK], [x + .03, HIGH + .15, -.4], TIN, { skip: 'yzZ' });
    for (const x of [6.5, 14, 21.5]) { s.box([x - .5, HIGH + .1, -5], [x + .5, HIGH + .9, -4], TIN, { bevel: .03 }); s.box([x - .62, HIGH + .9, -5.12], [x + .62, HIGH + 1, -3.88], TIN, { bevel: .02 }); }
    // the dock: an edge of stone, a yellow line on it, buffers of old tyre wood, and steps at both ends
    s.box([DOCK.from, 0, 0], [DOCK.to, B - .16, DOCK.deep - .06], FLOOR, { skip: 'yYz' }); s.box([DOCK.from, B - .16, 0], [DOCK.to, B, DOCK.deep], STONE, { bevel: .02, skip: 'yz' }); s.box([DOCK.from + .05, B, DOCK.deep - .2], [DOCK.to - .05, B + .006, DOCK.deep - .08], YELLOW, { skip: 'y' });
    for (const x of DOORS) for (const e of [-.8, .8]) s.box([x + e - .11, .2, DOCK.deep - .06], [x + e + .11, B - .1, DOCK.deep + .1], IRON, { bevel: .02 });
    for (const [x, e] of [[DOCK.from, -1], [DOCK.to, 1]] as const) for (let i = 0; i < 4; i++) s.box([Math.min(x, x + e * .32 * (4 - i)), 0, .2], [Math.max(x, x + e * .32 * (4 - i)), B * (i + 1) / 5, 1.7], STONE, { skip: 'y', bevel: .012 });
    // the doors hang on a rail; the middle one is pushed aside, and light falls out of the shed
    s.box([DOCK.from + .2, B + DOOR.high + .3, .1], [DOCK.to - .2, B + DOOR.high + .4, .18], IRON, { bevel: .01 });
    DOORS.forEach((m, i) => { const x = i === OPEN ? m + DOOR.wide + .05 : m, a = x - DOOR.wide / 2 - .06, b = x + DOOR.wide / 2 + .06; s.box([a, B + .03, .09], [b, B + DOOR.high + .1, .15], LEAF, { bevel: .01 }); for (const y of [.03, 1.25, 2.6]) s.box([a, B + y, .14], [b, B + y + .13, .18], LEAF, { bevel: .008 }); for (let k = 1; k < 8; k++) { const q = a + (b - a) * k / 8; s.box([q - .012, B + .16, .148], [q + .012, B + 2.6, .17], IRON, { skip: 'yYz' }); } for (const e of [-.8, .8]) s.box([x + e - .05, B + DOOR.high + .02, .15], [x + e + .05, B + DOOR.high + .42, .2], IRON, { bevel: .01 }); });
    const m = DOORS[OPEN], a = m - DOOR.wide / 2, b = m + DOOR.wide / 2, D = -3.4; s.quad([a - .8, B, D], [b + .8, B, D], [b + .8, B + 3.4, D], [a - .8, B + 3.4, D], INSIDE); s.quad([a - .8, B, 0], [a - .8, B, D], [a - .8, B + 3.4, D], [a - .8, B + 3.4, 0], INSIDE); s.quad([b + .8, B, D], [b + .8, B, 0], [b + .8, B + 3.4, 0], [b + .8, B + 3.4, D], INSIDE); s.quad([a - .8, B, 0], [b + .8, B, 0], [b + .8, B, D], [a - .8, B, D], FLOOR); s.quad([a - .8, B + 3.4, D], [b + .8, B + 3.4, D], [b + .8, B + 3.4, 0], [a - .8, B + 3.4, 0], INSIDE);
    s.at([a - .1, B, -2.6], 0, () => stack(s, 'cartons', { seed: 5 })); s.at([b - .2, B, -2.7], 0, () => stack(s, 'crates', { seed: 9 })); lamp(s, [m, B + 2.9, -1.6], 9);
    // a row of windows over the doors and at both ends, one pane in four lit
    for (const [i, x] of [2.4, 6.8, 11.6, 16.5, 21.4, 25.2].entries()) { const w = i === 5 ? .7 : 1.1; s.box([x - w - .08, 5.02, 0], [x + w + .08, 5.12, .1], STONE, { bevel: .01 }); s.quad([x - w, 5.12, .012], [x + w, 5.12, .012], [x + w, 5.62, .012], [x - w, 5.62, .012], i % 3 === 1 ? PANE : plain([.03, .035, .04], { wet: 1 })); for (let k = 0; k <= 4; k++) s.box([x - w + w * k / 2 - .02, 5.12, .01], [x - w + w * k / 2 + .02, 5.62, .045], IRON, { skip: 'yYz' }); }
    // the small door in the north, for people, and a lamp beside it
    s.box([5.9, 0, 0], [7.1, 2.2, .04], LEAF, { bevel: .01 }); s.box([5.8, 2.2, 0], [7.2, 2.36, .12], STONE, { bevel: .01 }); s.box([5.8, 0, 0], [7.2, .12, .5], STONE, { bevel: .015 }); s.tube([[7.6, 2.9, 0], [7.6, 3.2, .3], [7.6, 3.1, .6]], .018, IRON, 5, true); lamp(s, [7.6, 2.8, .6], 30);
    // the tin roof over the dock on iron arms, with ribs and a gutter, and a lamp at each door
    const from = DOCK.from - .8, to = DOCK.to + .8, tip = ROOF.y - .42; s.quad([from, tip, ROOF.out], [to, tip, ROOF.out], [to, ROOF.y, 0], [from, ROOF.y, 0], TIN); s.quad([to, tip - .03, ROOF.out], [from, tip - .03, ROOF.out], [from, ROOF.y - .03, 0], [to, ROOF.y - .03, 0], { ...TIN, wet: 0 }); for (let x = from; x <= to + .01; x += .8) s.tube([[x, ROOF.y + .02, 0], [x, tip + .02, ROOF.out]], .022, TIN, 4);
    s.tube([[from, tip - .02, ROOF.out + .05], [to, tip - .02, ROOF.out + .05]], .06, TIN, 6, true); s.tube([[from + .1, tip, ROOF.out], [from + .1, 3, .3], [from + .1, .3, .12]], .035, TIN, 6);
    for (const x of [DOCK.from, 14.05, 18.95, DOCK.to]) { s.tube([[x, ROOF.y - .06, .1], [x, tip - .06, ROOF.out - .1]], .04, IRON, 6); s.tube([[x, 3.4, .16], [x, 3.75, 1.2], [x, tip + .08, ROOF.out - .5]], .03, IRON, 6); } for (const x of DOORS) { s.tube([[x, ROOF.y - .2, 1.7], [x, 3.95, 1.7]], .01, IRON, 4); lamp(s, [x, 3.68, 1.7], 44); }
    // goods that wait on the dock and beside it
    s.at([DOCK.from + .9, B, .75], 8, () => stack(s, 'mixed', { seed: 3 })); s.at([13.9, B, .7], -6, () => stack(s, 'crates', { seed: 14 })); s.at([19.1, B, .75], 4, () => stack(s, 'baskets', { seed: 22 })); s.at([3, 0, 1.2], 70, () => handcart(s, { seed: 6, load: 'sacks' }));
  });
}
/** the house, its dock with the steps, and the roof one can stand on; what stands on the dock */
export function shedSolids(): Solid[] {
  const rot = boxTurn(-90), box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, tone: Solid['tone'] = 'wall'): Solid => ({ x: SHED.x - (z0 + z1) / 2, y: UP + (y0 + y1) / 2, z: SHED.z + (x0 + x1) / 2, hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, hz: (z1 - z0) / 2, rot, tone });
  return [box(0, L, 0, HIGH + .1, -BACK, .05), box(DOCK.from, DOCK.to, -.2, B, 0, DOCK.deep, 'floor'), ...[0, 1, 2, 3].flatMap((i) => [box(DOCK.from - .32 * (4 - i), DOCK.from, -.2, B * (i + 1) / 5, .2, 1.7, 'floor'), box(DOCK.to, DOCK.to + .32 * (4 - i), -.2, B * (i + 1) / 5, .2, 1.7, 'floor')]),
    box(DOCK.from - .8, DOCK.to + .8, ROOF.y - .4, ROOF.y - .1, 0, ROOF.out, 'floor'), ...[DOCK.from + .9, 13.9, 19.1].map((x) => box(x - .6, x + .6, B, B + .8, .35, 1.1)), box(2.4, 3.6, 0, 1, .5, 2)];
}

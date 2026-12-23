// The market's southern end for now: a brick portal over the whole road, from the houses to the railing, and in its opening the shutter that the
// card's way puts there. When Porters' Row behind it is on main, this goes.
import type { Block } from '../../look/kit/block';
import type { Paint, V3 } from '../../look/parts/shape';
import { p } from '../../look/things/make';
import { load, roofBoard, sacks } from './made';
import { ROAD, east, spot } from './where';

/** its place along the road, the middle of its opening, and how wide and high that is (m) */
export const END = { s: -36, q: -2, wide: 8.4, high: 4.5 } as const;
const BRICK: Paint = p('paving-blocks', [1.35, .66, .48], { wet: .35, grime: .75 }), CAP: Paint = p('concrete-stained', [.92, .86, .76], { grime: .7, wet: .3 }), TIN: Paint = p('roof-tin', [.62, .72, .66], { grime: .8 }), IRON: Paint = p('metal-flaking', [.42, .36, .32], { grime: .8, wet: .3 });
/** in the portal's own metres x runs from the railing to the houses, and +z looks up the street */
const TOP = 6.6, EAST = -4, WEST = 17.5, A = -END.q - END.wide / 2, B = -END.q + END.wide / 2;
export function southEnd(b: Block): void {
  const s = b.walls;
  b.at(spot(END.s, 0), east(END.s) + 90, () => {
    s.box([EAST, -.3, -.3], [A, TOP, .1], BRICK); s.box([B, -.3, -.3], [WEST, TOP, .1], BRICK); s.box([A, END.high, -.3], [B, TOP, .1], BRICK);
    for (const x of [EAST + .2, A - .3, B + .3, 10, WEST - .2]) { s.box([x - .32, -.3, -.42], [x + .32, TOP + .25, .3], BRICK, { bevel: .02 }); s.box([x - .4, TOP + .25, -.5], [x + .4, TOP + .42, .38], CAP, { bevel: .03 }); s.box([x - .38, -.3, -.48], [x + .38, .7, .36], CAP, { bevel: .03 }); }
    s.box([A - .3, END.high, -.36], [B + .3, END.high + .34, .2], CAP, { bevel: .02 }); s.box([EAST, TOP, -.36], [WEST, TOP + .14, .16], CAP, { bevel: .02 });
    // a tin roof over the opening, on iron arms, and the freight board above
    s.quad([A - .5, END.high + .5, 1.7], [B + .5, END.high + .5, 1.7], [B + .5, END.high + 1, .1], [A - .5, END.high + 1, .1], TIN); s.quad([A - .5, END.high + .98, .1], [B + .5, END.high + .98, .1], [B + .5, END.high + .47, 1.7], [A - .5, END.high + .47, 1.7], { ...TIN, tint: [.3, .34, .31] });
    for (let x = A; x <= B + .01; x += END.wide / 4) s.tube([[x, END.high + .05, .1], [x, END.high + .44, 1.6]], .028, IRON, 6);
    b.at([(A + B) / 2, TOP - .3, .3], 0, () => roofBoard(b, 'freight', 4.4, 1.5, 83));
    for (const x of [A + 1.6, B - 1.6]) { const at: V3 = [x, END.high + .2, 1.1]; s.tube([[x, at[1], at[2]], [x, at[1] + .18, at[2]]], .2, { scan: 'metal-green', tint: [.9, 1, .9], grime: .5 }, 12, true); s.lamp({ at: [x, at[1] - .2, at[2]], colour: [1, .76, .46], power: 70, reach: 10, kind: 'lamp' }); }
    // loads that wait for the shutter to go up
    b.at([B + 1.5, 0, 1], 0, () => sacks(b, { wide: 3, high: 5, seed: 91 })); load(b, 'bale', [A - .9, 0, .9], 15, 7); load(b, 'bale', [A - .8, .55, .85], 33, 8); load(b, 'basket', [B + 3.1, 0, 1.1], 60, 9);
  });
}
/** its two wings as solid things; the shutter brings its own */
export function endStops(): { at: V3; half: [number, number, number]; turn: number }[] {
  const wing = (a: number, z: number): { at: V3; half: [number, number, number]; turn: number } => { const v = spot(END.s, -(a + z) / 2); return { at: [v[0], ROAD - .3, v[2]], half: [(z - a) / 2, 3.6, .25], turn: east(END.s) + 90 }; };
  return [wing(EAST, A), wing(B, WEST)];
}

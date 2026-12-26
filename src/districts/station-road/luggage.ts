// Left luggage: a counter on the pavement north of the station where what nobody has fetched is sold, to whoever waits for a train. Coats on a rail, cases that
// were never opened by their owners, and on the counter what was in them. Who sells stands in people.ts (`trader-keeper`), what he sells is the shops'.
import type { Solid } from '../../core/place';
import type { Block } from '../../look/kit/block';
import type { Paint, V3 } from '../../look/parts/shape';
import { BARE, BLACK, BRASS, dyed, DARK, painted, plain, RED_WOOD, turned, WOOD, worn } from '../../look/things/make';
import { shade } from './road';
import { striped } from './stall';
import { VERGE, on } from './things';

/** the counter's middle on the pavement and how it is turned: half to the road, half to whoever comes up from the south */
export const LUGGAGE = (() => { const { at, turn } = on(59.8, 5.9, VERGE); return { at, turn: turn + 30, half: [1.25, .46, .32] as const }; })();
/** a place as the counter stands: metres to the right for whoever looks at it, and towards him; and which way that is (rad) */
export const byLuggage = (x: number, z: number): V3 => { const t = LUGGAGE.turn * Math.PI / 180, { at } = LUGGAGE; return [at[0] + Math.cos(t) * x + Math.sin(t) * z, at[1], at[2] - Math.sin(t) * x + Math.cos(t) * z]; };
export const LOOKS_OUT = LUGGAGE.turn * Math.PI / 180;

const CANVAS: Paint = { scan: 'plain', tint: [.025, .06, .14], wet: .5, grime: .7 }, PALE: Paint = { scan: 'plain', tint: [.42, .42, .38], wet: .5, grime: .7 }, HIDE = plain([.1, .043, .02], { wet: .4, grime: .5 }), TAN = plain([.3, .17, .08], { wet: .35, grime: .5 }), GREEN = plain([.026, .05, .037], { wet: .4, grime: .5 }), TAG = plain([.55, .49, .36]), STRAW = plain([.42, .31, .14], { grime: .4 });
const COATS: readonly Paint[] = ([[.05, .07, .12], [.2, .06, .05], [.13, .12, .1], [.04, .1, .09], [.24, .15, .07], [.06, .055, .06], [.1, .05, .09]] as const).map((c) => dyed([...c], { grime: .4 }));

export function luggage(b: Block): void {
  const s = b.walls, W = LUGGAGE.half[0]; b.at(LUGGAGE.at, LUGGAGE.turn, () => {
    // two old trunks under a door for a counter
    for (const [x, paint] of [[-.62, HIDE], [.62, GREEN]] as const) { s.box([x - .56, 0, -.3], [x + .56, .86, .28], paint, { bevel: .025 }); for (const y of [.03, .58, .8]) s.box([x - .57, y, -.31], [x + .57, y + .045, .29], DARK, { bevel: .004 }); for (const u of [-.42, .42]) s.box([x + u - .025, 0, .28], [x + u + .025, .86, .296], DARK); s.box([x - .05, .5, .28], [x + .05, .62, .305], BRASS, { bevel: .006 }); }
    worn(s, [-W, .86, -.32], [W, .92, .34], RED_WOOD, BARE, .012);
    // on it: a case that stands open, boots, two hats, gloves, a clock that has stopped, something long in a cloth
    s.at([-.72, .92, -.02], 0, () => { s.box([-.3, 0, -.2], [.3, .12, .2], TAN, { bevel: .012 }); s.box([-.27, .1, -.17], [.27, .135, .17], dyed([.32, .29, .22]), { bevel: .01 }); s.box([-.24, .13, -.14], [.02, .17, .14], COATS[1]!, { bevel: .014 }); s.box([.05, .13, -.12], [.25, .16, .12], COATS[0]!, { bevel: .012 }); s.box([-.3, .11, -.235], [.3, .5, -.19], TAN, { bevel: .012 }); for (const x of [-.17, .17]) s.box([x - .018, .12, .2], [x + .018, .05, .207], BRASS); });
    for (const x of [-.18, -.03]) s.at([x, .92, .06], 8, () => { s.box([-.05, 0, -.12], [.05, .03, .15], BLACK, { bevel: .01 }); s.box([-.046, .03, -.02], [.046, .1, .14], HIDE, { bevel: .025 }); s.box([-.045, .03, -.12], [.045, .3, 0], HIDE, { bevel: .025 }); });
    turned(s, [.34, .92, -.04], [[.19, 0], [.2, .008], [.1, .03], [.09, .12], [.05, .15], [0, .155]], STRAW, 20); turned(s, [.35, .985, -.03], [[.17, 0], [.18, .008], [.095, .03], [.085, .11], [.04, .135], [0, .14]], dyed([.045, .04, .045]), 20);
    s.at([.75, .92, .1], 24, () => { for (const x of [-.06, .06]) s.box([x - .045, 0, -.1], [x + .045, .028, .1], TAN, { bevel: .012 }); }); turned(s, [.98, .92, -.12], [[.07, 0], [.075, .01], [.06, .05], [.075, .16], [.05, .2], [0, .21]], BRASS, 14); s.box([.93, .99, -.045], [1.03, 1.08, -.04], TAG, { bevel: .003 });
    s.tube([[.3, .95, .24], [1.12, .95, .2]], .028, dyed([.24, .2, .13]), 7, true); s.tube([[1.12, .95, .2], [1.2, .95, .196]], .014, BRASS, 6, true);
    // the rail with coats behind him, each with its paper tag, and shelves of small cases beside it
    s.tube([[-1.3, 1.78, -1.55], [.35, 1.78, -1.55]], .018, DARK, 7, true); for (const [i, paint] of COATS.entries()) { const x = -1.14 + i * .22, long = .85 + (i * 5 % 3) * .1; s.at([x, 1.72, -1.55], 78 + (i % 3) * 6, () => { s.box([-.21, -.13, -.035], [.21, -.03, .035], paint, { bevel: .03 }); s.box([-.19, -long, -.05], [.19, -.1, .05], paint, { bevel: .035 }); for (const e of [-1, 1]) s.box([e * .235 - .045, -.62, -.04], [e * .235 + .045, -.06, .04], paint, { bevel: .03 }); s.tube([[0, -.03, 0], [0, .03, 0], [.02, .07, 0]], .006, DARK, 4); s.box([.2, -.32, .05], [.25, -.24, .053], TAG); }); }
    for (const y of [.35, .95, 1.55]) { s.box([.5, y, -1.72], [1.38, y + .03, -1.32], WOOD, { bevel: .004 }); for (const [i, [w, h, paint]] of ([[.34, .24, HIDE], [.4, .3, y > 1 ? GREEN : TAN]] as const).entries()) s.box([.55 + i * .4, y + .03, -1.68], [.55 + i * .4 + w, y + .03 + h, -1.4], paint, { bevel: .018 }); s.box([.68, y + .07, -1.4], [.76, y + .17, -1.397], TAG); }
    // canvas over all of it on four posts, and one lamp
    const P: readonly V3[] = [[-1.5, 2.72, -1.8], [1.5, 2.72, -1.8], [1.5, 2.38, .62], [-1.5, 2.38, .62]]; for (const [x, y, z] of P) s.box([x - .03, 0, z - .03], [x + .03, y, z + .03], WOOD, { bevel: .006 }); for (const x of [.5, 1.38]) s.box([x - .02, 0, -1.72], [x + .02, 1.58, -1.68], WOOD);
    s.at([0, 2.78, -1.9], 0, () => striped(s, 3.3, 2.7, .36, [CANVAS, PALE])); shade(s, [.1, 2.02, -.25], 20, 4.5);
    // a board on the post with a painted case on it: there is no word on it that he would have to read
    s.box([-1.78, 1.42, .6], [-1.16, 1.92, .64], painted([.3, .22, .1], { grime: .6 }), { bevel: .008 }); s.box([-1.64, 1.52, .64], [-1.3, 1.74, .652], painted([.2, .04, .025]), { bevel: .006 }); s.tube([[-1.54, 1.74, .646], [-1.54, 1.8, .646], [-1.4, 1.8, .646], [-1.4, 1.74, .646]], .009, painted([.2, .04, .025]), 5);
  });
}
/** the counter, the shelves behind and the posts */
export function luggageSolids(): Solid[] {
  const { turn, half: [hx, hy, hz] } = LUGGAGE, t = turn * Math.PI / 360, rot = { x: 0, y: Math.sin(t), z: 0, w: Math.cos(t) }, box = (x: number, z: number, a: number, h: number, c: number): Solid => { const [px, py, pz] = byLuggage(x, z); return { x: px, y: py + h, z: pz, hx: a, hy: h, hz: c, rot, tone: 'wall' }; };
  return [box(0, 0, hx, hy, hz), box(0, -1.62, 1.42, .95, .2), ...[-1.5, 1.5].flatMap((x) => [-1.8, .62].map((z) => box(x, z, .04, 1.25, .04)))];
}

// The tea counter under the station stairs, behind the hall: eight stools before it, the second flight of the porters' stair over it, a wall between two
// flights behind it. One comes out of the hall's back door, or in from the road past the hall's south end, where a green box says tea. What belongs to the
// one who keeps it (her cupboard, her cups, herself) is her story's (src/one/stories/station-road/the-odds.ts); the counter stands there for everybody.
import type { Solid } from '../../core/place';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { pipes } from '../../look/parts/parts';
import { ball, BARE, BLACK, BRASS, can, dyed, INOX, painted, plain, RED_WOOD, turned, WOOD, WORN_INOX, worn } from '../../look/things/make';
import { striped } from './stall';

/** the floor under the stairs, and the counter on it: its middle, half as long as it is, its top, and where its guests sit (x); it runs along z and looks east */
export const TEA = { floor: 250.955, x: 201.1, z: 16.42, half: 2.22, top: .87, stools: 201.74, seat: .5, /** the wall behind her */ wall: 199.24 } as const;
/** the eight stools, from the south end to the north */
export const STOOLS: readonly number[] = Array.from({ length: 8 }, (_, i) => TEA.z + 1.95 - i * .557);
/** The opening in the railing of the hall's landing, where one steps down to the counter: the city's own railing there is gone (card.ts) */
export const OPENING = { x: 200.67, z0: 11.08, z1: 12.72 } as const;

const TOP = WORN_INOX, TILE: Paint = { scan: 'tile-brown', tint: [.45, .95, .62], wet: .5, grime: .85 }, GRANITE: Paint = { scan: 'paving-granite', tint: [.66, .65, .62], wet: .8, grime: .9 }, IRON = painted([.035, .085, .07], { wet: .5, grime: .7 }), VINYL = plain([.34, .035, .028], { wet: .55, grime: .5 }), LIT = plain([1, .8, .5], { glow: .75 }), GLASS = plain([.3, .36, .3], { wet: .95 }), GREEN_CLOTH: Paint = { scan: 'plain', tint: [.05, .17, .1], wet: .4, grime: .7 }, CREAM_CLOTH: Paint = { scan: 'plain', tint: [.55, .47, .3], wet: .4, grime: .7 }, CHALK = plain([.5, .5, .46]), LEAF = plain([.03, .022, .012]);
/** steps to the road, along x from `x0`: how deep and how high each is */
const STEPS = { x0: 201.45, x1: 203.35, z: 19.55, n: 4, deep: .3, rise: .191 } as const;

export function tea(s: Shape): void {
  const { floor: F, half: H, top: T } = TEA;
  // the counter, from the side of its guests: tiles below, a tin top on red wood, a brass rail for their feet
  s.at([TEA.x, F, TEA.z], 90, () => {
    s.box([-H, 0, -.16], [H, .1, .14], GRANITE, { bevel: .01 }); s.box([-H, .1, -.18], [H, T - .07, .16], TILE, { bevel: .01 }); worn(s, [-H - .03, T - .07, -.27], [H + .03, T - .02, .29], RED_WOOD, BARE, .01); s.box([-H - .03, T - .02, -.27], [H + .03, T, .27], TOP, { bevel: .006 });
    s.tube([[-H + .1, .2, .3], [H - .1, .2, .3]], .02, BRASS, 7, true); for (let i = 0; i <= 5; i++) { const x = -H + .15 + i * (2 * H - .3) / 5; s.tube([[x, .2, .3], [x, .2, .15]], .014, BRASS, 5); }
    // the urn at the south end, glasses upside down on a tray, a jar of spoons, and what a guest has left
    turned(s, [-1.9, T, -.02], [[.13, 0], [.15, .02], [.15, .34], [.12, .4], [.05, .43], [.05, .46], [0, .47]], BRASS, 16); s.tube([[-1.9, T + .08, .13], [-1.9, T + .08, .2], [-1.9, T + .05, .2]], .014, BRASS, 6, true); ball(s, [-1.9, T + .49, -.02], .025, BLACK, 8);
    s.box([-1.62, T, -.2], [-1.2, T + .015, .06], INOX, { bevel: .004 }); for (let i = 0; i < 8; i++) turned(s, [-1.57 + (i % 4) * .105, T + .015, -.14 + Math.floor(i / 4) * .13], [[.034, 0], [.026, .085], [0, .085]], GLASS, 9);
    can(s, [.16, T, -.18], .045, .11, INOX, 10); for (let i = 0; i < 5; i++) s.tube([[.14 + i * .011, T + .08, -.18], [.1 + i * .032, T + .19, -.2 + (i % 2) * .05]], .005, INOX, 4, true);
    for (const [x, z] of [[-.62, .1], [.98, .08]] as const) cup(s, [x, T, z]);
  });
  // eight stools, bolted down
  for (const z of STOOLS) { const at: V3 = [TEA.stools, F, z]; turned(s, at, [[.15, 0], [.15, .012], [.05, .03], [.026, .05], [.026, TEA.seat - .07], [.1, TEA.seat - .05]], INOX, 10); turned(s, at, [[.155, TEA.seat - .06], [.165, TEA.seat - .045], [.165, TEA.seat - .015], [.14, TEA.seat], [0, TEA.seat + .004]], VINYL, 14, { paints: [INOX, VINYL, VINYL, VINYL] }); }
  // behind it: a bench along the wall with her stove, two shelves of tins and jars
  s.at([TEA.wall + .01, F, 15], 90, () => {
    s.box([-1.8, .74, 0], [1.75, .78, .44], TOP, { bevel: .006 }); for (const x of [-1.76, -.4, .9, 1.7]) for (const z of [.03, .39]) s.box([x - .02, 0, z - .02], [x + .02, .74, z + .02], IRON); s.box([-1.78, .22, .02], [1.73, .25, .42], WOOD);
    for (const [i, x] of [-1.5, -1.05, -.6, .15, .55, 1.3].entries()) if (i % 2) s.box([x - .17, .25, .06], [x + .17, .52, .38], dyed([.22, .17, .1], { grime: .6 }), { bevel: .04 }); else can(s, [x, .25, .22], .13, .32, i ? INOX : painted([.3, .05, .035]), 12);
    // (the stove, a kettle on each fire)
    s.box([.2, .78, .06], [1.05, .88, .4], BLACK, { bevel: .01 }); for (const x of [.42, .84]) { turned(s, [x, .88, .23], [[.1, 0], [.1, .01], [.07, .012]], plain([.35, .1, .02], { glow: .25 }), 12); kettle(s, [x, .895, .23]); }
    for (const y of [1.3, 1.68]) { s.box([-.15, y, 0], [1.75, y + .025, .21], WOOD, { bevel: .004 }); for (const x of [0, .8, 1.6]) s.box([x - .012, y - .13, 0], [x + .012, y, .16], IRON); for (let i = 0; i < 10; i++) { const x = -.05 + i * .18, high = .15 + ((i * 7 + (y > 1.5 ? 3 : 0)) % 4) * .022; if ((i + (y > 1.5 ? 1 : 0)) % 4 === 3) { turned(s, [x, y + .025, .11], [[.055, 0], [.06, .02], [.06, .13], [.045, .15]], GLASS, 10); can(s, [x, y + .175, .11], .047, .02, BLACK, 10); } else { s.box([x - .058, y + .025, .05], [x + .058, y + .025 + high, .166], TINS[(i + (y > 1.5 ? 2 : 0)) % TINS.length]!, { bevel: .006 }); s.box([x - .04, y + .06, .166], [x + .04, y + .025 + high * .72, .1675], LEAF, { skip: 'xXyYz' }); } } }
  });
  // the wall at the south end: a red shrine with its small light, a board for the day's prices, her apron on a hook, and the house's pipes beside them
  s.at([199.7, F, 18.62], 180, () => {
    s.box([-.21, 1.62, 0], [.21, 2.06, .2], RED_WOOD, { bevel: .008 }); s.box([-.17, 1.67, .2], [.17, 2.01, .202], plain([.2, .012, .008], { glow: .12 })); s.box([-.26, 2.06, -.01], [.26, 2.1, .26], RED_WOOD, { bevel: .01 }); s.box([-.24, 1.58, 0], [.24, 1.62, .27], RED_WOOD, { bevel: .006 }); can(s, [0, 1.62, .23], .03, .045, BRASS, 10); for (const x of [-.012, 0, .012]) s.tube([[x, 1.66, .23], [x * 1.7, 1.77, .232]], .0025, plain([.3, .1, .05]), 4); for (const x of [-.15, .15]) { can(s, [x, 1.62, .22], .018, .05, plain([.4, .03, .02], { glow: .5 }), 8); }
    worn(s, [-1.5, 1.05, 0], [-.62, 1.72, .025], WOOD, BARE, .006); s.box([-1.45, 1.1, .025], [-.67, 1.67, .028], plain([.022, .03, .026], { grime: .5 })); for (let i = 0; i < 5; i++) { const y = 1.57 - i * .1; s.box([-1.4, y, .028], [-1.4 + .3 + ((i * 5) % 4) * .06, y + .012, .029], CHALK); s.box([-.86, y, .028], [-.86 + .09 + (i % 2) * .03, y + .012, .029], CHALK); }
    s.tube([[.55, 1.72, 0], [.55, 1.72, .06], [.55, 1.75, .07]], .008, BRASS, 5); s.box([.42, 1.0, .015], [.68, 1.7, .05], dyed([.1, .16, .2], { grime: .5 }), { bevel: .02 });
  });
  s.at([197.35, F, 18.62], 180, () => pipes(s, { from: 0, to: 3, count: 3, radius: .04 }));
  // two lamps under the flight, and a strip of cloth at the stair's edge that keeps the rain off the guests
  for (const [z, up] of [[14.9, 3.72], [17.6, 2.86]] as const) { s.tube([[200.45, F + up, z], [200.45, F + 2.2, z]], .008, BLACK, 4); turned(s, [200.45, F + 1.98, z], [[.19, 0], [.2, .012], [.15, .09], [.05, .17], [.03, .23], [0, .235]], IRON, 14); turned(s, [200.45, F + 1.96, z], [[0, 0], [.045, .02], [.045, .08]], LIT, 8); s.lamp({ at: [200.6, F + 1.85, z], colour: [1, .76, .44], power: 30, reach: 6.5, kind: 'lamp' }); }
  s.at([CLOTH[0], CLOTH[1] - .05, CLOTH[2]], 90, () => striped(s, 5.4, .13, .03, [GREEN_CLOTH, CREAM_CLOTH]));
  // the step down from the hall's landing, and the steps to the road
  s.box([200.76, F - .02, OPENING.z0 + .06], [201.12, F + .22, OPENING.z1 - .06], GRANITE, { bevel: .015 }); for (const z of [OPENING.z0 - .04, OPENING.z1 + .02]) { s.tube([[OPENING.x, F + .44, z], [OPENING.x, F + 1.5, z]], .03, IRON, 6, true); ball(s, [OPENING.x, F + 1.52, z], .045, BRASS, 8); }
  for (let i = 0; i < STEPS.n; i++) s.box([STEPS.x0, F - .96, STEPS.z + i * STEPS.deep], [STEPS.x1, F - (i + 1) * STEPS.rise, STEPS.z + (i + 1) * STEPS.deep], GRANITE, { bevel: .015, skip: 'yz' });
  // crates and a gas bottle against the rock, and the box that says tea in the passage (its face: signs.ts)
  for (const [x, y, z, turn] of CRATES) s.at([x, F + y, z], turn, () => { worn(s, [-.24, 0, -.19], [.24, .27, .19], painted([.24, .055, .03], { grime: .8 }), BARE, .008); s.box([-.21, .2, -.16], [.21, .275, .16], BLACK); for (let i = 0; i < 6; i++) can(s, [-.14 + (i % 3) * .14, .1, -.08 + Math.floor(i / 3) * .16], .034, .24, GLASS, 7); });
  turned(s, [203.3, F, 14.25], [[.15, 0], [.16, .03], [.16, .5], [.09, .6], [.05, .61], [.05, .68], [0, .69]], painted([.07, .14, .2], { grime: .8 }), 12);
  const { at: [x, y, z], half: h } = TEA_BOX; s.box([x - .07, y - h - .05, z - h - .05], [x + .07, y + h + .05, z + h + .05], IRON, { bevel: .015 }); for (const u of [-.3, .3]) s.tube([[x, y + u, 18.75], [x, y + u, z - h]], .02, IRON, 5); s.lamp({ at: [x - .7, y - .1, z + .1], colour: [.86, 1, .5], power: 12, reach: 4.5, kind: 'sign' });
}
const TINS: readonly Paint[] = [painted([.05, .16, .09]), painted([.36, .06, .035]), painted([.42, .3, .06]), painted([.05, .09, .2])];
const CRATES = [[203.25, 0, 13.35, 88], [203.27, .27, 13.33, 94]] as const;
/** it hangs in the passage off the hall's south end; its two faces look to the road and back */
export const TEA_BOX = { at: [195.4, 253.35, 19.42] as V3, half: .4 } as const;
export const cup = (s: Shape, at: V3): void => { turned(s, at, [[.045, 0], [.062, .006], [.066, .012]], PORCELAIN, 12); turned(s, [at[0], at[1] + .012, at[2]], [[.022, 0], [.036, .02], [.041, .055], [.037, .055], [.033, .042], [0, .042]], PORCELAIN, 12, { paints: [PORCELAIN, PORCELAIN, PORCELAIN, PORCELAIN, TEA_BROWN] }); };
const PORCELAIN = plain([.62, .6, .54], { wet: .7, grime: .3 }), TEA_BROWN = plain([.12, .04, .012], { wet: .9 });
const kettle = (s: Shape, [x, y, z]: V3): void => { turned(s, [x, y, z], [[.1, 0], [.12, .02], [.115, .1], [.07, .15], [.03, .16], [0, .165]], INOX, 14); s.tube([[x + .1, y + .06, z], [x + .17, y + .13, z]], .014, INOX, 6); s.tube([[x - .08, y + .14, z], [x - .06, y + .23, z], [x + .06, y + .23, z], [x + .08, y + .14, z]], .008, BLACK, 5); };

/** Where the striped cloth over the guests begins, at the edge of the stair (it faces east). The street has it rolled in, with its fringe; the counter's story lets it out by
 *  day, and she rolls it in before the six come: from above it hid whoever he fought under it */
export const CLOTH: V3 = [200.92, TEA.floor + 2.72, 15.6];
export const cloth = (s: Shape): void => striped(s, 5.4, 1.35, .3, [GREEN_CLOTH, CREAM_CLOTH]);

/** the counter, her bench, the crates, and the steps */
export function teaSolids(): Solid[] {
  const { floor: F } = TEA, box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): Solid => ({ x: (x0 + x1) / 2, y: F + (y0 + y1) / 2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, hz: (z1 - z0) / 2, tone: 'wall' });
  return [box(TEA.x - .27, TEA.x + .27, 0, TEA.top, TEA.z - TEA.half, TEA.z + TEA.half), box(TEA.wall, TEA.wall + .44, 0, .78, 13.26, 16.8), box(203, 203.6, 0, .54, 13.1, 13.6), box(203.14, 203.46, 0, .69, 14.09, 14.41), box(200.76, 201.12, -.02, .22, OPENING.z0 + .06, OPENING.z1 - .06),
    ...Array.from({ length: STEPS.n }, (_, i) => box(STEPS.x0, STEPS.x1, -.96, -(i + 1) * STEPS.rise, STEPS.z + i * STEPS.deep, STEPS.z + (i + 1) * STEPS.deep))];
}

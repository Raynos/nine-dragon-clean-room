// The last lawn, at the end of the footbridge: grass, a white wall in its back, and at the edge over the valley a still, square pool with nothing behind it but sky.
// It lies askew in the city, so everything here is in its own metres: x along the lawn to the south, where the footbridge comes in, z from the valley (less) to the
// wall (more), y from its floor. The slabs under it are the city's own.
import type { Solid } from '../../core/place';
import type { Green } from '../../look/green/green';
import { climber } from '../../look/green/plants';
import type { Paint, Shape } from '../../look/parts/shape';
import { plain } from '../../look/things/make';
import type { PondName } from '../../look/catalogue/pond';
import { blades, cloudPine, flowerbed, hedge } from './plants';
import { balustrade, stoneLantern, wall } from './stone';
import { STANDS } from '../tea-terraces/stands';
import { Y, type Rect, type XZ } from './where';

/** the middle of the city's large slab, its floor, and how it is turned (degrees) */
export const MIDDLE = { x: 238.5, y: 422, z: -45.6, turn: 100.2 } as const;
const COS = Math.cos(MIDDLE.turn * Math.PI / 180), SIN = Math.sin(MIDDLE.turn * Math.PI / 180);
/** a place of this lawn in the city's metres */
export const inCity = (x: number, z: number): XZ => [MIDDLE.x + x * COS + z * SIN, MIDDLE.z - x * SIN + z * COS];
/** the large slab, and the five small ones before it as one */
export const BACK: Rect = { x0: -17.75, x1: 17.75, z0: -6.2, z1: 6.15 }, FRONT: Rect = { x0: -16.95, x1: 16.95, z0: -13.05, z1: -6.2 };
/** The water (pool.ts draws it), 10 m by 10, a finger deep; `rim`: the stone round it, narrow on the side of the valley */
export const POOL = { x0: -5, x1: 5, z0: -12.85, z1: -2.85, y: .035, rim: .34 } as const;
/** the way from the footbridge along the wall, and its branch to the pool */
const WAY: Rect = { x0: STANDS ? BACK.x0 : -9, x1: 17.75, z0: 2.2, z1: 4.2 }, BRANCH: Rect = { x0: -1, x1: 1, z0: POOL.z1 + POOL.rim, z1: 2.2 };
export const LAST_LAWNS: readonly Rect[] = [
  { x0: BACK.x0 + .3, x1: -1.12, z0: POOL.z1 + POOL.rim + .1, z1: 2.08 }, { x0: 1.12, x1: BACK.x1 - .3, z0: POOL.z1 + POOL.rim + .1, z1: 2.08 }, ...(STANDS ? [{ x0: BACK.x0 + .3, x1: -9.12, z0: 4.32, z1: 5.7 }] : [{ x0: BACK.x0 + .3, x1: -9.12, z0: 2.08, z1: 5.7 }]), { x0: -9.12, x1: BACK.x1 - .3, z0: 4.32, z1: 5.7 },
  { x0: FRONT.x0 + .3, x1: POOL.x0 - POOL.rim - .1, z0: FRONT.z0 + .3, z1: POOL.z1 + POOL.rim + .1 }, { x0: POOL.x1 + POOL.rim + .1, x1: FRONT.x1 - .3, z0: FRONT.z0 + .3, z1: POOL.z1 + POOL.rim + .1 },
];
const PINES: readonly { at: XZ; high: number; lean: number }[] = [{ at: [11.8, -9.6], high: 4.8, lean: 150 }, { at: [-12.4, -1.4], high: 5.4, lean: 20 }, { at: [8.2, .4], high: 2.9, lean: 260 }, /* (this one leans out over the water) */ { at: [-6.7, -9.8], high: 4.4, lean: 8 }], LIGHTS: readonly XZ[] = [[-6.1, -2.1], [6.1, -2.1], [12.6, 1.75], [-8.6, 1.8]];
/** a low clipped hedge before the wall, open where the climbers come down to the ground */
const LOW: readonly { from: XZ; to: XZ }[] = [{ from: [-16.8, 5.35], to: [-6.4, 5.35] }, { from: [-2.6, 5.35], to: [8.8, 5.35] }];
/** balustrades over the drop: both ends of the lawn. In the south the footbridge comes in, in the north one goes on to the tea terraces */
const ENDS: readonly (readonly [XZ, XZ])[] = [...(STANDS ? [[[BACK.x0 + .15, -6.1], [BACK.x0 + .15, 1.9]], [[BACK.x0 + .15, 4.5], [BACK.x0 + .15, 5.85]]] as const : [[[BACK.x0 + .15, -6.1], [BACK.x0 + .15, 5.85]]] as const), [[BACK.x1 - .15, -6.1], [BACK.x1 - .15, 1.9]], [[BACK.x1 - .15, 4.5], [BACK.x1 - .15, 5.85]], [[FRONT.x0 + .15, -12.9], [FRONT.x0 + .15, -6.1]], [[FRONT.x1 - .15, -12.9], [FRONT.x1 - .15, -6.1]]];
/** flower beds: middle, turn, length */
const BEDS: readonly (readonly [x: number, z: number, turn: number, wide: number])[] = [[13.4, -2.2, 24, 2.4], [-9.6, -4.6, 100, 2], [-14.6, -9.4, 150, 2.2]];
/** in the water, in two of its corners only, so that its middle stays still: what, where, turned how */
export const LILIES: readonly (readonly [PondName, number, number, number])[] = [['lily-pads', -4.05, -11.2, 20], ['lily-pads', -3.1, -12.1, 140], ['lily-pads', -4.2, -9.9, 250], ['lotus', -4.3, -12.2, 40], ['lily-pads', 4, -3.7, 70], ['lily-pads', 3.1, -4.4, 200], ['lotus', 4.4, -4.8, 300]];
/** the bench before the drop, for whoever watches the sun go down; its back to the lawn */
export const BENCH = { x: 8.3, z: -8.6, hx: .95, hz: .34 } as const;
/** where the front is a little shorter than the back: a white block fills the corner */
const CORNERS: readonly (readonly [number, number])[] = [[BACK.x0, FRONT.x0 + .28], [FRONT.x1 - .28, BACK.x1]];
const WHITE: Paint = { scan: 'concrete-cast', tint: [2, 1.98, 1.9], wet: .2, grime: .35 }, SLAB: Paint = { scan: 'paving-slabs', tint: [1.5, 1.48, 1.42], wet: .3, grime: .5 }, GLASS = plain([1, .84, .6], { glow: .25 }), GRAVEL: Paint = { scan: 'concrete-stained', tint: [1.45, 1.38, 1.22], wet: .2, grime: .5 };
const flat = (s: Shape, { x0, x1, z0, z1 }: Rect, y: number, paint: Paint): void => { s.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], paint, { normal: [0, 1, 0], uv: [[x0, z1], [x1, z1], [x1, z0], [x0, z0]] }); };

/** the two halves of the rail along the valley, beside the pool */
const SIDES = [[FRONT.x0 + .5, POOL.x0 - POOL.rim - .16], [POOL.x1 + POOL.rim + .16, FRONT.x1 - .5]] as const;
/** A low stone rail along the valley on both sides of the pool, knee high, so that the view stays open, with a small lantern at each end by the water */
function lowRail(s: Shape): void {
  const z = FRONT.z0 + .14; for (const [a, b] of SIDES) {
    s.box([a, .4, z - .07], [b, .49, z + .07], WHITE, { bevel: .02 }); const n = Math.round((b - a) / 1.7); for (let i = 0; i <= n; i++) { const x = a + (b - a) * i / n; s.box([x - .08, .1, z - .08], [x + .08, .56, z + .08], WHITE, { bevel: .015, skip: 'y' }); }
    const x = a > 0 ? a : b; s.box([x - .13, .56, z - .13], [x + .13, .6, z + .13], WHITE, { bevel: .01 }); s.box([x - .075, .6, z - .075], [x + .075, .8, z + .075], GLASS, { skip: 'yY' }); s.box([x - .17, .8, z - .17], [x + .17, .86, z + .17], WHITE, { bevel: .025 }); s.lamp({ at: [x, .72, z], colour: [1, .74, .42], power: 9, reach: 8, kind: 'lamp' });
  }
}
/** `wet`: what lies flat, with the garden's other floors; `s` a shape of its own */
export function lastLawn(s: Shape, wet: Shape, g: Green): void {
  const frame = [MIDDLE.x, MIDDLE.y, MIDDLE.z] as const, { x0, x1, z0, z1, y, rim } = POOL;
  wet.at([...frame], MIDDLE.turn, () => { flat(wet, BACK, .006, GRAVEL); flat(wet, FRONT, .006, GRAVEL); flat(wet, WAY, .014, SLAB); flat(wet, BRANCH, .014, SLAB); });
  s.at([...frame], MIDDLE.turn, () => g.at([...frame], MIDDLE.turn, () => {
    // the pool's rim: broad enough to sit on inland, a finger wide towards the valley, so that the water ends in the sky
    s.box([x0 - rim, 0, z0 - .12], [x0, y + .035, z1 + rim], WHITE, { bevel: .012, skip: 'y' }); s.box([x1, 0, z0 - .12], [x1 + rim, y + .035, z1 + rim], WHITE, { bevel: .012, skip: 'y' }); s.box([x0, 0, z1], [x1, y + .035, z1 + rim], WHITE, { bevel: .012, skip: 'y' }); s.box([x0, -.3, z0 - .12], [x1, y + .004, z0], WHITE, { skip: 'yxX' });
    // the slabs' own sides and undersides, for the city's are not drawn
    for (const q of [BACK, FRONT]) s.box([q.x0 - .05, -.6, q.z0 - (q === FRONT ? .03 : 0)], [q.x1 + .05, 0, q.z1 + (q === BACK ? .05 : 0)], WHITE, { skip: 'Y' });
    // stone edges: round the lawns' outer sides, and beside the ways
    for (const [a, b] of [[FRONT.x0, x0 - rim], [x1 + rim, FRONT.x1]] as const) s.box([a, -.3, FRONT.z0 - .03], [b, .16, FRONT.z0 + .24], WHITE, { bevel: .02, skip: 'y' });
    for (const [a, b, c] of [[WAY.x0, -1, WAY.z0], [1, WAY.x1, WAY.z0], [WAY.x0, WAY.x1, WAY.z1]] as const) s.box([a, 0, c - .05], [b, .05, c + .05], WHITE, { skip: 'yxX' }); for (const c of [BRANCH.x0, BRANCH.x1]) s.box([c - .05, 0, BRANCH.z0], [c + .05, .05, BRANCH.z1], WHITE, { skip: 'yzZ' });
    lowRail(s);
    for (const [a, b] of ENDS) balustrade(s, a, b, 0); for (const [a, b] of CORNERS) { s.box([a, 0, -6.3], [b, 1.05, -6], WHITE, { bevel: .015, skip: 'y' }); s.box([a - .04, 1.05, -6.34], [b + .04, 1.13, -5.96], WHITE, { bevel: .02 }); }
    // (these two of the first garden's know its floor only)
    s.at([0, -Y, 0], 0, () => { wall(s, [BACK.x0, 5.98], [BACK.x1, 5.98], 2.7); for (const [x, z] of LIGHTS) stoneLantern(s, x, z); });
    LOW.forEach(({ from, to }, i) => { hedge(g, s, 31 + i, from, to, 0, .27, .5); }); PINES.forEach((p, i) => { cloudPine(g, s, 21 + i, p.at, 0, p.high, p.lean, .45); }); BEDS.forEach(([x, z, turn, wide], i) => { flowerbed(g, 51 + i, [x, z], 0, turn, wide); }); LAST_LAWNS.forEach((l, i) => { blades(g, 41 + i, l, .01); });
    for (const [x, wide, drop, flowers] of [[-13.6, 3.2, 1.7, .5], [-4.5, 3.6, 2.6, .75], [3.4, 2.4, 1.3, .1], [10.6, 3.4, 2.5, .7], [15.6, 2.2, 1.4, .3]] as const) g.at([x, 2.95, 5.78], 180, () => climber(g, { seed: 80 + Math.round(x), near: 0, wide, drop, flowers, out: .4 }));
  }));
}
const Q = { x: 0, y: Math.sin(MIDDLE.turn * Math.PI / 360), z: 0, w: Math.cos(MIDDLE.turn * Math.PI / 360) };
/** a solid box in the lawn's own metres */
const block = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): Solid => { const [x, z] = inCity((x0 + x1) / 2, (z0 + z1) / 2); return { tone: 'wall', x, y: MIDDLE.y + (y0 + y1) / 2, z, hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, hz: (z1 - z0) / 2, rot: Q }; };
/** an unseen edge along z that holds him alone, on foot; `out`: -1 to the north, 1 to the south. Its own z looks out, so it is turned a quarter more */
const brink = (x: number, z0: number, z1: number, out: 1 | -1, y0: number): Solid => { const [cx, cz] = inCity(x, (z0 + z1) / 2), a = (MIDDLE.turn + 90) * Math.PI / 360; return { tone: 'wall', x: cx, y: MIDDLE.y + (y0 + 9) / 2, z: cz, hx: (z1 - z0) / 2, hy: (9 - y0) / 2, hz: .05, rot: { x: 0, y: Math.sin(a), z: 0, w: Math.cos(a) }, edge: out }; };
export function lastSolids(): Solid[] {
  return [
    block(BACK.x0, BACK.x1, 0, 9, 5.8, 6.2), ...ENDS.map(([[a, c], [, d]]) => block(a - .13, a + .13, 0, 1.05, c - .13, d + .13)), ...LOW.map(({ from, to }) => block(from[0], to[0], 0, .5, from[1] - .27, from[1] + .27)),
    ...PINES.map(({ at: [x, z], high }) => block(x - .2, x + .2, 0, high * .6, z - .2, z + .2)), block(BENCH.x - BENCH.hx, BENCH.x + BENCH.hx, 0, .5, BENCH.z - BENCH.hz, BENCH.z + BENCH.hz), ...LIGHTS.map(([x, z]) => block(x - .2, x + .2, 0, .9, z - .2, z + .2)),
    // the low rail along the valley, as high as it is drawn: he hops over it, but doesn't walk over it. Between its halves the pool runs out into the sky, and there one goes off
    ...SIDES.map(([a, b]) => block(a, b, 0, .58, FRONT.z0 + .06, FRONT.z0 + .22)),
    // for whoever is held on foot in a story, the whole side from the floor up; and over every balustrade
    { ...block(FRONT.x0 - .1, FRONT.x1 + .1, 0, 9, FRONT.z0 + .02, FRONT.z0 + .12), edge: -1 }, ...ENDS.map(([[a, c], [, d]]) => brink(a, c - .2, d + .2, a < 0 ? -1 : 1, 1.05)),
    ...CORNERS.flatMap(([a, b]) => [block(a, b, 0, 1.05, -6.3, -6), { ...block(a, b, 1.05, 9, -6.25, -6.15), edge: -1 as const }]),
  ];
}

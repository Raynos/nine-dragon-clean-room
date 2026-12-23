// What the freight yard is painted with, and the few signs that are painted on it by hand.
import type { Paint, Shape, V3 } from '../../look/parts/shape';

export const IRON: Paint = { scan: 'metal-flaking', tint: [.55, .52, .5], grime: .7, wet: .15 }, STEEL: Paint = { scan: 'plain', tint: [.32, .31, .3], metal: 1, wet: .55, grime: .5 }, RUST: Paint = { scan: 'metal-flaking', tint: [1.05, .6, .42], grime: .8, wet: .15 };
export const TIN: Paint = { scan: 'roof-tin', tint: [.72, .78, .74], grime: .7, wet: .2, turn: true }, TINRED: Paint = { scan: 'roof-tin', tint: [1.05, .5, .38], grime: .7, wet: .2, turn: true };
export const WOOD: Paint = { scan: 'wood-planks', tint: [.86, .66, .48], grime: .6, wet: .15 }, DARKWOOD: Paint = { scan: 'wood-dark', tint: [1.1, .8, .62], grime: .7, wet: .15 }, CREAM: Paint = { scan: 'wood-planks', tint: [1.45, 1.3, 1], grime: .5, wet: .1 };
export const GREEN: Paint = { scan: 'metal-green', tint: [.55, .85, .7], grime: .55, wet: .15 }, STONE: Paint = { scan: 'concrete-stained', tint: [.92, .86, .78], grime: .75, wet: .2 }, SLAB: Paint = { scan: 'paving-slabs', tint: [.86, .84, .8], grime: .6, wet: .35 }, GRAVEL: Paint = { scan: 'rock-dark', tint: [1.5, 1.35, 1.15], grime: .7, wet: .3 };
export const BLACK: Paint = { scan: 'plain', tint: [.012, .012, .014], wet: .3 }, WHITE: Paint = { scan: 'plain', tint: [.6, .58, .5], grime: .7 }, YELLOW: Paint = { scan: 'plain', tint: [.62, .38, .05], grime: .8 }, BULB: Paint = { scan: 'plain', tint: [1, .74, .42], glow: .75 }, PALEBULB: Paint = { scan: 'plain', tint: [.8, .95, 1], glow: .7 };
export const WARM: V3 = [1, .66, .34], COLD: V3 = [.62, .86, 1];

/** a stroke on a wall that faces +z: from one point to another, in shares of the sign's size */
export type Stroke = readonly [x0: number, y0: number, x1: number, y1: number];
/** seven, and water: the only two words of this yard */
export const SEVEN: readonly Stroke[] = [[.08, .5, .92, .66], [.44, .94, .44, .2], [.44, .2, .52, .1], [.52, .1, .88, .12], [.88, .12, .9, .3]], WATER: readonly Stroke[] = [[.5, .95, .5, .08], [.5, .08, .36, .16], [.1, .66, .38, .64], [.38, .64, .12, .22], [.86, .8, .6, .56], [.54, .56, .92, .18]];
/** figures as a stencil cuts them: seven bars, from the top one clockwise, the last across the middle */
const BARS: readonly Stroke[] = [[.2, .95, .8, .95], [.82, .92, .82, .54], [.82, .46, .82, .08], [.2, .05, .8, .05], [.18, .46, .18, .08], [.18, .92, .18, .54], [.22, .5, .78, .5]], OF = ['012345', '12', '01643', '01623', '5612', '05623', '056432', '012', '0123456', '012356'];
export const figure = (n: number): Stroke[] => [...String(n)].flatMap((d, i) => [...OF[Number(d)]!].map((k): Stroke => { const [a, b, c, e] = BARS[Number(k)]!; return [a * .6 + i * .62, b, c * .6 + i * .62, e]; }));
export function strokes(s: Shape, all: readonly Stroke[], at: V3, size: number, thick: number, paint: Paint): void {
  for (const [a, b, c, d] of all) { const x0 = at[0] + a * size, y0 = at[1] + b * size, x1 = at[0] + c * size, y1 = at[1] + d * size, l = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / l * thick / 2, ny = (x1 - x0) / l * thick / 2; s.quad([x0 - nx, y0 - ny, at[2]], [x1 - nx, y1 - ny, at[2]], [x1 + nx, y1 + ny, at[2]], [x0 + nx, y0 + ny, at[2]], paint); }
}

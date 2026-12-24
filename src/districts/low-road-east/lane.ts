// The low road's end at the Drowned Market: one is to see from afar that a market comes. Its signs stand out from its hall's round wall over the lane, lanterns hang across, a fishwife sells before the
// pillar's foot, and on its bare concrete hang bills and the nets that dry.
import { bigNeon, lanterns, signStack } from '../../look/doors/fronts';
import type { Block } from '../../look/kit/block';
import type { Lamp, Shape, V3 } from '../../look/parts/shape';
import type { Puddle } from '../../look/water';
import { plain } from '../../look/things/make';
import { Y } from './where';

/** the pillar's foot: the middle of its face to the road and of its face to the market, and where each looks (degrees). Along x of the first its corner comes after 4 m */
const ROAD = { at: [95.7, 86.2], turn: -48.4 } as const, MARKET = { at: [100.5, 87.28], turn: 42.1 } as const;
/** the hall's wall: two places on it, and where it looks there */
const HALL = [{ at: [103.6, 96.58], turn: -158 }, { at: [108.2, 95.22], turn: -163.4 }] as const;
/** the lanterns over the lane, from the pillar's foot to the hall */
const LINES: readonly (readonly [from: V3, to: V3, count: number])[] = [[[98.5, Y + 3.9, 89], [106, Y + 5, 95.8], 7], [[102, Y + 3.9, 86.1], [112, Y + 5, 94.2], 8]];
const TWINE = plain([.1, .2, .17], { grime: .4 }), FLOAT = plain([.7, .2, .04], { grime: .3 }), POLE = plain([.2, .13, .07], { grime: .5 });
/** a fishing net over a pole on the wall, `wide` to the right of the place, from `top` down */
function drying(s: Shape, wide: number, top: number, long: number, seed: number): void {
  const N = Math.round(wide / .28), M = Math.round(long / .28), hem = (u: number): number => long * (.78 + .22 * Math.sin(u * 7 + seed) ** 2), at = (u: number, v: number): [number, number, number] => [u * wide + Math.sin(v * 5 + u * 9 + seed) * .035, top - hem(u) * v, .1 + .07 * Math.sin(u * 12 + seed) * v + .05 * v];
  s.tube([[-.2, top, .1], [wide + .2, top + .04, .1]], .028, POLE, 6, true); for (let i = 0; i <= N; i++) s.tube(Array.from({ length: 6 }, (_, k) => at(i / N, k / 5)), .008, TWINE, 3); for (let k = 1; k <= M; k++) s.tube(Array.from({ length: 9 }, (_, i) => at(i / 8, k / M)), .007, TWINE, 3);
  for (let i = 0; i <= 5; i++) { const [x, y, z] = at(i / 5, 1); s.tube([[x - .06, y, z], [x + .06, y, z]], .045, FLOAT, 8, true); }
}
export function lane(b: Block): void {
  const s = b.walls;
  b.at([ROAD.at[0], Y, ROAD.at[1]], ROAD.turn, () => {
    b.draw('board', [-2.2, 2.55, .02], 0, { seed: 61, wide: 3, high: .8, sign: 'store', open: true });
    for (const [i, [x, y, size]] of ([[-.3, 1.5, .5], [.2, 1.95, .44], [.3, 1.35, .52], [.8, 1.75, .46], [-.25, 2.1, .4], [.85, 1.2, .4]] as const).entries()) s.bill((i * 5 + 1) % 12, [x, y, .012 + i * .002], size);
    s.at([1.35, 0, 0], 0, () => { drying(s, 2.3, 3.3, 2.1, 2); });
  });
  b.at([MARKET.at[0], Y, MARKET.at[1]], MARKET.turn, () => {
    s.at([-2.3, 0, 0], 0, () => { drying(s, 2.4, 3.1, 1.9, 5); });
    for (const [i, [x, y, size]] of ([[.8, 1.7, .5], [1.3, 1.45, .44], [1.35, 2, .4], [1.85, 1.75, .48]] as const).entries()) s.bill((i * 7 + 3) % 12, [x, y, .012 + i * .002], size);
  });
  const [near, far] = HALL;
  s.at([near.at[0], Y + 3.3, near.at[1]], near.turn, () => { bigNeon(s, '海鮮', { size: 1.15, colour: [.2, .85, 1], seed: 12 }); });
  s.at([far.at[0], Y + 2.9, far.at[1]], far.turn, () => { signStack(s, [{ id: 'roast', tall: .85, wide: 1.5, light: [1, .3, .14] }, { id: 'congee', tall: .7, wide: 1.5, light: [1, .5, .2] }, { id: 'wonton', tall: 1.9, wide: .8, light: [1, .62, .16] }], { seed: 9 }); });
  for (const [i, [from, to, count]] of LINES.entries()) lanterns(s, from, to, { seed: 141 + i * 5, count });
}
/** rain that has not run off yet: the market's colours lie in it before one sees the market. (From his eye's height a light lies in the ground a third of the way to it) */
export const POOLS: readonly Puddle[] = [[93.8, 90.8, 2.5, 1.2, -12], [97.8, 91.6, 2.6, 1.3, 8], [97.2, 89.9, 1.7, .7, -20], [101.8, 90.6, 2.2, 1, 14], [108.6, 90.8, 2.9, 1.5, -6], [105, 88.4, 1.7, .8, 30], [91, 87.6, 1.5, .7, 24]];
/** what lies in the pools beside the district's own lamps: the lanterns, which light nothing themselves, and the neon as bright as it looks */
export const LIE: readonly Lamp[] = [...LINES.flatMap(([a, b, n]) => Array.from({ length: n }, (_, i): Lamp => { const t = (i + .5) / n; return { at: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - .9, a[2] + (b[2] - a[2]) * t], colour: [1, .36, .12], power: 90, reach: 4, kind: 'sign' }; })), { at: [103.4, Y + 4.3, 96], colour: [.2, .85, 1], power: 260, reach: 8, kind: 'sign' }];

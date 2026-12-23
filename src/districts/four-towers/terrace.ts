// Where the 80 m stair from Station Road comes up: a stone terrace beside the road, and a threshold through the railing onto it. Whoever comes up here has walked, and nobody
// who lives here ever has: so there is a railing, a mat, a lamp, and a man who looks at one's shoes.
import type { Block } from '../../look/kit/block';
import type { Shape, V3 } from '../../look/parts/shape';
import { ROCK, TERRACE, Y, onTerrace } from './plan';
import { ALABASTER, BAND, BRONZE, JADE, PALE, WALL, WARM, shaded } from './stone';

const { turn, side, from, south, end, gate, over } = TERRACE;
export interface Run { at: V3; turn: number; long: number }
/** a railing from one place of the terrace to another: `a` along it from the stair to the road, `b` across it to the north */
const run = (a0: number, b0: number, a1: number, b1: number): Run => { const [x, z] = onTerrace(a0, b0), [p, q] = onTerrace(a1, b1); return { at: [x, ROCK, z], turn: Math.atan2(-(q - z), p - x) * 180 / Math.PI, long: Math.hypot(p - x, q - z) }; };
/** both sides over the drop, and in towards the threshold; in the south it begins at the corner of the small house that stands there */
export const TERRACE_RUNS: readonly Run[] = [run(from, side, end, side), run(end, side, end, gate), run(end, gate, over, gate), run(south[0], south[1], south[0], -side), run(south[0], -side, end, -side), run(end, -side, end, -gate), run(end, -gate, over, -gate)];
/** the two posts with light in them, where the threshold begins: along and across */
export const LIGHTS = [[end, gate + .02], [end, -gate - .02]] as const;
export function terraceFloor(wet: Shape): void {
  const at = (a: number, b: number, up: number): V3 => { const [x, z] = onTerrace(a, b); return [x, ROCK + up, z]; }, flat = (a0: number, a1: number, b0: number, b1: number, by: typeof PALE, up = .02): void => wet.quad(at(a0, b0, up), at(a1, b0, up), at(a1, b1, up), at(a0, b1, up), by, { uv: [[a0, b0], [a1, b0], [a1, b1], [a0, b1]] });
  const lies = (a0: number, a1: number, b0: number, b1: number): void => { const n = Math.max(1, Math.round((a1 - a0) / 1.6)), m = Math.max(1, Math.round((b1 - b0) / 1.1)); for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) flat(a0 + (a1 - a0) * i / n, a0 + (a1 - a0) * (i + 1) / n, b0 + (b1 - b0) * k / m, b0 + (b1 - b0) * (k + 1) / m, (i + k) % 2 ? PALE : { ...PALE, tint: [1.2, 1.14, 1.04] }); };
  lies(from, south[0], .4, side); lies(south[0], end, -side, side); lies(end, over - 1.2, -gate, gate); flat(end - .3, end, -gate, gate, BAND, .024);
}
export function terrace(s: Shape): void {
  // the threshold: one slab of pale stone over the gap between terrace and road, a strip of bronze at either end
  const [x, z] = onTerrace((TERRACE.gap[0] + TERRACE.gap[1]) / 2, 0), half = (TERRACE.gap[1] - TERRACE.gap[0]) / 2;
  s.at([x, 0, z], turn, () => { s.box([-half, Y - .2, -gate], [half, Y + .012, gate], WALL, { bevel: .012 }); for (const e of [-1, 1]) s.box([e * (half - .06) - .02, Y + .008, -gate], [e * (half - .06) + .02, Y + .02, gate], BRONZE, { skip: 'yzZ' }); });
  for (const [a, b] of LIGHTS) { const [p, q] = onTerrace(a, b); s.at([p, ROCK, q], turn, () => { s.box([-.25, 0, -.25], [.25, 1.7, .25], WALL, { skip: 'y', bevel: .02 }); s.box([-.19, 1.7, -.19], [.19, 2.2, .19], { ...ALABASTER, glow: .12 }, { skip: 'yY' }); s.box([-.27, 2.2, -.27], [.27, 2.27, .27], BRONZE, { bevel: .015 }); }); s.lamp({ at: [p, ROCK + 1.9, q], colour: WARM, power: 5, reach: 6, kind: 'lamp' }); }
}
/** The last house of the stair stands in full view of the road: the city's plain box, which Station Road draws with its windows. The rich have paid for the side they see, a
 *  cornice, a foot of green stone and a lamp; the balcony, the pipe and the creeper are the doorman's own, who lives there */
const HOUSE = { a: -.83, b: -1.01, long: 3.75, half: 1.35, high: 5.9 } as const;
export function house(b: Block): void {
  const s = b.walls, { long, half, high } = HOUSE, [x, z] = onTerrace(HOUSE.a, HOUSE.b), [p, q] = onTerrace(HOUSE.a + long + .02, HOUSE.b);
  s.at([x, ROCK, z], turn, () => { const ring = (out: number, y0: number, y1: number, by: typeof PALE): void => { s.box([-long - out, y0, -half - out], [long + out, y1, half + out], by, { bevel: .015 }); };
    ring(.2, high - .22, high + .06, WALL); ring(.1, high - .34, high - .22, BRONZE); ring(.05, 0, .42, JADE); ring(.07, .42, .46, BRONZE); });
  // on the side towards the road: +x is north there, where one walks by
  s.at([p, ROCK, q], turn + 90, () => { s.box([.98, 2.36, 0], [1.06, 2.44, .3], BRONZE); s.box([.9, 1.98, .2], [1.14, 2.36, .42], { ...ALABASTER, glow: .12 }); });
  const [u, v] = onTerrace(HOUSE.a + long + .4, HOUSE.b + 1.02); s.lamp({ at: [u, ROCK + 2.1, v], colour: WARM, power: 4, reach: 5, kind: 'lamp' });
  const on = (along: number, y: number, out: number): V3 => { const [g, h] = onTerrace(HOUSE.a + long + .02 + out, HOUSE.b + along); return [g, ROCK + y, h]; };
  shaded(b.leaves, () => { b.draw('balcony', on(-.1, 2.95, 0), turn + 90, { seed: 9, wide: 2 }); b.draw('climber', on(.7, high - .3, 0), turn + 90, { seed: 13, wide: 1.2, high: 2.6 }); b.draw('pot', on(-.85, 0, .4), turn + 90, { seed: 6 }); });
  b.draw('pipes', on(-1.2, .46, 0), turn + 90, { seed: 6, high: high - .8 });
}

// How one lives on a stair without a lamp. A rope runs along the homes at the height of a hand, with a rag knotted into it at every door: so they find their own
// in the dark. What each home owns stands outside it, always by the same side of the door, or somebody would fall over it. At the top lies what the carriers
// have brought down so far.
import type { Shape, Paint, V3 } from '../../look/parts/shape';
import { p } from '../../look/things/make';
import { HALF } from '../sparrow-town/where';
import type { Put } from '../sparrow-town/props';
import { IRON, ROPE } from '../sparrow-town/steel';
import { rise } from './where';

/** the doors, as shapes.ts sets them: every second bay. (The first stands behind the crates) */
export const DOORS = [14.8, 23.2, 31.6, 40, 48.4] as const;
const WALL = -HALF + .06, HAND = 1.02, RAGS: readonly Paint[] = [p('plain', [.3, .06, .045], { grime: .4 }), p('plain', [.26, .2, .07], { grime: .4 }), p('plain', [.2, .22, .23], { grime: .4 })];

/** the rope from hook to hook, a hook every 2 m, slack between them, and the rags: one at the first door, two at the second, and so on */
export function rope(s: Shape): void {
  const from = 9, to = 50, every = 2, q = WALL + .17, hook = (x: number): V3 => [x, rise(x) + HAND, q];
  for (let x = from; x < to; x += every) { const [, a] = hook(x), [, b] = hook(x + every); s.tube([0, 1, 2, 3, 4].map((k): V3 => [x + every * k / 4, a + (b - a) * k / 4 - .09 * Math.sin(k / 4 * Math.PI), q]), .014, ROPE, 5); }
  for (let x = from; x <= to; x += every) s.tube([[x, rise(x) + HAND + .05, WALL], [x, rise(x) + HAND + .03, q], [x, rise(x) + HAND - .03, q + .02]], .009, IRON, 4);
  for (const [n, x] of DOORS.entries()) for (let k = 0; k <= n; k++) {
    // a strip of cloth tied round the rope: the knot, and its two ends
    const u = x - .78 - k * .11, y = rise(u) + HAND - .05, paint = RAGS[(n + k) % RAGS.length]!, long = .2 + (n * 3 + k * 5) % 4 * .035;
    s.box([u - .03, y - .03, q - .03], [u + .03, y + .03, q + .03], paint, { bevel: .015 });
    for (const d of [-1, 1]) { const a: V3 = [u - .022, y, q + .02], b: V3 = [u + .022, y, q + .02], c: V3 = [u + .03 + d * .03, y - long, q + .035 + d * .012], e: V3 = [u - .03 + d * .03, y - long + .02, q + .035 + d * .012]; s.quad(a, b, c, e, paint); s.quad(b, a, e, c, paint); }
  }
}
const at = (name: string, x: number, q: number, turn: number, up = 0): Put => [name, x, q, turn, rise(x) + up];
export const PUTS: readonly Put[] = [
  // the shoes by the door, a pot to wash in, a seat for the evening
  at('boots', 16.05, -2.2, 10), at('hamper', 19.1, -2.1, 0), at('boots', 24.15, -2.2, -15), at('repair-stool', 25.1, -2.05, 30), at('kettle', 25.1, -2.05, 60, .56),
  at('jute-sack', 32.95, -2.15, 80), at('boots', 40.95, -2.2, 5), at('market-bench', 36.6, -2.15, 0), at('teacups', 36.9, -2.15, 80, .454), at('hamper', 41.9, -2.1, 10),
  // what has been brought down so far: plates, kegs, a sack over the best of it
  at('plate-stack', 54.2, -1.9, 4), at('plate-stack', 54.15, -1.9, -5, .45), at('rivet-keg-shut', 52.4, -2.1, 0), at('rivet-keg-shut', 52.9, -2.1, 40), at('rivet-keg', 52.65, -1.65, 15), at('jute-sack', 54.2, -1.85, 10, .9),
  // the frames they carry it on, set down for a moment
  at('carry-frame', 50.1, -2.05, 12), at('carry-frame', 51.0, -2.1, -8),
  at('cable-drum', 56.6, 1.5, 15), at('tool-bag', 55.6, -1.75, -30), at('sledge', 53.3, -1.3, 70),
];

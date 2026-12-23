// The foot of the studio's stair in the gap. The studio is shut, and so is this: old painted flats out of the show are screwed round the posts, as high as
// the second landing, and towards the hall there is a door of planks with a bar across it. The stair itself is the city's.
import type { Block } from '../../look/kit/block';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { dice } from '../../look/stand/street';
import { p, plain } from '../../look/things/make';
import { DECK, STAIR } from './where';

const LATH: Paint = p('wood-planks', [1.25, 1, .7], { grime: .5 }), IRON: Paint = p('metal-flaking', [.36, .5, .46], { grime: .6, wet: .3 }), RED: Paint = p('wood-planks', [.98, .17, .09], { turn: true, grime: .5, wet: .3 });
type RGB = readonly [number, number, number];
/** what was painted on them: hills one behind the other under an evening sky, seen from the audience */
const SKY: readonly RGB[] = [[.16, .3, .5], [.38, .42, .52], [.74, .48, .38], [.92, .62, .3]], HILLS: readonly RGB[] = [[.42, .44, .5], [.2, .38, .4], [.09, .26, .23]];
const old = (c: RGB): Paint => plain([...c], { grime: .55 });
/** a flat of canvas on laths, its foot at 0, +z outward */
export function flat(s: Shape, x0: number, x1: number, high: number, seed: number): void {
  const r = dice(seed), w = x1 - x0, n = 14, z = .05;
  SKY.forEach((c, i) => { const a = high * (1 - i / SKY.length), b = high * (1 - (i + 1) / SKY.length); s.quad([x0, b, z], [x1, b, z], [x1, a, z], [x0, a, z], old(c)); });
  HILLS.forEach((c, k) => { const at = (i: number): V3 => { const t = i / n; return [x0 + w * t, high * (.62 - k * .17) + Math.sin(t * (4 + k * 2.3) + seed + k) * high * .1 + Math.sin(t * 11 + seed * 2) * high * .025, z + .004 * (k + 1)]; };
    for (let i = 0; i < n; i++) { const a = at(i), b = at(i + 1); s.quad([a[0], 0, a[2]], [b[0], 0, b[2]], b, a, old(c)); } });
  // a moon or a sun, cut out of tin and nailed on; not on every one
  if (r() < .6) { const cx = x0 + w * (.25 + r() * .5), cy = high * .8, R = .24; for (let i = 0; i < 16; i++) { const a = i / 16 * 2 * Math.PI, b = (i + 1) / 16 * 2 * Math.PI, m = (a + b) / 2; s.quad([cx, cy, z + .03], [cx + Math.cos(a) * R, cy + Math.sin(a) * R, z + .03], [cx + Math.cos(m) * R, cy + Math.sin(m) * R, z + .03], [cx + Math.cos(b) * R, cy + Math.sin(b) * R, z + .03], plain([.74, .56, .26])); } }
  for (const [a, b, c, d] of [[x0, 0, x1, .09], [x0, high - .09, x1, high], [x0, 0, x0 + .07, high], [x1 - .07, 0, x1, high]] as const) s.box([a, b, z], [c, d, z + .06], LATH, { bevel: .008, skip: 'z' });
  s.quad([x1, 0, 0], [x0, 0, 0], [x0, high, 0], [x1, high, 0], LATH);
}
export function stairFoot(b: Block): void {
  const s = b.walls, { x0, x1, z0, z1, top } = STAIR, high = top - DECK, wx = x1 - x0, wz = z1 - z0, half = wx / 2;
  // two flats on each long side, one towards the gap
  b.at([x0, DECK, z1], 0, () => { flat(s, 0, half - .02, high, 3); flat(s, half + .02, wx, high, 8); }); b.at([x1, DECK, z0], 180, () => { flat(s, 0, half - .02, high, 5); flat(s, half + .02, wx, high, 12); });
  b.at([x0, DECK, z0], -90, () => { flat(s, 0, wz, high, 21); });
  // a lamp on an arm over the ones that are seen from the gap
  for (const [x, z] of [[x0 - .9, (z0 + z1) / 2], [(x0 + x1) / 2, z1 + .9]] as const) s.lamp({ at: [x, top + .25, z], colour: [1, .74, .44], power: 60, reach: 8, kind: 'lamp' });
  // towards the hall the door, its bar, a chain with a lock, and a lamp over it
  b.at([x1, DECK, z1], 90, () => { for (let i = 0; i < 9; i++) { const w = wz / 9, d = i % 3 * .008; s.box([i * w + .008, .04, 0], [(i + 1) * w - .008, high, .06 + d], RED, { bevel: .008, skip: 'z' }); } for (const y of [.5, high - .5]) s.box([.05, y, .07], [wz - .05, y + .13, .11], IRON, { bevel: .01 }); s.box([.2, 1.12, .1], [wz - .2, 1.27, .2], LATH, { bevel: .02 });
    for (const e of [.45, wz - .45]) s.box([e - .06, 1.04, .08], [e + .06, 1.35, .24], IRON, { bevel: .015 }); s.box([wz / 2 - .07, .86, .2], [wz / 2 + .07, 1.02, .27], plain([.62, .4, .14], { metal: 1, wet: .6 }), { bevel: .02 }); s.tube([[wz / 2 - .05, 1.02, .235], [wz / 2 - .04, 1.12, .235], [wz / 2 + .04, 1.12, .235], [wz / 2 + .05, 1.02, .235]], .014, IRON, 5);
    s.tube([[wz / 2, high - .12, .1], [wz / 2, high + .05, .45], [wz / 2, high - .1, .6]], .025, IRON, 6); s.box([wz / 2 - .14, high - .3, .47], [wz / 2 + .14, high - .1, .73], plain([1, .34, .12], { glow: .9 }), { bevel: .05 }); s.lamp({ at: [wz / 2, high - .5, .8], colour: [1, .42, .18], power: 55, reach: 8, kind: 'lamp' }); });
}
interface Stop { x: number; y: number; z: number; hx: number; hy: number; hz: number }
export const stairStops = (): Stop[] => [{ x: (STAIR.x0 + STAIR.x1) / 2, y: (DECK + STAIR.top) / 2, z: (STAIR.z0 + STAIR.z1) / 2, hx: (STAIR.x1 - STAIR.x0) / 2 + .1, hy: (STAIR.top - DECK) / 2, hz: (STAIR.z1 - STAIR.z0) / 2 + .1 }];

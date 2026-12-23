// The forecourt: twenty metres of polished stone with nothing on them but one pine, which three men look after. Hedges keep out the sight of the lifts that everybody
// else uses, and two lit posts stand where the road leaves the rich behind.
import type { Block } from '../../look/kit/block';
import type { Shape, V3 } from '../../look/parts/shape';
import { turned } from '../../look/things/make';
import { cloudPine, hedge } from '../cloud-gardens/plants';
import { COURT, Y, east } from './plan';
import { ALABASTER, BAND, BRONZE, COVE, PALE, WALL, WARM } from './stone';

const { x1, z0, z1, pine: [px, pz], ring, gap } = COURT, FROM = 137.4;
/** the walls round it, from and to, x and z: the one to the first tower is bare, the others have a hedge on them */
export const WALLS: readonly (readonly [number, number, number, number])[] = [[FROM, z0 - .22, x1, z0 - .22], [x1, z0, x1, gap[0]], [x1, gap[1], x1, z1 + .3], [140.6, z1 + .3, x1, z1 + .3]];
/** the two posts where the road goes on, and two at the gap */
export const POSTS: readonly (readonly [x: number, z: number, high: number])[] = [[132.95, z1 - .2, 2.7], [140.2, z1 + .3, 2.7], [x1, gap[0], 1.7], [x1, gap[1], 1.7]];

export function courtFloor(wet: Shape): void {
  const y = Y + .018, step = 2.4, flat = (a: number, b: number, c: number, d: number, A: number, by: typeof PALE, up = 0): void => wet.quad([a, y + up, d], [b, y + up, d], [b, y + up, c], [A, y + up, c], by, { uv: [[a, -d], [b, -d], [b, -c], [A, -c]] });
  const n = Math.round((z1 - z0) / 1.7);
  for (let i = 0; i < n; i++) { const c = z0 + (z1 - z0) * i / n, d = z0 + (z1 - z0) * (i + 1) / n; let a = east(d), top = east(c); for (let b = Math.ceil((a + .4) / step) * step; a < x1; b += step) { const e = Math.min(b, x1); flat(a, e, c, d, top, (i + Math.round(b / step)) % 2 ? PALE : { ...PALE, tint: [1.16, 1.1, 1] }); a = top = e; } }
  for (let x = 141.6; x < x1; x += 4.8) wet.quad([x, y + .003, z1], [x + .04, y + .003, z1], [x + .04, y + .003, z0], [x, y + .003, z0], BRONZE);
  const p = (q: number, k: number, up: number): V3 => [px + Math.sin(k / 40 * 6.2832) * q, y + up, pz + Math.cos(k / 40 * 6.2832) * q];
  for (let k = 0; k < 40; k++) wet.quad(p(ring + 1.1, k, .006), p(ring + 1.1, k + 1, .006), p(ring, k + 1, .006), p(ring, k, .006), BAND);
}
export function court(b: Block): void {
  const s = b.walls;
  WALLS.forEach(([a, c, d, e], i) => { const wide = a === d ? .3 : 0, deep = c === e ? .3 : 0; s.box([a - wide, Y - .1, c - deep], [d + wide, Y + .55, e + deep], WALL, { skip: 'y', bevel: .02 }); s.box([a - wide - .01, Y + .05, c - deep - .01], [d + wide + .01, Y + .09, e + deep + .01], BRONZE, { skip: 'yY' }); if (i) hedge(b.leaves, s, 60 + i, [a, c], [d, e], Y + .55, .25, i === 1 || i === 2 ? 1.75 : .95); });
  for (const [x, z, high] of POSTS) { s.box([x - .27, Y - .1, z - .27], [x + .27, Y + high - .5, z + .27], WALL, { skip: 'y', bevel: .02 }); s.box([x - .2, Y + high - .5, z - .2], [x + .2, Y + high, z + .2], { ...ALABASTER, glow: .12 }); s.box([x - .29, Y + high, z - .29], [x + .29, Y + high + .07, z + .29], BRONZE, { bevel: .015 }); s.lamp({ at: [x, Y + high - .2, z + (z < -100 ? 0 : -.5)], colour: WARM, power: 5, reach: 5, kind: 'lamp' }); }
  // the ring one may sit on, gravel raked in circles, and the pine leaning out towards the gorge
  turned(s, [px, Y, pz], [[ring, 0], [ring, .4], [ring - .04, .45], [ring - .46, .45], [ring - .5, .4], [ring - .5, .18]], WALL, 40); turned(s, [px, Y, pz], [[ring + .012, .33], [ring + .012, .36]], COVE, 40);
  turned(s, [px, Y + .2, pz], Array.from({ length: 19 }, (_, i): [number, number] => [(ring - .5) * (1 - i / 18), i % 2 ? .025 : 0]), { scan: 'plain', tint: [.3, .28, .25], wet: .3, grime: .1 }, 32);
  cloudPine(b.leaves, s, 5, [px, pz], Y + .2, 5.4, 195); for (const t of [.9, 3.4]) s.lamp({ at: [px + Math.cos(t) * 1.5, Y + .5, pz + Math.sin(t) * 1.5], colour: WARM, power: 5, reach: 5, kind: 'lamp' });
}

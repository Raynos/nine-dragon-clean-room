// The forecourt: twenty metres of polished stone with nothing on them but one pine, which three men look after. Hedges keep out the sight of the lifts that everybody
// else uses, and two lit posts stand where the road leaves the rich behind.
import type { Block } from '../../look/kit/block';
import type { Shape, V3 } from '../../look/parts/shape';
import { turned } from '../../look/things/make';
import { cloudPine } from '../cloud-gardens/plants';
import { bridgeEnd } from '../goodnight-bridge-end/open';
import { kiteStair } from '../kite-stair/open';
import { COURT, ROCK, Y, east } from './plan';
import { ALABASTER, BAND, BRONZE, COVE, PALE, WALL, WARM, dense } from './stone';

const { x1, z0, z1, pine: [px, pz], ring, gap } = COURT, FROM = 137.4;
/** the walls round it, from and to, x and z: the one to the first tower is bare, the others have a hedge on them */
export const WALLS: readonly (readonly [number, number, number, number])[] = [[FROM, z0 - .22, x1, z0 - .22], [x1, z0, x1, gap[0]], [x1, gap[1], x1, z1 + .3], [140.6, z1 + .3, x1, z1 + .3]];
/** the two posts where the road goes on, and two at the gap */
export const POSTS: readonly (readonly [x: number, z: number, high: number])[] = [[132.95, z1 - .2, 2.7], [140.2, z1 + .3, 2.7], [x1, gap[0], 1.7], [x1, gap[1], 1.7]];
/** Gates of bronze, each only as long as what lies behind it is shut: where the road leaves the rich behind, and before the stair that everybody else uses. From post to post, x and z, and how high */
export const GATES: readonly (readonly [x0: number, z0: number, x1: number, z1: number, high: number])[] = [...(bridgeEnd() ? [] : [[133.22, z1 - .06, 139.93, z1 + .16, 2.15] as const]), ...(kiteStair() ? [] : [[x1 - .06, gap[0] + .27, x1 + .06, gap[1] - .27, 1.6] as const])];

/** Behind the gate to the lifts: the sill over to the stair that climbs the cliff to the Kite Roofs, whose lowest landing begins at x 156.4. A low wall on each side of it, with a rail */
export const SILL = { x0: x1 - .2, x1: 156.6, z0: gap[0], z1: gap[1], high: 1.05 } as const;
export function courtFloor(wet: Shape): void {
  /* (the court lies on the rock, 10 cm below the road: drawn as high as the road it took his feet) */ const y = ROCK + .018, sill = Y - ROCK, step = 2.4, flat = (a: number, b: number, c: number, d: number, A: number, by: typeof PALE, up = 0): void => wet.quad([a, y + up, d], [b, y + up, d], [b, y + up, c], [A, y + up, c], by, { uv: [[a, -d], [b, -d], [b, -c], [A, -c]] });
  flat(SILL.x0, SILL.x1, SILL.z0, SILL.z1, SILL.x0, PALE, sill - .01); flat(x1 + .34, x1 + .5, SILL.z0, SILL.z1, x1 + .34, BAND, sill - .004);
  // behind the bare wall, up to the first tower's foot
  flat(FROM - .6, x1 + .3, z0 - 1.9, z0 - .2, FROM - .6, PALE, -.012);
  const n = Math.round((z1 - z0) / 1.7);
  for (let i = 0; i < n; i++) { const c = z0 + (z1 - z0) * i / n, d = z0 + (z1 - z0) * (i + 1) / n; let a = east(d), top = east(c); for (let b = Math.ceil((a + .4) / step) * step; a < x1; b += step) { const e = Math.min(b, x1); flat(a, e, c, d, top, (i + Math.round(b / step)) % 2 ? PALE : { ...PALE, tint: [1.16, 1.1, 1] }); a = top = e; } }
  for (let x = 141.6; x < x1; x += 4.8) wet.quad([x, y + .003, z1], [x + .04, y + .003, z1], [x + .04, y + .003, z0], [x, y + .003, z0], BRONZE);
  const p = (q: number, k: number, up: number): V3 => [px + Math.sin(k / 40 * 6.2832) * q, y + up, pz + Math.cos(k / 40 * 6.2832) * q];
  for (let k = 0; k < 40; k++) wet.quad(p(ring + 1.1, k, .006), p(ring + 1.1, k + 1, .006), p(ring, k + 1, .006), p(ring, k, .006), BAND);
}
export function court(b: Block): void {
  const s = b.walls;
  WALLS.forEach(([a, c, d, e], i) => { const wide = a === d ? .3 : 0, deep = c === e ? .3 : 0; s.box([a - wide, Y - .1, c - deep], [d + wide, Y + .55, e + deep], WALL, { skip: 'y', bevel: .02 }); s.box([a - wide - .01, Y + .05, c - deep - .01], [d + wide + .01, Y + .09, e + deep + .01], BRONZE, { skip: 'yY' }); /* (at the gap it ends before the post, or its leaves hang over the light) */ if (i) dense(b.leaves, s, 60 + i, [a, i === 2 ? c + .3 : c], [d, i === 1 ? e - .3 : e], Y + .55, .25, i === 1 || i === 2 ? 1.75 : .95); });
  for (const [x, z, high] of POSTS) { s.box([x - .27, Y - .1, z - .27], [x + .27, Y + high - .5, z + .27], WALL, { skip: 'y', bevel: .02 }); s.box([x - .2, Y + high - .5, z - .2], [x + .2, Y + high, z + .2], { ...ALABASTER, glow: .12 }); s.box([x - .29, Y + high, z - .29], [x + .29, Y + high + .07, z + .29], BRONZE, { bevel: .015 }); /* (the two low ones at the gap only glow: their lamps light the tower's south side now) */ if (high > 2) s.lamp({ at: [x, Y + high - .2, z - .5], colour: WARM, power: 5, reach: 5, kind: 'lamp' }); }
  // each gate: a sheet below, bars above it, a rail over them, and a lock of pale stone where its two leaves meet
  for (const [a, c, d, e, high] of GATES) {
    const along = d - a > e - c, long = along ? d - a : e - c, mx = (a + d) / 2, mz = (c + e) / 2, n = Math.round(long / .3);
    const bit = (from: number, to: number, y0: number, y1: number, half: number, by = BRONZE): void => { s.box(along ? [a + from, Y + y0, mz - half] : [mx - half, Y + y0, c + from], along ? [a + to, Y + y1, mz + half] : [mx + half, Y + y1, c + to], by); };
    bit(0, long, .06, .78, .025); bit(0, long, high - .07, high, .04); for (let i = 1; i < n; i++) bit(long * i / n - .013, long * i / n + .013, .78, high - .07, .013); bit(long / 2 - .16, long / 2 + .16, .86, 1.24, .05, WALL);
  }
  // the sill over to the cliff's stair
  s.box([SILL.x0, Y - .45, SILL.z0 - .2], [SILL.x1, Y, SILL.z1 + .2], WALL, { bevel: .02 });
  for (const z of [SILL.z0 - .12, SILL.z1 + .12]) { s.box([x1 + .3, Y, z - .11], [SILL.x1 - .02, Y + .7, z + .11], WALL, { skip: 'y', bevel: .015 }); s.box([x1 + .3, Y + SILL.high - .06, z - .04], [SILL.x1 - .02, Y + SILL.high, z + .04], BRONZE, { bevel: .01 }); for (const x of [x1 + .5, SILL.x1 - .16]) s.box([x - .02, Y + .7, z - .02], [x + .02, Y + SILL.high - .06, z + .02], BRONZE, { skip: 'yY' }); }
  // the ring one may sit on, gravel raked in circles, and the pine leaning out towards the gorge
  turned(s, [px, Y, pz], [[ring, ROCK - Y], [ring, .4], [ring - .04, .45], [ring - .46, .45], [ring - .5, .4], [ring - .5, .18]], WALL, 40); turned(s, [px, Y, pz], [[ring + .012, .33], [ring + .012, .36]], COVE, 40);
  turned(s, [px, Y + .2, pz], Array.from({ length: 19 }, (_, i): [number, number] => [(ring - .5) * (1 - i / 18), i % 2 ? .025 : 0]), { scan: 'plain', tint: [.3, .28, .25], wet: .3, grime: .1 }, 32);
  cloudPine(b.leaves, s, 5, [px, pz], Y + .2, 5.4, 195, .4); for (const t of [.9, 3.4]) s.lamp({ at: [px + Math.cos(t) * 1.5, Y + .5, pz + Math.sin(t) * 1.5], colour: WARM, power: 5, reach: 5, kind: 'lamp' });
}

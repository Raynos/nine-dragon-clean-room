// The window cleaners' cradles: four of them hang before the garden tower's front, one over the other to left and to right, from the road up to the eighth
// floor, each on its own two ropes from the ledge at the top. An iron on a davit beside each of them takes the hook. The highest is twice as long, and a kitchen's
// balcony door opens on to it. They are the district's and always there; what is behind the two windows belongs to the side story Let Him Sleep (src/one/stories/four-towers).
import type { Solid } from '../../core/place';
import type { Paint, Shape } from '../../look/parts/shape';
import type { Hook } from '../../zone/hooks';
import { B, Y } from './plan';

/** the tower's front, and how far out a cradle reaches from it */
export const FRONT = B.x - 13, IN = FRONT - .1, OUT = FRONT - 1.45;
export interface Cradle { z0: number; z1: number; y: number; /** its open end, where nothing holds him: 1 south, -1 north */ open: 1 | -1 }
export const CRADLES: readonly [one: Cradle, two: Cradle, three: Cradle, four: Cradle] = [
  { z0: -158.6, z1: -155, y: 341, open: 1 }, { z0: -164.2, z1: -160.6, y: 351.6, open: -1 }, { z0: -158.6, z1: -155, y: 362.2, open: 1 }, { z0: -165.4, z1: -158.7, y: 372.7, open: 1 },
];
/** how far over a cradle its ring hangs: he lets go .9 m under it, and his feet have to clear the rail then */
const OVER = 3.65, RING = FRONT - 2.3;
/** where he comes down on each, and where its ring hangs (z) */
const LANDS = [-157.3, -162, -157.3, -161.6] as const, RINGS = [-156.4, -161, -158.2, -160.7] as const;
export const irons: readonly Hook[] = CRADLES.map((c, i) => { const dx = (IN + OUT) / 2 - RING, dz = LANDS[i]! - RINGS[i]!; return { id: `cradle-${i + 1}`, at: [RING, c.y + OVER, RINGS[i]!], turn: Math.atan2(dx, dz) * 180 / Math.PI, floor: c.y, in: Math.hypot(dx, dz), hangs: .6 }; });
/** he may be up there: from the road to over the highest rail */
export const CLIMB = { min: { x: FRONT - 5, y: Y - .6, z: -167 }, max: { x: FRONT + .6, y: CRADLES[3].y + 5.5, z: -153.5 } } as const;

const slab = (c: Cradle): Solid => ({ tone: 'floor', x: (IN + OUT) / 2, y: c.y - .09, z: (c.z0 + c.z1) / 2, hx: (IN - OUT) / 2, hy: .09, hz: (c.z1 - c.z0) / 2 });
/** along a drop he is held on foot, as elsewhere here; `out`: which way it is, in degrees as a facing */
const rim = (x: number, z: number, long: number, y: number, out: number): Solid => { const a = out * Math.PI / 360; return { tone: 'wall', x, y: y + 1.2, z, hx: long / 2, hy: 1.3, hz: .05, rot: { x: 0, y: Math.sin(a), z: 0, w: Math.cos(a) }, edge: 1 }; };
export const cradleSolids = (): Solid[] => CRADLES.flatMap((c) => [slab(c), rim(OUT + .06, (c.z0 + c.z1) / 2, c.z1 - c.z0, c.y, 270), c.open > 0 ? rim((IN + OUT) / 2, c.z0 + .06, IN - OUT, c.y, 180) : rim((IN + OUT) / 2, c.z1 - .06, IN - OUT, c.y, 0)]);

const FRAME: Paint = { scan: 'plain', tint: [.42, .44, .46], metal: .8, wet: .4, grime: .35 }, ORANGE: Paint = { scan: 'plain', tint: [.62, .2, .05], wet: .35, grime: .4 }, PLANK: Paint = { scan: 'wood-planks', tint: [1.3, 1.1, .85], wet: .25, grime: .4 }, ROPE: Paint = { scan: 'plain', tint: [.05, .05, .055], wet: .4 }, ZINC: Paint = { scan: 'plain', tint: [.3, .31, .32], metal: .6, wet: .5, grime: .3 };
export function cradles(s: Shape): void {
  CRADLES.forEach((c, i) => {
    const { y, z0, z1 } = c, top = B.bodies[0][4] + .5, ends = [z0 + .05, z1 - .05] as const, open = c.open > 0 ? z1 : z0;
    s.box([OUT, y - .06, z0], [IN, y, z1], PLANK); s.box([OUT - .02, y - .16, z0], [OUT + .04, y + .1, z1], ORANGE, { bevel: .01 }); s.box([IN - .05, y - .16, z0], [IN, y - .06, z1], FRAME, { skip: 'zZ' });
    for (const z of ends) {
      for (const x of [OUT + .02, IN - .04]) s.box([x - .025, y - .1, z - .025], [x + .025, y + (x < FRONT - 1 ? 1.04 : 2.1), z + .025], FRAME, { skip: 'yY' }); s.box([OUT, y - .14, z - .03], [IN, y - .06, z + .03], FRAME, { skip: 'xX' });
      // (its two ropes go up by the wall, out of his way)
      s.box([IN - .052, y + 2.1, z - .012], [IN - .028, top, z + .012], ROPE, { skip: 'yY' });
    }
    for (const up of [.52, 1.02]) { s.box([OUT, y + up - .02, z0], [OUT + .04, y + up + .02, z1], FRAME, { skip: 'zZ' }); const z = open === z0 ? z1 : z0, a = Math.min(z, z + (z === z0 ? .05 : -.05)); s.box([OUT, y + up - .02, a], [IN, y + up + .02, a + .05], FRAME, { skip: 'xX' }); }
    // the davit with the ring's chain
    const r = irons[i]!.at, up = r[1] + .6; s.box([r[0] - .05, up, r[2] - .035], [FRONT + .1, up + .08, r[2] + .035], FRAME, { bevel: .01 }); s.tube([[FRONT + .05, up - .9, r[2]], [FRONT - .95, up + .02, r[2]]], .022, FRAME, 5);
    // what a window cleaner leaves behind
    const q = open === z0 ? z1 - .5 : z0 + .5; if (i !== 1) { s.tube([[OUT + .32, y, q], [OUT + .32, y + .28, q]], .13, ZINC, 9, true); if (i !== 3) s.tube([[OUT + .32, y + .2, q], [IN - .1, y + 1.5, q + .1]], .014, PLANK, 5); }
  });
}

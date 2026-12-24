// The iron deck behind the sixth engine, over the west cliff: 8 m by 20 m of grating behind the bolted gate, a rail on three sides, and the drum by which one brakes that wheel or
// lets it run. One sees it through the bars; the gate opens when the story has ended (look.ts), and then Fung stands there (src/zone/open/fung.ts). Shapes for the worker; the numbers are in plate.ts.
import type { Solid } from '../../core/place';
import { Shape, type Paint, type V3 } from '../../look/parts/shape';
import { IRON, OCHRE, RED, WOOD } from './engine';
import { DRUM6, HEAVE, PLATE, STEPS } from './plate';
import { GATE, ROAD, SHELF } from './where';

const DARK: Paint = { scan: 'plain', tint: [.018, .02, .024], wet: .2 }, ROPE: Paint = { scan: 'plain', tint: [.42, .33, .2] }, BARS: Paint = { ...IRON, tint: [.42, .41, .42] };
const rails: readonly (readonly [ax: number, az: number, bx: number, bz: number])[] = [[PLATE.x0, PLATE.z0, PLATE.x0, PLATE.z1], [PLATE.x0, PLATE.z0, PLATE.x1, PLATE.z0], [PLATE.x0, PLATE.z1, PLATE.x1, PLATE.z1]];
export function deck(s: Shape): void {
  const { x0, x1, z0, z1 } = PLATE, y = ROAD;
  // the shelf goes on to its frame in the north; black under the bars, for there it goes down; the bars along it, and rods across
  s.quad([x0, SHELF + .014, z1], [x1, SHELF + .014, z1], [x1, SHELF + .014, z0], [x0, SHELF + .014, z0], DARK, { normal: [0, 1, 0] }); s.box([x0 - .5, SHELF, z0 - 1.7], [x1 + .1, y, z0 - .08], { scan: 'paving-blocks', tint: [.8, .72, .62], grime: .6 }, { skip: 'y' });
  for (let x = x0 + .06; x < x1; x += .115) s.box([x - .014, SHELF + .015, z0], [x + .014, y, z1], BARS, { skip: 'yzZ' }); for (let z = z0 + .25; z < z1; z += .5) s.box([x0, SHELF + .02, z - .012], [x1, y - .008, z + .012], BARS, { skip: 'yxX' });
  // the frames it lies in, ochre at the edge, and the worn plate before the drum
  for (const z of [z0, (z0 * 2 + z1) / 3, (z0 + 2 * z1) / 3, z1]) s.box([x0, SHELF, z - .07], [x1, y + .012, z + .07], IRON, { bevel: .01, skip: 'y' }); for (const x of [x0, x1]) s.box([x - .08, SHELF - .2, z0 - .07], [x + .08, y + .014, z1 + .07], OCHRE, { bevel: .01 });
  s.box([HEAVE.x - .75, y - .01, HEAVE.z - .9], [HEAVE.x + 1.2, y + .012, HEAVE.z + .9], { ...IRON, tint: [.8, .78, .74] }, { bevel: .008 });
  // the rail: posts, two bars, a line of rope that was put in where a third one is missing
  for (const [ax, az, bx, bz] of rails) {
    const long = Math.hypot(bx - ax, bz - az), n = Math.round(long / 1.95), at = (k: number, up: number): V3 => [ax + (bx - ax) * k, y + up, az + (bz - az) * k];
    for (let i = 0; i <= n; i++) s.tube([at(i / n, -.05), at(i / n, 1.12)], .032, RED, 6, true); for (const up of [1.1, .56]) s.tube([at(0, up), at(1, up)], up > 1 ? .03 : .02, up > 1 ? RED : IRON, 6);
  }
  // the drum: an iron wheel with teeth, its band, and the rod up to the engine
  const { x, z, r } = DRUM6; s.box([x - .5, y - .02, z - .85], [x + .22, y + .3, z + .85], IRON, { bevel: .03 }); for (const e of [-1, 1]) s.box([x - .3, y + .2, z + e * .62 - .09], [x - .1, y + 1.45, z + e * .62 + .09], OCHRE, { bevel: .02 });
  s.tube([[x - .34, y + r + .05, z], [x - .02, y + r + .05, z]], r, { ...RED, tint: [.9, .32, .2] }, 28, true); s.tube([[x - .42, y + r + .05, z], [x + .02, y + r + .05, z]], .2, IRON, 14, true); s.tube([[x - .26, y + r + .05, z], [x - .1, y + r + .05, z]], r + .05, IRON, 28);
  for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2, c = Math.cos(a), q = Math.sin(a), cy = y + r + .05 + q * (r + .07), cz = z + c * (r + .07); if (cy > y + .25) s.box([x - .32, cy - .055, cz - .055], [x - .05, cy + .055, cz + .055], IRON); } for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + .3; s.tube([[x - .38, y + r + .05, z], [x - .38, y + r + .05 + Math.sin(a) * r * .9, z + Math.cos(a) * r * .9]], .045, IRON, 5); }
  s.tube([[x - .1, y + 2 * r, z], [x + 2.2, y + 6, z + 1.2], [x + 5.2, y + 14, z + 2.6]], .03, IRON, 5);
  // boxes of bolts, stamped; the last one has her blanket and a tin cup on it
  for (const [i, [cx, cz, hx, hz, top]] of STEPS.entries()) for (let k = 0; k <= i; k++) { const a = y + top * k / (i + 1), b = y + top * (k + 1) / (i + 1); s.box([cx - hx, a + .01, cz - hz], [cx + hx, b, cz + hz], { ...WOOD, tint: [.9 + .15 * ((i + k) % 2), .7, .5] }, { bevel: .025 }); for (const e of [-1, 1]) s.box([cx + e * hx * .62 - .05, a + .01, cz - hz - .015], [cx + e * hx * .62 + .05, b + .008, cz + hz + .015], IRON, { bevel: .005 }); }
  // the blade that was changed last lies along the rail, one end in a sling
  s.tube([[PLATE.x0 + .5, y + .16, PLATE.z0 + 1], [PLATE.x0 + .48, y + .17, PLATE.z0 + 3.4]], .09, { ...WOOD, tint: [.7, .62, .5] }, 7, true);
}
/** the gate's leaf, from its hinge in the south: closed it lies along -z */
export function leaf(): Shape {
  const s = new Shape(), w = GATE.wide; for (let k = .16; k < w - .04; k += .24) s.tube([[0, .1, -k], [0, 2.45, -k]], .028, IRON, 5); for (const h of [.14, 1.2, 2.45]) s.box([-.045, h - .05, -w + .04], [.045, h + .05, -.02], IRON); s.tube([[.09, 1.32, -w + .1], [.09, 1.32, -w + 1.1]], .035, RED, 7, true); return s;
}
const box = (x0: number, x1: number, z0: number, z1: number, y0: number, y1: number): Solid => ({ tone: 'wall', x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, hz: (z1 - z0) / 2 });
/** what is solid there, the gate not with it */
export const deckSolids = (): Solid[] => [
  { ...box(PLATE.x0, PLATE.x1 + .4, PLATE.z0, PLATE.z1, SHELF - .3, ROAD), tone: 'floor' }, ...rails.map(([ax, az, bx, bz]) => box(Math.min(ax, bx) - .05, Math.max(ax, bx) + .05, Math.min(az, bz) - .05, Math.max(az, bz) + .05, SHELF, ROAD + 1.12)),
  box(DRUM6.x - .5, DRUM6.x + .2, DRUM6.z - 1.25, DRUM6.z + 1.25, ROAD, ROAD + 2.6), ...STEPS.map(([x, z, hx, hz, top]) => box(x - hx, x + hx, z - hz, z + hz, ROAD, ROAD + top)),
];

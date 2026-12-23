// What of ours one stands on or bumps into: for the shapes, and for the test that flies through it.
import type { Solid } from '../../core/place';
import type { Soft } from '../../move/catches';
import { NET, houseOf } from './where';

/** The net along the cliff, from the engine house to where the street turns away, from the towers' feet to under the street. A step off the lip ends here */
export const NETS = [
  { x0: 161.6, x1: 167.4, z0: -178.4, z1: -140 }, { x0: 161.6, x1: 169.4, z0: -140, z1: -133 }, { x0: 161.6, x1: 169.4, z0: -125.5, z1: -113.2 },
  // open where the city's own stair comes up through it, with a strip on either side: the way in on foot, and out of the net again
  { x0: 161.6, x1: 164.3, z0: -133, z1: -125.5 }, { x0: 167.75, x1: 169.4, z0: -131.2, z1: -127.3 },
] as const;
/** the lofts where kites are kept: on whose roof, the middle of the front, half as wide as deep, and how high the walls are */
export interface Loft { house: string; x: number; y: number; z: number; half: number; high: number }
const loft = (id: string, dx: number, dz: number): Loft => { const h = houseOf(id); return { house: id, x: h.x + dx, y: h.top, z: h.z + dz, half: 1.5, high: 2.3 }; };
export const LOFTS: readonly Loft[] = [loft('e1', 1, -.4), loft('b4', -.8, 2.4), loft('e2', 2.2, 2.2)];
/** boards from one roof to the next: from x to x */
export const PLANKS = [{ x0: 182.7, x1: 185.1, y: 404.22, z: -152.6 }, { x0: 184.2, x1: 186.6, y: 404.22, z: -135.4 }] as const;
const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): Solid => ({ tone: 'wall', x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, hz: (z1 - z0) / 2 });
/** the same nets as what catches him: they take any fall */
export const softsOf = (): Soft[] => NETS.map(({ x0, x1, z0, z1 }, i) => ({ ...box(x0, x1, NET - .12, NET, z0, z1), id: `kite-net-${i}`, kind: 'net' }));
export const solidsOf = (): Solid[] => [
  ...PLANKS.map((p) => box(p.x0, p.x1, p.y - .08, p.y, p.z - .52, p.z + .52)),
  // (a loft that is turned looks to the east: its body lies behind its front)
  ...LOFTS.map((l, i) => { const [x, z] = i % 2 ? [l.x - l.half, l.z] : [l.x, l.z - l.half]; return box(x - l.half, x + l.half, l.y, l.y + l.high + .5, z - l.half, z + l.half); }), box(204.95, 205.25, 395, 398.6, -170, -98),
];

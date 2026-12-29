// What of ours one stands on or bumps into: for the shapes, and for the test that flies through it.
import type { Solid } from '../../core/place';
import type { Soft } from '../../move/catches';
import { card as lift } from '../kite-lift/card';
import { GATE, STANDS as ROUND } from '../bell-round/where';
import { STREET_END } from '../kite-lift/where';
import { crossbars } from './stair';
import { BRIDGE, CLOCK, ENGINE, NET, STACK, STACKS, STAIR, STREET, houseOf } from './where';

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
/** the kite makers' two bays on the tower's wall, across the wind from the first houses (workshop.ts) */
export const SHOPS = { x0: 161.98, x1: 163.05, z0: -153.5, z1: -143.5 } as const;
/** boards from one roof to the next: from x to x */
export const PLANKS = [{ x0: 182.7, x1: 185.1, y: 404.22, z: -152.6 }, { x0: 184.2, x1: 186.6, y: 404.22, z: -135.4 }, { x0: 193.5, x1: 195.9, y: 404.22, z: -156.4 }] as const;
const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): Solid => ({ tone: 'wall', x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, hz: (z1 - z0) / 2 });
/** the same nets as what catches him: they take any fall */
export const softsOf = (): Soft[] => [...NETS.map((n) => [n, NET] as const), ...RING.map((n) => [n, HIGH] as const)].map(([{ x0, x1, z0, z1 }, y], i) => ({ ...box(x0, x1, y - .12, y, z0, z1), id: `kite-net-${i}`, kind: 'net' }));
/** The net round the engine house, just under its roof: from up there it is further down than anybody's legs bear. So far out from the roof's edge it reaches. In the north
 *  the ridge begins, whose nets carry it on (ridge.ts): there it is open */
const WIDE = 3; export const HIGH = 418, AROUND = { x0: ENGINE.x - ENGINE.hx - WIDE, x1: ENGINE.x + ENGINE.hx + WIDE, z0: ENGINE.z - ENGINE.hz - WIDE, z1: ENGINE.z + ENGINE.hz + WIDE } as const;
/** where the footbridge (ridge.ts) crosses its south rim, from x to x */ export const GAP = [185.95, 187.75] as const;
export const RING = [
  { x0: AROUND.x0, x1: AROUND.x0 + WIDE + .1, z0: AROUND.z0, z1: AROUND.z1 }, { x0: AROUND.x1 - WIDE - .1, x1: AROUND.x1, z0: AROUND.z0, z1: AROUND.z1 },
  { x0: AROUND.x0 + WIDE + .1, x1: AROUND.x1 - WIDE - .1, z0: AROUND.z1 - WIDE - .1, z1: AROUND.z1 },
] as const;
/** The street's south end opens on the terrace of the washers' lift (../kite-lift); beside that it stands over the drop, with a rope across it as far as where the gardens' road goes on. `west`: its other side */
export const END = { west: STREET_END[0], x0: STREET_END[lift.open ? 1 : 0], x1: 196.5, z: -98.25 } as const;
/** Where he would be lost he is held on foot, and him alone (src/core/physics.ts, `edge`): he may fall into the nets and leap about in them, but not over their rims; nor
 *  off the street's south end. In the air with the umbrella he goes where he likes.
 *  `out`: which way the drop is, in degrees as a facing. A rope shows each of them (shapes.ts) */
const rim = (x: number, z: number, long: number, y0: number, y1: number, out: number): Solid => { const a = out * Math.PI / 360; return { tone: 'wall', x, y: (y0 + y1) / 2, z, hx: long / 2, hy: (y1 - y0) / 2, hz: .05, rot: { x: 0, y: Math.sin(a), z: 0, w: Math.cos(a) }, edge: 1 }; };
/** the net's round the engine house, so high. Open where the footbridge passes over it */
const upper = (high: number): Solid[] => [
  ...([[AROUND.x0 + .1, ENGINE.z, 270], [AROUND.x1 - .1, ENGINE.z, 90]] as const).map(([x, z, out]) => rim(x, z, AROUND.z1 - AROUND.z0, HIGH - .1, HIGH + high, out)),
  ...([[AROUND.x0, GAP[0]], [GAP[1], AROUND.x1]] as const).map(([a, b]) => rim((a + b) / 2, AROUND.z1 - .1, b - a, HIGH - .1, HIGH + high, 0)),
];
/** its ropes are solid as high as they are drawn: the footbridge's are open into that net (ridge.ts, OPENING), and a dash out there went over it and down. A leap still takes him over */
export const upperRopes = (): Solid[] => upper(1.15).map(({ edge: _, ...q }) => q);
const UNDER = STREET - .85, OVER = STREET + 9;
export const rimsOf = (): Solid[] => [
  rim(161.7, -145.8, 65.2, NET - .1, OVER, 270), /* (over it lies the riggers' store, riggers.ts) */ rim(164.2, -178.3, 5.2, NET - .1, STREET - .3, 180), rim(165.5, -113.3, 7.8, NET - .1, UNDER, 0), rim(169.3, -123.2, 20, NET - .1, UNDER, 90), rim(168.4, -139.9, 2.2, NET - .1, UNDER, 180),
  // the folding stair to the red bridge, from its second flight up: over its railings is the street, and nothing to land on. Open in the south at the top, to the bridge
  rim(STAIR.x - 1.95, -130.25, 8.7, STREET + 3.6, STAIR.top + 10, 270), rim(STAIR.x + 1.95, -130.25, 8.7, STREET + 3.6, STAIR.top + 10, 90), rim(STAIR.x, -134.65, 4, STREET + 3.6, STAIR.top + 10, 180), rim(STAIR.x, -126.05, 4, STREET + 3.6, BRIDGE.top - 2.4, 0),
  // and on both sides of the narrow piece from its top to the bridge
  rim(170.56, -126.45, 1, BRIDGE.top - .1, STAIR.top + 10, 270), rim(172.24, -126.45, 1, BRIDGE.top - .1, STAIR.top + 10, 90),
  rim((END.x0 + END.x1) / 2, END.z, END.x1 - END.x0 + .1, STREET - .3, STREET + 18, 0), rim(END.west, -100.7, 5, STREET - .3, OVER, 270),
  ...upper(13),
];
export const solidsOf = (): Solid[] => [
  ...crossbars.map(({ x0, x1, y0, y1, z0, z1 }) => box(x0, x1, y0, y1, z0, z1)),
  box(CLOCK.x - CLOCK.half, CLOCK.x + CLOCK.half, CLOCK.y, CLOCK.y + CLOCK.high + 1.2, CLOCK.z - CLOCK.half, CLOCK.z + CLOCK.half), ...STACKS.map((c) => box(c.x - c.hx, c.x + c.hx, STACK.y, STACK.y + STACK.high, c.z - c.hz, c.z + c.hz)),
  ...PLANKS.map((p) => box(p.x0, p.x1, p.y - .08, p.y, p.z - .52, p.z + .52)),
  // (a loft that is turned looks to the east: its body lies behind its front)
  ...LOFTS.map((l, i) => { const [x, z] = i % 2 ? [l.x - l.half, l.z] : [l.x, l.z - l.half]; return box(x - l.half, x + l.half, l.y, l.y + l.high + .5, z - l.half, z + l.half); }), /* the cane fence, and the gate in it */ ...(ROUND ? [[-170, GATE.z - GATE.wide / 2], [GATE.z + GATE.wide / 2, -98]] as const : [[-170, -98]] as const).map(([a, b]) => box(204.95, 205.25, 395, 398.6, a, b)), box(SHOPS.x0, SHOPS.x1, STREET - .22, STREET + 3.2, SHOPS.z0, SHOPS.z1),
];

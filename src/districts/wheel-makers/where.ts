// Where everything stands in the wheel makers' street (./rooms.ts draws it). City metres, y up; no pictures here.
/** a hair over the city's own slabs; the floor over the shops and the flat roofs of both houses; the low walk behind the sheds */
export const Y = 400.13, F1 = 405.1, R = 409.5, LOW = 395.97;
export type Six = readonly [x0: number, x1: number, y0: number, y1: number, z0: number, z1: number];
export type Rect = readonly [x0: number, x1: number, z0: number, z1: number];
/** walls are so thick */ export const T = .24;

/** The sail loft and the tea house: two of the city's own low houses, made anew with rooms in them. The outer faces of their walls */
export const LOFT: Rect = [-199.9, -189.4, -117, -105], TEA: Rect = [-202.1, -190.6, -103.1, -94.5];
/** under the first storeys of the terraces: the winding shop and its store, the count house and its strong room. Their inner faces; `CEIL`: the city's floor over them */
export const WIND: Rect = [-219.1, -206.94, -120.2, -107.82], COUNT: Rect = [-219.1, -207.74, -107.58, -95.3], CEIL = 404.5;
/** the walls that part a room off at their back: x, and the doorway from z to z */
export const BACKS = [{ x: -215.4, rect: WIND, door: [-111.4, -109.6] }, { x: -215, rect: COUNT, door: [-104.6, -102.8] }] as const;

/** a doorway or a window in a wall: its middle, how wide, from what height over the wall's foot and how high */
export interface Hole { at: number; wide: number; from: number; high: number; is: 'door' | 'shop' | 'window' }
const door = (at: number, wide: number, high = 2.6): Hole => ({ at, wide, from: 0, high, is: 'door' }), shop = (at: number): Hole => ({ at, wide: 3.4, from: 0, high: 2.6, is: 'shop' }), win = (at: number, wide = 1.7, from = 1.1): Hole => ({ at, wide, from, high: 1.6, is: 'window' });
/** a wall from corner to corner. `out`: where its outer side looks (0 +z, 90 +x, 180 -z, -90 -x) */
export interface Wall { out: 0 | 90 | 180 | -90; /** its outer face: z, or x for 90 and -90 */ face: number; from: number; to: number; y0: number; y1: number; holes: readonly Hole[]; paint: 'loft' | 'tea' | 'shed' | 'inner' }
const house = ([x0, x1, z0, z1]: Rect, paint: 'loft' | 'tea', low: Record<'e' | 'w' | 'n' | 's', readonly Hole[]>, up: Record<'e' | 'w' | 'n' | 's', readonly Hole[]>): Wall[] => ([[Y, F1, low], [F1, R, up]] as const).flatMap(([y0, y1, h]): Wall[] => [
  { out: 90, face: x1, from: z0, to: z1, y0, y1, holes: h.e, paint }, { out: -90, face: x0, from: z0, to: z1, y0, y1, holes: h.w, paint }, { out: 180, face: z0, from: x0 + T, to: x1 - T, y0, y1, holes: h.n, paint }, { out: 0, face: z1, from: x0 + T, to: x1 - T, y0, y1, holes: h.s, paint },
]);
export const WALLS: readonly Wall[] = [
  ...house(LOFT, 'loft', { e: [shop(-114.7), door(-111, 2.4, 3), shop(-107.3)], w: [door(-115, 2)], n: [door(-194.4, 2.6, 3)], s: [win(-193)] }, { e: [win(-115), win(-112.2, 2.4), win(-109, 2.4), win(-106.4, 1.4)], w: [door(-114.3, 1.6), win(-110), win(-107)], n: [win(-197), win(-193, 2.4)], s: [win(-194)] }),
  ...house(TEA, 'tea', { e: [door(-100.6, 1.8), shop(-96.9)], w: [door(-98, 2)], n: [], s: [door(-196.4, 2.6, 3)] }, { e: [win(-101.4), win(-98.6), win(-96)], w: [win(-101), win(-97, 2.4)], n: [win(-194), win(-199)], s: [win(-200), win(-196.4, 2.4), win(-192.8)] }),
  // under the terraces: open to the lane by wide doorways
  { out: 90, face: WIND[1] + T, from: WIND[2] - T, to: WIND[3] + .12, y0: Y, y1: CEIL, holes: [door(-117.6, 2.4, 3), win(-114, 2.4), door(-110.4, 2, 2.8)], paint: 'shed' }, { out: 180, face: WIND[2] - T, from: WIND[0], to: WIND[1], y0: Y, y1: CEIL, holes: [win(-210), win(-213.4)], paint: 'shed' },
  { out: 90, face: COUNT[1] + T, from: COUNT[2] - .12, to: COUNT[3] + T, y0: Y, y1: CEIL, holes: [win(-105.4), door(-101.6, 2.6, 3), win(-97.8)], paint: 'shed' }, { out: 0, face: COUNT[3] + T, from: COUNT[0], to: COUNT[1], y0: Y, y1: CEIL, holes: [], paint: 'shed' },
  { out: -90, face: WIND[0] - T, from: WIND[2] - T, to: COUNT[3] + T, y0: Y, y1: CEIL, holes: [win(-116, 2.4), win(-105), win(-99.4, 2.4)], paint: 'shed' },
  { out: 0, face: WIND[3] + T, from: WIND[0], to: WIND[1], y0: Y, y1: CEIL, holes: [door(-210.6, 2.2, 2.8)], paint: 'inner' },
  ...BACKS.map(({ x, rect, door: [a, b] }): Wall => ({ out: 90, face: x, from: rect[2], to: rect[3], y0: Y, y1: CEIL, holes: [door((a + b) / 2, b - a, 2.5)], paint: 'inner' })),
];
/** a wall's thick box from a to b along it, between two heights */
export const slabOf = ({ out, face }: Pick<Wall, 'out' | 'face'>, a: number, b: number, y0: number, y1: number, near = 0, far = T): Six => { const s = out === 90 || out === 0 ? -1 : 1, p = face + s * near, q = face + s * far, lo = Math.min(p, q), hi = Math.max(p, q); return Math.abs(out) === 90 ? [lo, hi, y0, y1, a, b] : [a, b, y0, y1, lo, hi]; };
/** what is left of it round its holes. `glazed`: a window and a shop are as solid as the wall */
export function pieces(w: Wall, glazed: boolean, near = 0, far = T): Six[] {
  const out: Six[] = [], open = w.holes.filter((h) => !glazed || h.is === 'door').sort((p, q) => p.at - q.at); let a = w.from; const put = (p: number, q: number, y0: number, y1: number): void => { if (q - p > .01 && y1 - y0 > .01) out.push(slabOf(w, p, q, y0, y1, near, far)); };
  for (const h of open) { const p = h.at - h.wide / 2, q = h.at + h.wide / 2; put(a, p, w.y0, w.y1); put(p, q, w.y0, w.y0 + h.from); put(p, q, w.y0 + h.from + h.high, w.y1); a = q; } put(a, w.to, w.y0, w.y1); return out;
}
/** the shops' rooms reach into the house: closed behind them */ export const BEHIND: readonly Six[] = [[-191.1, -189.7, Y, F1 - .35, -116.76, -112.5], [-191.1, -189.7, Y, F1 - .35, -109.5, -105.24], [-192.3, -190.9, Y, F1 - .35, -98.8, -94.74]];

/** Stairs: from the middle of their foot, each step .27 on, along x or z */
export interface Flight { id: string; from: readonly [x: number, z: number]; way: readonly [dx: number, dz: number]; y0: number; y1: number; half: number }
export const ON = .27, stepsOf = (f: Flight): number => Math.ceil((f.y1 - f.y0) / .195), headOf = (f: Flight): readonly [number, number] => [f.from[0] + f.way[0] * ON * stepsOf(f), f.from[1] + f.way[1] * ON * stepsOf(f)];
export const FLIGHTS: readonly Flight[] = [
  { id: 'loft 1', from: [-198.9, -105.9], way: [0, -1], y0: Y, y1: F1, half: .7 }, /* (its middle on a half metre, as the floors are felt: 20 cm beside it no way led up to the roof) */ { id: 'loft 2', from: [-197, -113.3], way: [0, 1], y0: F1, y1: R, half: .7 },
  { id: 'tea 1', from: [-192.6, -102.1], way: [-1, 0], y0: Y, y1: F1, half: .7 }, { id: 'tea 2', from: [-199.9, -100.4], way: [1, 0], y0: F1, y1: R, half: .7 },
];
/** the openings over them: free at the stair's head, a rail on the other sides */
export const HOLES: readonly { y: number; rect: Rect; open: 'n' | 's' | 'w' | 'e' }[] = [
  { y: F1, rect: [-199.64, -198.15, -112.95, -107.9], open: 'n' }, { y: R, rect: [-197.75, -196.25, -112.1, -107.1], open: 's' }, { y: F1, rect: [-199.65, -194.6, -102.84, -101.35], open: 'w' }, { y: R, rect: [-198.7, -193.7, -101.15, -99.65], open: 'e' },
];
/** the way over the lane, from the loft's floor to the terraces */ export const BRIDGE: Rect = [-206.75, -199.7, -115.1, -113.5];
/** On the loft's roof: three drying floors, each one leap higher. (2 m from the parapets, with rods on that side: rooms.ts, RAILS. And no higher: the tower's belly hangs 3.6 m over the roof, and on 2.1 he could not stand up) */ export const DRY = [[-192.6, -113.8, .55], [-192.6, -111.6, 1.1], [-192.6, -109.4, 1.6]].map(([x, z, up]) => ({ x: x!, z: z!, half: 1, top: R + up! }));
/** where one leaps from roof to roof over the alley: the parapets are open there */ export const LEAP = { x: -195.4, half: 1.1 } as const;

/** the yard under the tower: its rail on the north, and the wheel that is being tried there */
export const YARD = { x0: -206.9, x1: -187.2, z: -127.6 } as const, WHEEL = { x: -195.5, y: Y + 3.9, z: -126, r: 3.1 } as const;
/** the street's edge over the lower walk, and the sheds that stand at it: the walls of three of the city's (their roofs one leaps on to) */
export const RIM: readonly (readonly [x: number, z0: number, z1: number])[] = [[-181.3, -131, -124.8], [-181.3, -122.9, -116.3], [-182.9, -111, -109.9], [-184.2, -97.1, -95.3]];
/** the way out to the village's great wheel (../village-wheel): between the shed on its planks and the edge. The square ends where those planks begin: z, and x */
export const GAP = { x: -184.9, z: -95.4 } as const, PLANKS = -190.6;
export const SHEDS = [{ x: -178.69, z0: -116.06, z1: -110.96 }, { x: -179.13, z0: -110.07, z1: -103.37 }, { x: -179.81, z0: -103.09, z1: -97.19 }] as const;
/** the lower walk */ export const WALK: Rect = [-181, -175.9, -123, -95.6];
/** the strip beside the tower on to its door */ export const STRIP = { x: -182.75, z0: -156, z1: -132.6 } as const;

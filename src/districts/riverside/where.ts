// Where everything on the west quay lies, in the city's own metres (measured in city 54ab8281: d.cofq0, d.cofq1 and the river).
//
//   z     along the quay, north is minus           out   from the river's middle to its west bank and on to the houses (m)
//
// From the rock outwards: the houses' shops, an arcade 4 m clear under the homes, 12 m of open ground, the bank, the river, 16 m wide.
import type { Vec } from '../../core/hook';

/** the street and all the valley's floor; the city's river, and its bed */
export const STREET = 64, BED = 60;
/** the river's middle, from the dam to where it falls */
export const RIVER: readonly (readonly [x: number, z: number])[] = [[-46, -206], [-46, -176], [-47, -120], [-50, -80], [-62, -44], [-76, -16], [-80, 6]];
/** m from its middle to the edge of the bank; the ground there falls to the bed within 2 m */
export const BANK = 8;
/** the arcade's paving, from south to north: the middles of the city's own pieces. 5 m wide, its pillars on the river's side */
export const ARCADE: typeof RIVER = [[-73.7, -75.5], [-72.9, -82], [-72.3, -88.5], [-72, -94.9], [-71.6, -105], [-71.4, -113.4], [-71.3, -121.9]];
/** the quay's southern and northern end */
export const SOUTH = -72, NORTH = -126;
/** the way out over the river: the foot of its gate on the far bank, from the water to the first house, and it leads south */
export const OUT = { at: { x: -42.2, y: 64, z: -72 }, facing: 0, wide: 5.7, high: 3.2 } as const;

/** the city's own house on the quay (d.riv69), 17 m high: nobody and nothing of ours belongs in there */
export const HOUSE = { x0: -67.2, x1: -59.4, z0: -121.7, z1: -114.3 } as const;

/** where tea is made and sold: ten metres from either gang, so that nobody follows him to it (zone.ts, `quiet`) */
export const TEA = { z: -94.9, out: 19.2 } as const;
/** the counter of whoever sells what the river leaves (trade.ts) */
export const TRADER = { z: -75.3, out: 18.7 } as const;

/** a point of the river at `z`, and the way to its west bank there */
export function river(z: number): { x: number; z: number; wx: number; wz: number } {
  const i = Math.max(1, Math.min(RIVER.length - 1, RIVER.findIndex((p) => p[1] >= z) < 0 ? RIVER.length - 1 : RIVER.findIndex((p) => p[1] >= z))), way = (k: number): [number, number] => { const a = RIVER[Math.max(0, k - 1)]!, b = RIVER[Math.min(RIVER.length - 1, k)]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  // (mixed at the bends, so that what lies along it turns slowly)
  const [ax, az] = RIVER[i - 1]!, [bx, bz] = RIVER[i]!, t = (z - az) / (bz - az), own = way(i), other = t < 0.5 ? way(Math.max(1, i - 1)) : way(Math.min(RIVER.length - 1, i + 1)), k = Math.abs(t - 0.5), dx = own[0] * (1 - k) + other[0] * k, dz = own[1] * (1 - k) + other[1] * k, l = Math.hypot(dx, dz);
  return { x: ax + (bx - ax) * t, z, wx: -dz / l, wz: dx / l };
}
/** `out` metres west of the river's middle, `y` in the city's height */
export function by(z: number, out: number, y = STREET): Vec { const r = river(z); return { x: r.x + r.wx * out, y, z: r.z + r.wz * out }; }
/** radians by which a thing is turned that looks from the houses over the river */
export const over = (z: number): number => { const r = river(z); return Math.atan2(-r.wx, -r.wz); };
/** the arcade at `z`: `q` metres from its middle towards the shops, minus towards the river */
export function arcade(z: number, q: number): readonly [x: number, z: number] {
  const n = ARCADE.length, i = Math.max(1, Math.min(n - 1, ARCADE.findIndex((p) => p[1] <= z) < 0 ? n - 1 : ARCADE.findIndex((p) => p[1] <= z))), [ax, az] = ARCADE[i - 1]!, [bx, bz] = ARCADE[i]!, t = (z - az) / (bz - az), l = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / l, dz = (bz - az) / l;
  return [ax + (bx - ax) * t + dz * q, z - dx * q];
}
/** m from the arcade's middle: the shops' fronts, and the homes over it, which stand out to the river as far as its pillars */
export const SHOPS = 2.34, HOMES = -1.62;

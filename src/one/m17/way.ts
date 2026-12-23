// Where everything in the gardens lies that mission 17 is played on, in the city's metres: measured on Cloud Gardens' own files, so that it moves with them.
import type { Vec } from '../../core/hook';
import { LEGS } from '../../districts/cloud-gardens/foot';
import { inCity, MIDDLE, POOL } from '../../districts/cloud-gardens/last';
import { BRIDGE, STAIR, TOP, Y } from '../../districts/cloud-gardens/where';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z });
/** a place on the last lawn: x along it to the south, z from the valley to the wall */
export const lawn = (x: number, z: number, up = 0.03): Vec => { const [a, b] = inCity(x, z); return V(a, MIDDLE.y + up, b); };
/** The footbridge by metres from the landing: first leg, second leg, and on over the lawn. And which way it goes there */
export const LONG = LEGS[0]!.long + LEGS[1]!.long;
export function along(s: number): { at: Vec; yaw: number } {
  const [a, b] = LEGS as unknown as readonly [(typeof LEGS)[number], (typeof LEGS)[number]], leg = s < a.long ? a : b, u = (s < a.long ? s : s - a.long) / leg.long, x = leg.from[0] + (leg.to[0] - leg.from[0]) * u, z = leg.from[1] + (leg.to[1] - leg.from[1]) * u;
  return { at: V(x, s > LONG - 1 ? MIDDLE.y + 0.03 : TOP + 0.03, z), yaw: Math.atan2(leg.to[0] - leg.from[0], leg.to[1] - leg.from[1]) };
}
/** the bridge from the ballroom, the table with his hat, Ho, the iron door, the pool */
export const ON = { bridge: V(196, Y + 0.05, BRIDGE.z), table: V(211.4, Y, -122.4), ho: V(232.2, Y + 0.03, -141.6), foot: V(STAIR.x, Y, STAIR.flights[0].z[0]), door: V(228.3, Y + 0.03, -119.5), landing: V(229.8, TOP + 0.03, -120) } as const;
export const WATER = { at: lawn((POOL.x0 + POOL.x1) / 2, (POOL.z0 + POOL.z1) / 2, POOL.y), wide: POOL.x1 - POOL.x0, turn: MIDDLE.turn } as const;

// Coffin Row in the city's own metres: two plank roads on pegs before the bare west cliff, one 8.54 m over the other, and the bay in which one climbs from
// the lower to the upper through three homes. In the bay's own frame x runs along the road to the north, y up from the lower road, z out of the rock over the gorge.
import * as THREE from 'three/webgpu';
import type { Room } from '../../page/rock';
import type { Solid } from '../../core/place';
import type { V3 } from '../../look/parts/shape';
import type { Box } from './climb';
import { HIGH, LOW, onPlate } from './roads';

/** the lower road and the upper one */
export const LOWER = 150, UPPER = 158.54;
/** the bay's zero: where the upper road meets the rock, in the middle between its two beams, at the height of the lower road; and how it is turned (degrees) */
export const BAY: { at: V3; turn: number } = { at: [-89.07, LOWER, -91.74], turn: 88.3 };
const T = BAY.turn * Math.PI / 180, S = Math.sin(T), C = Math.cos(T);
export const TURN = T, QUARTER = { x: 0, y: Math.sin(T / 2), z: 0, w: Math.cos(T / 2) } as const;
/** a place of the bay in the city; a direction; and back */
export const out = (x: number, y: number, z: number): { x: number; y: number; z: number } => ({ x: BAY.at[0] + x * C + z * S, y: BAY.at[1] + y, z: BAY.at[2] - x * S + z * C });
export const way = (x: number, z: number): { x: number; z: number } => ({ x: x * C + z * S, z: -x * S + z * C });
export const into = (p: { x: number; y: number; z: number }): { x: number; y: number; z: number } => { const dx = p.x - BAY.at[0], dz = p.z - BAY.at[2]; return { x: dx * C - dz * S, y: p.y - BAY.at[1], z: dx * S + dz * C }; };
export const solidOf = (b: Box, tone: Solid['tone'] = 'wall'): Solid => ({ ...out((b.x[0] + b.x[1]) / 2, (b.y[0] + b.y[1]) / 2, (b.z[0] + b.z[1]) / 2), hx: (b.x[1] - b.x[0]) / 2, hy: (b.y[1] - b.y[0]) / 2, hz: (b.z[1] - b.z[0]) / 2, tone, rot: { ...QUARTER }, floor: 'wood' });
/** for a thing that moves: from a place in the bay, turned about the upright by `turn` (rad), to the city */
export const INTO_CITY = new THREE.Matrix4().compose(new THREE.Vector3(...BAY.at), new THREE.Quaternion(QUARTER.x, QUARTER.y, QUARTER.z, QUARTER.w), new THREE.Vector3(1, 1, 1));

export type Road = 'low' | 'high';
/** A place on a road: which, at what z of the city, how far from its middle towards the gorge (the homes end at 0.3, the railing stands at 2.24), and how high over the planks */
export function on(road: Road, z: number, away: number, up = 0): { x: number; y: number; z: number } {
  const all = road === 'low' ? LOW : HIGH, p = all.reduce((a, b) => (Math.abs(b[1] - z) < Math.abs(a[1] - z) ? b : a)), [x, y, at] = onPlate(p, z - p[1], away, up); return { x, y, z: at };
}

/** Chow's hall in the rock behind the upper road (hall.ts), as the card needs it: what is cut out of the rock, her desk, the middle of the doorway on the road (a rack stood there) */
export const ROOMS: readonly Room[] = [{ c: [-99.3, UPPER + 3, -103.72], half: [6.8, 3, 6.7], yaw: 0 }, { c: [-109, UPPER + 2, -102.12], half: [3.4, 2, 3.4], yaw: 0 }, { c: [-90.2, UPPER + 1.23, -102.12], half: [2.8, 1.23, 0.74], yaw: 0 }];
export const DESK = { x: -93.7, z: -102.12 } as const, DOOR = { x: -86.97, z: -102.12 } as const;

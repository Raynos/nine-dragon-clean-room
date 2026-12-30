// D15: where the White Wards lie in the city. Everything here is written in metres from the middle of the clinic tower, 331 m up; the axes are the city's.
//
// Its street winds up round the inside of the tower, 24 level bays a turn, each .96 m over the last, five steps between them. A bay is a room of its
// own: it is drawn round the middle of its front's foot, +z out over the walk to the hollow, +x uphill.
//   z 0 its front   z .1 to 4.3 the walk   z 4.35 the rail, then the hollow   z -.3 to -6.4 what lies behind the front, where the city left it empty
import type { Vec } from '../../core/hook';
import type { Mark } from '../../../pages/one/types';
import type { V3 } from '../../look/parts/shape';

export const RAD = Math.PI / 180;
export const AT: Vec = { x: 0, y: 331, z: -140 };
/** The top of the tower keeps the city's apartments and sheets outside. The ward lines it and furnishes the rooms inside. The same box stands in tools/zone/wards.py */
export const TOWER = { min: { x: -32, y: 296, z: -172 }, max: { x: 32, y: 372, z: -108 },
  exterior: { surface: 80, span: 7.92, depth: 2.8, lineRadius: 30 },
} as const;
export const STEP = 23 / 24;
/** m from the middle: the slab's inner edge, the fronts, the wall round it all */
export const RING = { edge: 16.4, front: 20.9, wall: 27.2 } as const;
/** half a front */ export const HALF = RING.front * Math.tan(7.5 * RAD);
/** the floor of a bay: 0 to 13 is the first street, -1 the head of the bridge from the east. 24 less is the same bay a turn below */
export const floorOf = (bay: number): number => 0.04 + STEP * (bay + 1);
export const turnOf = (bay: number): number => 270 - (bay * 15 + 7.5);
/** a point of a bay, metres from the tower's middle */
export function on(bay: number, x: number, y: number, z: number): V3 {
  const a = (bay * 15 + 7.5) * RAD, r = RING.front - z; return [Math.cos(a) * r - Math.sin(a) * x, floorOf(bay) + y, Math.sin(a) * r + Math.cos(a) * x];
}
export const toCity = ([x, y, z]: V3): Vec => ({ x: AT.x + x, y: AT.y + y, z: AT.z + z });
/** `turn`: 0 looks out over the hollow, 180 at the front, 90 uphill, -90 down */
export const mark = (bay: number, x: number, z: number, turn: number, y = 0.05): Mark => ({ at: toCity(on(bay, x, y, z)), facing: (turnOf(bay) + turn) * RAD });
/** how far aside the walls between two bays stand, `z` metres before the front (so below 0 inside) */
export const aside = (z: number): number => (RING.front - z) * Math.tan(7.5 * RAD) - 0.68;
/** where the street's level floor ends at the front and the steps begin: doors stand left of it */
export const LEVEL = 0.35;

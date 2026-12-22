// A made-up street to try the kit on: a level stretch, a slope of 1 in 10, a corner, a stair of ten steps, a covered end. No real place.
import { onWay, type Front, type FrontDoor, type StreetPlan, type WayPoint } from './plan';

const WAY: readonly WayPoint[] = [
  { at: [0, 0, 6], free: 5 }, { at: [0, 0, -26], free: 7 }, { at: [0, 3, -56], free: 4.5 }, { at: [0, 3, -64], free: 4.5 },
  { at: [22, 3, -64], free: 4, steps: 10 }, { at: [25.2, 4.7, -64], free: 4, over: 9 }, { at: [50, 4.7, -64], free: 6 },
];
/** a front along the way from one point to another, `off` metres from its middle line */
const front = (id: string, left: readonly [number, number], right: readonly [number, number], high: number, doors: readonly (readonly [at: number, open: boolean, wide?: number])[] = [], ground?: Front['ground']): Front => {
  const y = (p: readonly [number, number]): number => onWay(WAY, ...p).y, foot = [y(left), y(right)] as const, long = Math.hypot(right[0] - left[0], right[1] - left[1]);
  return { id, left, right, foot, top: Math.max(...foot) + high, deep: 9, ground, doors: doors.map(([at, open, wide = 1.2], i): FrontDoor => ({ id: `${id} door ${i + 1}`, at, y: foot[0] + (foot[1] - foot[0]) * at / long + .05, wide, high: 2.5, open, to: open ? `room ${id} ${i + 1}` : undefined })) };
};
export const TRIAL: StreetPlan = {
  id: 'trial', seed: 41, way: WAY,
  fronts: [
    front('west 1', [-4.4, 8], [-4.4, -14], 22, [[6, true], [15.5, false]]), front('west 2', [-4.7, -14], [-4.7, -28], 38, [[8, true, 2.4]]), front('west 3', [-4.2, -28], [-3.6, -58], 13, [[12, true]]), front('west 4', [-3.4, -58], [-3.4, -67.6], 26, [[4, false]], 'homes'),
    front('north 1', [-3.4, -67.4], [21, -67.4], 19, [[9, true], [17, false]]), front('north 2', [21, -67.4], [26, -67.4], 24, [], 'blank'), front('north 3', [26, -68], [50, -68], 9, [[8, true, 2.4]]),
    front('east 1', [4.6, -14], [4.6, 8], 30, [[10, true]]), front('east 2', [4.8, -29], [4.8, -14], 12, [[4, false]]), front('east 3', [3.5, -60.6], [4.2, -29], 34, [[9, true], [22, false]]),
    front('south 1', [21, -60.6], [3.5, -60.6], 16, [[7, true]]), front('south 2', [26, -60.6], [21, -60.6], 21, [], 'blank'), front('south 3', [50, -60], [26, -60], 9, [[14, false]]),
  ],
  bridges: [{ id: 'bridge 1', from: [-5, 9, -20], to: [5, 9.4, -20], wide: 2.2 }, { id: 'bridge 2', from: [-5, 15, -48], to: [5, 15, -46], wide: 2.6, roof: true }],
};
/** eyes for its pictures: along the level part, up the slope, round the corner */
export const TRIAL_SPOTS = { kit: { eye: [.6, 1.7, 4], yaw: 3, pitch: 9, fov: 62 }, 'kit-slope': { eye: [-.5, 1.7, -27], yaw: -2, pitch: 10, fov: 62 }, 'kit-corner': { eye: [-.8, 4.7, -61], yaw: -82, pitch: 6, fov: 66 } } as const;

/** A made-up path along a cliff: rock on the left, a rail and the drop on the right, a flight of steps, one house at its end */
export const EDGES: StreetPlan = {
  id: 'edges', seed: 17, way: [{ at: [0, 0, 0], free: 3 }, { at: [0, 0, -32], free: 3, steps: 14 }, { at: [0, 2.4, -38], free: 3 }, { at: [0, 2.4, -52], free: 3 }],
  fronts: [
    { id: 'rock 1', kind: 'rock', left: [-2.7, 0], right: [-2.7, -32], foot: [0, 0], top: 14, deep: 6, doors: [] }, { id: 'rock 2', kind: 'rock', left: [-2.5, -32], right: [-2.5, -38], foot: [0, 2.4], top: 11, deep: 6, doors: [] },
    front('house', [-2.6, -38], [-2.6, -52], 12, [[5, true], [11, false]]),
    { id: 'rail 1', kind: 'rail', left: [3.1, -32], right: [3.1, 0], foot: [0, 0], top: 0, deep: 0, doors: [] }, { id: 'rail 2', kind: 'rail', left: [2, -38], right: [2, -32], foot: [2.4, 0], top: 2.4, deep: 0, doors: [] }, { id: 'rail 3', kind: 'rail', left: [3.1, -52], right: [3.1, -38], foot: [2.4, 2.4], top: 2.4, deep: 0, doors: [] },
  ],
};

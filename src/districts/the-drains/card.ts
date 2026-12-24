// D12, Black Streets: the Drains under them, the first dungeon, for level 12 (src/dungeons/drains). Down through the open hatch in the last bay, and nothing is loaded on the way. What is true only
// here: whoever holds the wheel holds the water, and everybody else has to read the red lamps.
import { BACK, CISTERN, DEEP, FLOW, HALL, HEAD, HIGH, TOP, WALL, Z } from '../../dungeons/drains/where';
import { SPOTS } from '../../dungeons/drains/look';
import type { Card } from '../../zone/city/district';
import { city } from '../black-streets/where';
import { BAY, DRAINS, HOLE, round, there } from './where';

const v = (x: number, y: number, z: number) => ({ x, y, z }), low = DEEP - 1.2, all = (x0: number, x1: number, z0: number, z1: number, high: number) => round({ min: v(x0, low, z0), max: v(x1, high, z1) });
const [sx, sy, sz] = city(BAY, 3.99, -1.57), hole = DRAINS.to(0, 0, (Z.back + HEAD) / 2);
export const card: Card = {
  id: 'the-drains', partOf: 'black-streets', number: 12, name: 'Black Streets', open: true,
  box: all(-WALL - 1, HALL.x1 + 1, Z.back - 2.5, CISTERN.z1 + 1, 7.2),
  walk: [all(-WALL - 1, WALL + 5, Z.back - 1, Z.end + 1, HIGH + 1), all(-1.4, 1.4, HEAD - 1.5, Z.back + 1, TOP + 2.6), all(CISTERN.x0 - 1, CISTERN.x1 + 5, Z.end, CISTERN.z1 + 1, 7.2), all(FLOW.x0 - 2.4, FLOW.x1 + 2.4, HALL.z1, FLOW.z1 + 1, 4.6), all(HALL.x0 - 1, HALL.x1 + 1, HALL.z0 - 1, HALL.z1 + 2, 7.2), all(BACK.x0 - 3, HALL.x0, -3.2, 16, 3.6)],
  // the slab over the stair's head (the floor round the hole is laid anew: shapes.ts), and a wall of the storey under it, where nobody comes
  gone: [{ min: v(sx - 3.6, sy - 0.65, sz - 3.3), max: v(sx + 3.6, sy + 0.05, sz + 3.3) }, { min: v(-57, 12.6, 146.8), max: v(-54, 16.6, 151.8) }],
  // the skin of the rock, where the stair goes through it
  rooms: [{ c: [hole.x, DRAINS.at.y + 4, hole.z], half: [1.3, 5.2, (Z.back - HEAD) / 2 + 3], yaw: DRAINS.out * 180 / Math.PI, hole: true }],
  // the hatch stands open: up in the street no gate between the two
  joins: [{ at: (([x, y, z]) => ({ x, y, z }))(city(BAY, HOLE.x, HOLE.z1 + 0.4)), to: 'black-streets' }],
  spots: { rise: there(SPOTS.start), start: there(SPOTS.start), sluice: there(SPOTS.sluice), cistern: there(SPOTS.cistern), flow: there(SPOTS.flow), hall: there(SPOTS.hall) }, stops: {},
};

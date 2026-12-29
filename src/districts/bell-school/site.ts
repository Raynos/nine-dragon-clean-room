// A chord inside the high street of The Well. The stair climbs to class
// and the plank comes back below it, two real openings in the ring's rail.
import type { Vec } from '../../core/hook';
import type { V3 } from '../../look/parts/shape';
import { sitesFor, STOREY, type Gallery } from '../../zone/rooms/street/gallery';
import { place } from '../../zone/rooms/street/plan';
import { workAt } from '../../zone/rooms/street/work';
import { AT, RAD, RING } from '../the-well/where';

export const area = 'bell-school', owner = 'the-well', floor = AT.y + .04;
const heading = 112.5, depth = 5.4, inset = 23, span = 360 / 128, rail = RING.edge + .1;
// Each opening replaces exactly two segments. The opposite ends of its
// rail are at different distances from the straight front of the school.
export const gates = [101.25, 129.375].map((angle, i) => {
  const ends = [-1, 1].map(k => {
    const a = (angle - heading + k * span) * RAD;
    return { x: rail * Math.sin(a), z: rail * Math.cos(a) - inset };
  });
  const centre = (ends[0]!.x + ends[1]!.x) / 2, width = ends[1]!.x - ends[0]!.x;
  return { angle, half: span, level: 1 - i, centre, width, ends };
});
export const plan: Gallery = {
  area, owner, wing: 'desk', at: place([AT.x, floor, AT.z], heading, [0, 0, inset]), turn: heading,
  length: 18.2, depth, walk: 2.7, rows: ['rrrrr', 'rrrrr'],
  ports: gates.map(({ level, centre, width }) => ({ side: 'front', centre, level, width })),
};
export const rooms = sitesFor(plan);
export const work = rooms.map(workAt);
const xyz = ([x, y, z]: V3): Vec => ({ x, y, z });
export const local = (x: number, y: number, z: number): Vec => xyz(place(plan.at, plan.turn, [x, y, z]));
const road = (i: number): Vec => xyz(place([AT.x, floor + .02, AT.z], gates[i]!.angle, [0, 0, rail + 1.16]));
export const window = { id: rooms[6]!.id, x: 1.438, half: .233, low: 1.04, high: 2.03 };
const sillX = -plan.length / 5 + window.x;
export const bell = {
  sill: local(sillX, STOREY + window.low, .105),
  stand: local(sillX, STOREY + .05, 1.03),
  room: work[6]!.at,
  air: work[6]!.back!,
  stair: road(0), planks: road(1),
  turn: heading, facing: work[6]!.facing,
};

import type { Card } from '../../zone/city/district';
import { endOf } from '../../zone/rooms/street/gallery';
import { area, owner, floor, plan, bell, gates, local } from './site';

// Trace both lips of the angled ring, so the hero on the crooked bridge
// and the people in the queue to the west stay in The Well.
const lip = endOf(plan);
const corners = [
  [-lip, -plan.depth - plan.walk], [-lip, plan.walk],
  ...gates.flatMap(({ ends: [a, b] }) => [[a!.x, plan.walk], [a!.x, a!.z], [b!.x, b!.z], [b!.x, plan.walk]]),
  [lip, plan.walk], [lip, -plan.depth - plan.walk],
].map(([side, out]) => { const { x, z } = local(side!, 0, out!); return [x, z] as const; });
const x = corners.map(p => p[0]), z = corners.map(p => p[1]);
const box = { min: { x: Math.min(...x) - 1.5, y: floor - 1.7, z: Math.min(...z) - 1.5 },
  max: { x: Math.max(...x) + 1.5, y: floor + 8.4, z: Math.max(...z) + 1.5 } };
const { facing, room, air, stair, planks, stand } = bell;
export const card: Card = {
  id: area, partOf: owner, name: 'The Well', number: 7, open: true, stops: {},
  box, floor: corners, walk: [box],
  joins: [stair, planks].map(at => ({ at, to: owner })),
  spots: { bell: { at: stand, facing }, desk: { at: room, facing }, board: { at: air, facing: facing - Math.PI },
    stair: { at: stair, facing }, planks: { at: planks, facing } },
};

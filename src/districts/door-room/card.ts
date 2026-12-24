// D21, The New Tower: the passage of its east gate, with Mak's round room in it. (The ten lines are in ../new-tower/card.ts, and the room itself in ../new-tower/mak.ts.) What is true only here:
//   twelve doors, and whoever shuts the right ones chooses where the fight is
//   next to    Station Road's bridge and the letter walk, by the east gate, which one mission folds back
import type { Card } from '../../zone/city/district';
import { ROOM, SPOTS } from '../new-tower/mak';
import { Y } from '../new-tower/plan';

const { x, z, r } = ROOM, out = { at: { x: x + r + .95, y: Y + .05, z }, facing: -Math.PI / 2 };
export const card: Card = {
  open: true, id: 'door-room', partOf: 'new-tower', number: 21, name: 'The New Tower', stops: {},
  box: { min: { x: x - r - .4, y: Y - 2, z: z - 6.6 }, max: { x: 165.9, y: Y + 6, z: z + 6.6 } }, walk: [{ min: { x: x - r - .4, y: Y - 1, z: z - 6.4 }, max: { x: 165.9, y: Y + 4.4, z: z + 6.4 } }],
  ways: [], joins: [{ at: { x: 165, y: Y, z: 138.4 }, to: 'station-road-bridge' }, { at: { x: 165, y: Y, z: 135.6 }, to: 'letter-walk' }],
  // (he looks east, where one comes in from the bridge)
  spots: { mak: { at: SPOTS.mak!.at, facing: Math.PI / 2 }, 'mak-in': out, rise: out },
};

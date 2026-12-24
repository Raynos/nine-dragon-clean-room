// D11, The Foundry: the casting floor, where the iron runs.
//
//   Shape      a hall without walls: fifteen iron pillars of the city's, sand under them.
//   Moving     two furnaces are tapped in turn, and the iron creeps through the sand: here into eighteen pigs, there into a wheel as wide as a cart. It is white, then red, then black.
//   Light      that iron, two furnace mouths and four pits with crucibles. No lantern.
//   Landmark   the wheel that hangs from the beam, and the two furnaces.
//   Runs it    a crew that lets nobody near the sand without paying.
import type { Mark } from '../../../pages/one/types';
import type { Card } from '../../zone/city/district';
import { DOOR, SAND, Y } from './where';

/** shut until it was walked by keys from end to end */ export const STANDS = false;
const spot = (x: number, z: number, facing: number): Mark => ({ at: { x, y: Y + .05, z }, facing: facing * Math.PI / 180 }), [x0, x1, z0, z1] = SAND;
export const card: Card = {
  ...(STANDS ? { open: true } : {}), id: 'casting-floor', partOf: 'foundry', number: 11, name: 'The Foundry', /* (no stop of its own; the canteen is 80 m away) */ stops: {},
  box: { min: { x: x0, y: Y - 2, z: z0 }, max: { x: x1, y: Y + 15, z: DOOR.z } }, walk: [{ min: { x: x0, y: Y - 1, z: z0 }, max: { x: x1, y: Y + 9, z: z1 } }],
  ways: [{ at: { x: DOOR.x, y: Y, z: DOOR.z }, facing: 0, wide: DOOR.wide, high: 3.4, to: 'slag-road' }],
  spots: { /** where he gets up after he was beaten */ rise: spot(-122.2, 70.4, 180), view: spot(-126.8, 66.9, -160), 'find 1': spot(-135.1, 60.9, 90), 'find 2': spot(-111, 51.4, -40), 'find 3': spot(-130.9, 50.2, 40) },
};
// (on the topmost moulding box)
card.spots['find 1']!.at.y += 2.8;

// D4, Red Door: the painters' yard, on the gorge's floor 128 m under the theatre. (The ten lines of the district are in ../red-door.)
// What is true only here: whatever the theatre has played comes down here on ropes, and is painted over for the next piece. So there is always a sea on one wall, and tomorrow it is a palace.
import type { Mark } from '../../../pages/one/types';
import type { Card } from '../../zone/city/district';
import { STANDS, Y } from './where';

const spot = (x: number, z: number, facing: number): Mark => ({ at: { x, y: Y + .05, z }, facing: facing * Math.PI / 180 });
export const card: Card = {
  ...(STANDS ? { open: true as const } : {}), id: 'painters-yard', partOf: 'red-door', number: 4, name: 'Red Door', stops: {},
  box: { min: { x: 75.4, y: Y - 1.5, z: -.8 }, max: { x: 113.9, y: 74.9, z: 37.9 } },
  // (its eastern end is the stair's: ../stair-below-red-door)
  floor: [[82.8, -.6], [100, -.6], [100, 11], [103.4, 15], [113.6, 28.2], [113.6, 37.6], [77.8, 37.6], [77.8, 25.8], [75.5, 25.8], [75.5, 10.6], [82.8, 10.6]],
  // (no gate: in the east one comes from the foot of the stair)
  joins: [{ at: { x: 113.5, y: Y, z: 33 }, to: 'stair-below-red-door' }],
  spots: { /** where he gets up after he was beaten */ rise: spot(88.4, 24.6, -60), stage: spot(86.6, 17.2, -86), north: spot(87, 2, 0), south: spot(84.4, 35.6, 180), east: spot(107.6, 29.4, -120), 'find 1': spot(98.1, 27, 180) },
};

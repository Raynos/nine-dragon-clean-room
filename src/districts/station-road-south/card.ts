// D24, Station Road, its way in from the south: a terrace street between two drops, with the evening over the sea. (The card of the district, its ten
// lines, is in ../station-road. A folder of its own, so that a phone holds only the part he is in.)
import type { Mark } from '../../../pages/one/types';
import type { Card } from '../../zone/city/district';

const Y = 250.12, spot = (x: number, z: number, facing: number): Mark => ({ at: { x, y: Y + 0.05, z }, facing });
export const card: Card = {
  open: true, id: 'station-road-south', partOf: 'station-road', number: 24, name: 'Station Road',
  box: { min: { x: 191, y: 248, z: 58 }, max: { x: 230, y: 262, z: 126 } }, walk: [{ min: { x: 190, y: 246, z: 58 }, max: { x: 230, y: 262, z: 124 } }],
  // the city's plain paving, and what is painted on the two houses as high as they are dressed
  covers: [{ min: { x: 190, y: 249.1, z: 55.5 }, max: { x: 220, y: 250.15, z: 129 } }, { min: { x: 203, y: 249.9, z: 61 }, max: { x: 225, y: 259.6, z: 83 } }, { min: { x: 210, y: 249.9, z: 90.5 }, max: { x: 233, y: 259.6, z: 115 } }],
  // two rows of small rooms that the city has in the houses: hidden, and yet he ran into their walls where they reach out of the dressed fronts
  gone: [{ min: { x: 213, y: 250, z: 96 }, max: { x: 223, y: 254.4, z: 112 } }, { min: { x: 205.5, y: 250, z: 68 }, max: { x: 215, y: 254.4, z: 80.5 } }],
  // the two towers' ground storeys are open behind the shops: one walks through under them to the terrace
  raised: [{ at: { x: 221.8, y: Y + 1, z: 102.6 }, to: Y + 3 }, { at: { x: 214.3, y: Y + 1, z: 72.3 }, to: Y + 3 }],
  ways: [{ at: { x: 198.1, y: Y, z: 57 }, facing: 0.29 - Math.PI, wide: 13.8, high: 4, over: 4, to: 'station-road' }, { at: { x: 213.3, y: Y, z: 124.3 }, facing: 0.2, wide: 9, high: 4, over: 4, to: 'station-road-bridge' }],
  spots: { /** where he gets up after he was beaten */ rise: spot(205, 90, 2.9), view: spot(202, 88, -1.3) },
};

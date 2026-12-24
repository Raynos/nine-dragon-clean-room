// D13, First Station: its round hall under the main tower, 60 m across and 48 m high, once the booking hall. (The ten lines of the district are in ../first-station. A folder of its own, so that a
// phone holds only the part he is in.) What is true only here: whoever stands in its middle and looks up sees the sky, a hundred metres over him, through the hole in the roof.
import type { Mark } from '../../../pages/one/types';
import type { Card } from '../../zone/city/district';
import { CARVED, GONE, OPENING, PASSAGE, RAD, ROOM, ROOMS, Y, along, at } from './where';

/** a place in the hall by its angle, and which way he looks there: 0 from the middle out to the wall, 180 to the middle */
const spot = (deg: number, r: number, turn: number, up = 0): Mark => ({ at: at(deg, r, up + .05), facing: (deg + turn) * RAD }), [px, pz] = along(PASSAGE.foot - 3);
export const card: Card = {
  // (until its passage is walked: then this line goes, and the opening in ../first-station/hall.ts comes)
  waits: true, id: 'round-hall', partOf: 'first-station', number: 13, name: 'First Station', stops: { stop: 'The round hall' },
  box: { min: { x: -43.4, y: 3.2, z: -45 }, max: { x: 33.4, y: 57.9, z: 35.4 } },
  joins: [{ at: { x: (OPENING.x0 + OPENING.x1) / 2, y: PASSAGE.top, z: OPENING.z1 + .3 }, to: 'first-station' }],
  rooms: ROOMS, gone: GONE, carved: [CARVED],
  spots: {
    /** where he gets up after he was beaten */ rise: { at: { x: px, y: Y + .05, z: pz }, facing: (PASSAGE.deg + 180) * RAD }, stop: spot(-146.2, 23.6, 180), room: { at: { x: (ROOM.x0 + ROOM.x1) / 2, y: PASSAGE.top + .05, z: -41 }, facing: 45 * RAD },
    noodles: spot(-90, 18.6, 180), 'noodles-keeper': spot(-90, 15.7, 0), trader: spot(112.5, 18.6, 180), 'trader-keeper': spot(112.5, 15.7, 0), board: spot(-121, 25.8, 0), middle: spot(33.75, 5.4, 180), camp: spot(56.25, 24.4, 180),
    'find 1': spot(135, 4.6, 180), 'find 2': spot(56.25, 28.6, 180), 'find 3': { at: { x: ROOM.x0 + .7, y: PASSAGE.top + .05, z: ROOM.z1 - .7 }, facing: -45 * RAD },
  },
};

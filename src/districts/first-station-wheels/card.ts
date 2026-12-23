// D13, the First Station: the wheels' hall behind its wooden wall, where the river turns the light. (The ten lines of the district are in ../first-station.)
// Its doors are the one thing in the station that waits: they open in mission 12 (../first-station/doors.ts), and stay open.
import type { Mark } from '../../../pages/one/types';
import type { Card } from '../../zone/city/district';
import { DOORS } from '../first-station/where';
import { city, faces, WALK } from './where';

const spot = (x: number, z: number, yaw: number): Mark => ({ at: city({ x, y: 0.05, z }), facing: faces(yaw) }), Y = 7.2;
export const card: Card = {
  id: 'first-station-wheels', partOf: 'first-station', number: 13, name: 'First Station', open: true, stops: {},
  box: { min: { x: -85.5, y: 3, z: -96.2 }, max: { x: -31.6, y: 42.3, z: -59.5 } },
  // (the walkway with the grating over the wheels, and the end of the drains outside the back door)
  walk: [{ min: { x: -84, y: 4.6, z: -92 }, max: { x: -33, y: 41, z: -58.6 } }, { min: { x: -65.4, y: Y - 0.4, z: -96.2 }, max: { x: -62.7, y: Y + 2.6, z: -90 } }],
  ways: [{ at: { x: DOORS.x, y: Y, z: -58.95 }, facing: 0, wide: 3.5, high: 3.4, to: 'first-station', until: 'm12' }],
  // the city's plain piers: ours stand in their places, in stone
  covers: [{ min: { x: -83.4, y: -4, z: -90.5 }, max: { x: -31.6, y: 48, z: -59.6 } }], unpainted: [{ min: { x: -83.4, y: 3, z: -90.5 }, max: { x: -31.6, y: 48, z: -59.6 } }],
  // the first of the city's three wheels, which stood along the hall and through our three, and its bare walkway
  gone: [{ min: { x: -58.2, y: 3.5, z: -102 }, max: { x: -47.8, y: 36, z: -69.4 } }, { min: { x: -52, y: 3.9, z: -96 }, max: { x: -48.6, y: 7.4, z: -62.75 } }],
  spots: { start: spot(0, WALK.far + 3, 0), knock: spot(0, WALK.near + 4, Math.PI) },
};

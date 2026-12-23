// D24, Station Road, its way on to the north: under the great arch, past the goods yard to the open stair up to Tower Road. Not open yet: that is done
// together with Tower Road's end up there. (The card of the district, its ten lines, is in ../station-road.)
import type { Mark } from '../../../pages/one/types';
import type { Card } from '../../zone/city/district';
import stair from './covers.json';
import { ROAD } from '../stair-to-red-door/where';
import { EAVES, GATE, Y } from './plan';

const spot = (x: number, z: number, facing: number, up = .15): Mark => ({ at: { x, y: Y + up, z }, facing });
export const card: Card = {
  id: 'station-road-north', partOf: 'station-road', number: 24, name: 'Station Road',
  box: { min: { x: 100, y: 248, z: -117 }, max: { x: 146, y: 332, z: -48 } }, walk: [{ min: { x: 100, y: 246, z: -117.5 }, max: { x: 146, y: 264, z: -47 } }, { min: { x: 106, y: 260, z: -117.5 }, max: { x: 127, y: 329, z: -97 } }, { min: { x: 106, y: 328.5, z: -114 }, max: { x: 121.2, y: 336, z: -98 } }],
  // the city's plain paving, what is painted on the houses as high as they are dressed, and the stair with its homes, which are drawn here
  covers: [{ min: { x: 99, y: 249.1, z: -118 }, max: { x: 147, y: 250.15, z: -44 } }, { min: { x: 109, y: 249.9, z: -101.6 }, max: { x: 147.5, y: EAVES + .1, z: -73 } }, ...stair],
  /* (none; tools/walk.mjs opens the card by this) */ open: true, stops: {}, ways: [{ at: { x: 141.33, y: Y, z: -48.17 }, facing: Math.PI - 2.35, wide: 8.4, high: 4, over: 4, to: 'station-road' }, { at: { x: GATE.x, y: Y, z: GATE.z }, facing: GATE.facing, wide: GATE.wide, high: 4, over: 4, to: 'hum-stair' },
    // (the gap in the railing, down to Red Door)
    { at: { x: ROAD.x, y: Y, z: ROAD.z }, facing: ROAD.facing, wide: ROAD.wide, high: 3, over: 4, to: 'stair-to-red-door' },
    // (at the head of the stair the terrace of Tower Road begins)
    { at: { x: 120.5, y: 330, z: -104.5 }, facing: Math.PI / 2, wide: 2.6, high: 2.7, over: 3, to: 'four-towers' }],
  spots: { /** where he gets up after he was beaten */ rise: spot(122, -75.4, -2.4), view: spot(115, -65.8, -2.6), foot: spot(112, -103, 1.7) },
};

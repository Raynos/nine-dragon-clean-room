// D16, the Hanging Village: the gold street, on the ledge under the wooden houses, between the tall restaurants and the shops on the lip, and the public stair that leads up to it from the north road.
// (The ten lines of the district are in ../hanging-village.) Down in the gorge ../gorge-stairs begins; through the alley at its southern end one comes into the village's back yards.
import type { Mark } from '../../../pages/one/types';
import type { Card } from '../../zone/city/district';
import stair from './covers.json';
import { ALLEY, HEAD, LOW, middle, NORTH, ROAD, SOUTH, Y, YARDS } from './where';

const spot = (x: number, z: number, degrees: number, y: number = Y): Mark => ({ at: { x, y: y + .05, z }, facing: degrees * Math.PI / 180 });
export const card: Card = {
  id: 'gold-street', partOf: 'hanging-village', number: 16, name: 'Hanging Village',
  box: { min: { x: ALLEY.x0, y: LOW - 1, z: -194.5 }, max: { x: -105, y: HEAD + 9, z: SOUTH } },
  walk: [
    { min: { x: -134.4, y: LOW - 1, z: -192 }, max: { x: -105.4, y: LOW + 8, z: -177.4 } }, { min: { x: -134.4, y: LOW - 1, z: -192 }, max: { x: -121, y: HEAD + 5, z: -177.6 } },
    { min: { x: -148, y: HEAD - 1, z: -191.4 }, max: { x: -121, y: HEAD + 6, z: -184.4 } }, { min: { x: -155.2, y: HEAD - 1, z: NORTH }, max: { x: -146.2, y: HEAD + 8, z: SOUTH } }, { min: { x: ALLEY.x0, y: HEAD - 1, z: -119.6 }, max: { x: -153.4, y: HEAD + 5, z: -117.2 } },
  ],
  // the stair with its homes, which are drawn here
  covers: stair,
  // plain counters, slats and cloths at the foot of the walls, where stalls and shops stand now
  gone: [{ min: { x: -148.6, y: Y - .06, z: -193.9 }, max: { x: -143.4, y: HEAD + 4.6, z: -109 } }, { min: { x: -156.4, y: Y - .06, z: -192 }, max: { x: -151.4, y: HEAD + 4.6, z: -109 } }],
  /* the city's awnings over the stair at x -135, one on every storey, 1.8 m above its lower steps: he stopped under each of them and got no further down */ unpainted: [{ min: { x: -137.7, y: 266.3, z: -173 }, max: { x: -134, y: 323, z: -172.8 } }],
  ways: [{ at: { x: ROAD.x, y: ROAD.y, z: ROAD.z }, facing: ROAD.facing, wide: ROAD.wide, high: 3.2, over: 4, to: 'north-road' }, { at: { x: YARDS.x, y: YARDS.y, z: YARDS.z }, facing: YARDS.facing, wide: YARDS.wide, high: 2.6, over: 3, to: 'cliff-stair' }],
  open: true, stops: { stop: 'Gold Street' },
  spots: {
    stop: spot(-149.2, -183.4, 0), /** where he gets up after he was beaten */ rise: spot(-149.6, -179, 0), camp: spot(middle(-134), -134, 180), view: spot(-122, -183, 90, HEAD), foot: spot(-123.8, -186.6, 0, LOW), 'stair head': spot(-124, -186, -90, HEAD), alley: spot(-153.4, -118.4, -90),
    'find 1': spot(-123, -190.6, 90, LOW + 9 * 6.25), 'find 2': spot(-162.6, -118.1, 90),
  },
};

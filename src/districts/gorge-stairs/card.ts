// D8, Coffin Row: the public stair up the gorge's west wall, from the coffin makers' street to the north road: a terrace, iron steps round a family's bay window, then seven storeys with homes
// at every landing. (The ten lines of the district are in ../coffin-row.) What stands over the road is ../gold-street.
import type { Mark } from '../../../pages/one/types';
import type { Card } from '../../zone/city/district';
import stair from './covers.json';
import { BELOW, LANDS, LOW, ROAD, TOP } from './where';

const spot = (x: number, y: number, z: number, degrees: number): Mark => ({ at: { x, y: y + .05, z }, facing: degrees * Math.PI / 180 });
export const card: Card = {
  id: 'gorge-stairs', partOf: 'coffin-row', number: 8, name: 'Coffin Row',
  box: { min: { x: -97, y: LOW - 2, z: -194.5 }, max: { x: -77, y: TOP + 6, z: -176 } },
  walk: [{ min: { x: -95.8, y: LOW - 1, z: -193.4 }, max: { x: -77.6, y: TOP + 5, z: -176 } }],
  // the stair with its homes, which are drawn here
  covers: stair,
  // the parapet of the landing at 209 towards the gorge, where the iron steps come up
  gone: [{ min: { x: -82, y: LANDS - .05, z: -193 }, max: { x: -81.5, y: LANDS + 1.2, z: -185.68 } }],
  ways: [{ at: { x: BELOW.x, y: BELOW.y, z: BELOW.z }, facing: 0, wide: BELOW.wide, high: 3, over: 4, to: 'coffin-wall' }, { at: { x: ROAD.x, y: ROAD.y, z: ROAD.z }, facing: ROAD.facing, wide: ROAD.wide, high: 3.2, over: 4, to: 'north-road' }],
  spots: { /** where he gets up after he was beaten */ rise: spot(-80.4, LOW, -177.4, 180), foot: spot(-80.2, LOW, -178.6, 180), view: spot(-79, 215, -186.4, 90), head: spot(-81, TOP, -183, -90), 'find 1': spot(-79.1, 232.5, -192, 90) },
  open: true, stops: {},
};

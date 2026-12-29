// D24, Station Road, its south end: the corner before the road tunnel, and the bridge to the New Tower's east gate, with a view over the sea into the evening.
// (The card of the district, its ten lines, is in ../station-road.)
import type { Mark } from '../../../pages/one/types';
import type { Card } from '../../zone/city/district';
import { DECK, Y } from './plan';

const spot = (x: number, y: number, z: number, facing: number): Mark => ({ at: { x, y: y + 0.05, z }, facing });
export const card: Card = {
  open: true, id: 'station-road-bridge', partOf: 'station-road', number: 24, name: 'Station Road',
  box: { min: { x: 166, y: 247, z: 126 }, max: { x: 230, y: 262, z: 142 } }, walk: [{ min: { x: 166, y: 246, z: 130 }, max: { x: 212, y: 262, z: 142 } }, { min: { x: 209, y: 246, z: 124 }, max: { x: 230, y: 262, z: 139 } }],
  // the city's plain paving, on the bridge and in the street
  covers: [{ min: { x: 165.8, y: 249, z: 125 }, max: { x: 212.5, y: 250.06, z: 143 } }, { min: { x: 208, y: 249.1, z: 124 }, max: { x: 222, y: 250.15, z: 145 } }],
  // The turn onto the southern grating. Its exit puts him back on
  // the bridge at z 141, beside the other way round the closed tower.
  joins: [{ at: { x: 165.9, y: 250.04, z: 145.8 }, to: 'tower-walk' }],
  ways: [
    { at: { x: 213.3, y: Y, z: 124.3 }, facing: 0.2 - Math.PI, wide: 9, high: 4, over: 4, to: 'station-road-south' },
    // the tower's east gate, whose four leaves and lock are the tower's own (../new-tower/foot.ts); the road tunnel; the street further south
    { at: { x: 165, y: DECK, z: 136.25 }, facing: -Math.PI / 2, wide: 7.7, high: 4, over: 4, to: 'new-tower', until: 'm18' }, { at: { x: 229.6, y: Y, z: 130 }, facing: Math.PI / 2, wide: 12, high: 4, over: 4, to: 'road-tunnel' }, { at: { x: 220.7, y: Y, z: 138.7 }, facing: 0.132, wide: 17.6, high: 4, over: 4, to: 'station-road-end' },
  ],
  spots: { /** where he gets up after he was beaten */ rise: spot(207, DECK, 133.6, -1.7), view: spot(188, DECK, 137.5, -0.3) },
};

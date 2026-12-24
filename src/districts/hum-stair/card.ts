// D24, Station Road: from its northern street along the ring road to the public stair, and down that to the street below Hum Street. (The ten lines are in ../station-road.)
import type { Mark } from '../../../pages/one/types';
import type { Card } from '../../zone/city/district';
import stair from './covers.json';
import { HALF, HUM as WIRES } from '../wire-bridge/where';
import { DOWN, HUM, LOW, on, Y } from './plan';

const spot = (x: number, y: number, z: number, degrees: number): Mark => ({ at: { x, y: y + .05, z }, facing: degrees * Math.PI / 180 }), [vx, , vz] = on(16, -2.4).at;
export const card: Card = {
  id: 'hum-stair', partOf: 'station-road', number: 24, name: 'Station Road',
  box: { min: { x: 64, y: LOW - 2, z: -118.4 }, max: { x: 103.4, y: Y + 7, z: -78 } },
  // (the road in four pieces along its bend: the rock beyond its railing is no place to stand, and under it lies the wire bridge)
  walk: [...([[82.6, -114, -97.9], [84.6, -98, -91], [87, -91.2, -87.2], [90.5, -87.4, -78]] as const).map(([x, z0, z1]) => ({ min: { x, y: Y - 3, z: z0 }, max: { x: 104, y: Y + 9, z: z1 } })), { min: { x: 66, y: LOW - .5, z: -111.2 }, max: { x: 84.4, y: Y + 7, z: -96 } }, { min: { x: 69.8, y: LOW - .5, z: -116.6 }, max: { x: 72.1, y: HUM.y + 5, z: -109 } }],
  // the city's plain paving, and the stair with its homes, which are drawn here
  covers: [{ min: { x: 79, y: 249.1, z: -118 }, max: { x: 106, y: 250.15, z: -76 } }, ...stair],
  ways: [{ at: { x: 103.35, y: Y, z: -82.2 }, facing: Math.PI - 1.7325, wide: 8.4, high: 4, over: 4, to: 'station-road-north' }, { at: { x: 87.6, y: Y, z: -113.2 }, facing: Math.atan2(1.3, -7.3), wide: 8.4, high: 4, over: 4, to: 'north-road-east' }, { at: { x: HUM.out - .1, y: HUM.y, z: (HUM.z0 + HUM.z1) / 2 }, facing: Math.PI / 2, wide: 1.4, high: 2.6, over: 4, to: 'hum-street' }, { at: { x: DOWN[0], y: DOWN[1], z: DOWN[2] }, facing: Math.PI / 2, wide: 2.8, high: 3, to: 'hum-stair-below' },
    // (over the gorge to the stair above Red Door)
    { at: { x: WIRES.x, y: LOW, z: WIRES.z - .1 }, facing: 0, wide: 2 * HALF, high: 3, to: 'wire-bridge' }],
  spots: { /** where he gets up after he was beaten */ rise: spot(88.6, Y, -100, 0), view: spot(vx, Y, vz, -130), head: spot(82, 250.05, -105.4, -90), middle: spot(69.3, 230.65, -101, -90), foot: spot(69, LOW, -106, 180) },
  open: true, stops: {},
};

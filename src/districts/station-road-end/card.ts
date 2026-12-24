// D24, Station Road: the end of the ring road, from the corner before the tunnel to the head of the public stair down to Sparrow Town. (The ten lines are in ../station-road.)
// What is true only here: white paper moons hang over the road, and whoever goes down the stair eats here first.
import type { Mark } from '../../../pages/one/types';
import type { Card } from '../../zone/city/district';
import { HEAD, rim, STALL, Y } from './where';

const spot = (x: number, z: number, facing: number): Mark => ({ at: { x, y: Y + .05, z }, facing: facing * Math.PI / 180 });
export const card: Card = {
  id: 'station-road-end', partOf: 'station-road', number: 24, name: 'Station Road', open: true, stops: {},
  box: { min: { x: 211.5, y: 248.4, z: 138.4 }, max: { x: 226.5, y: 264, z: 179 } }, walk: [{ min: { x: 211.4, y: 246, z: 138.6 }, max: { x: 224, y: 262, z: 178.6 } }],
  covers: [{ min: { x: 210, y: 249.1, z: 136 }, max: { x: 226, y: 250.15, z: 185.6 } }],
  ways: [{ at: { x: 215.9, y: Y, z: 138.8 }, facing: .132 - Math.PI, wide: 8, high: 4, over: 4, to: 'station-road-bridge' }, { at: { x: HEAD.x + .3, y: Y, z: (HEAD.z0 + HEAD.z1) / 2 }, facing: -Math.PI / 2, wide: 1.8, high: 3, over: 3, to: 'east-stairs' }],
  spots: {
    /** where he gets up after he was beaten */ rise: spot(217.4, 144, 8), noodles: spot(STALL[0] - 1.5, STALL[1] - .2, 83), 'noodles-keeper': spot(STALL[0] + .75, STALL[1] + .1, -97),
    camp: spot(219.4, 169.4, 180), gorge: spot(rim(153.4) + .9, 153.4, -97), sea: spot(219.6, 177, 0), 'find 1': spot(221.6, 176.6, -90), 'find 2': spot(220.7, 149.2, -98), 'find 3': spot(216.4, 164.6, 86),
  },
};

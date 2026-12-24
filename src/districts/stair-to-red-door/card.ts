// D24, Station Road: from the gap in its northern street's railing down the public stair on the gorge's eastern side to the ledge before Red Door. (The ten lines are in ../station-road.)
import type { Mark } from '../../../pages/one/types';
import type { Card } from '../../zone/city/district';
import { HALF, RED } from '../wire-bridge/where';
import stair from './covers.json';
import { GATE, PIER, ROAD, TOP, Y } from './where';

const spot = (x: number, y: number, z: number, degrees: number): Mark => ({ at: { x, y: y + .1, z }, facing: degrees * Math.PI / 180 }), F = PIER.foot + .1;
export const card: Card = {
  id: 'stair-to-red-door', partOf: 'station-road', number: 24, name: 'Station Road',
  open: true, stops: {},
  // (it ends a metre under the road: from there up it would take Station Road's own street, which lies over it)
  box: { min: { x: 117, y: Y - 3, z: -51 }, max: { x: 161, y: TOP - 1, z: -4.4 } },
  walk: [{ min: { x: 118, y: Y - 1, z: -44 }, max: { x: 161, y: Y + 9, z: -3.6 } }, { min: { x: 119, y: Y - 1, z: -47.5 }, max: { x: 140, y: TOP + 7, z: -30 } }, { min: { x: 128, y: TOP - 2, z: -52 }, max: { x: 137, y: TOP + 7, z: -42 } }],
  // a bridge of nine metres that led from its street at 211 onto a bare roof: not there at all
  gone: [{ min: { x: 128, y: 210.8, z: -34.6 }, max: { x: 141, y: 213.2, z: -24 } }],
  // the stair with its homes and the pier, which are drawn here
  covers: [...stair, { min: { x: PIER.x - F, y: Y - 2.3, z: PIER.z - F }, max: { x: PIER.x + F, y: PIER.top + .1, z: PIER.z + F } }],
  ways: [{ at: { x: ROAD.x, y: TOP, z: ROAD.z }, facing: ROAD.facing + Math.PI, wide: ROAD.wide, high: 3, over: 5, to: 'station-road-north' }, { at: { x: GATE.x, y: Y, z: GATE.z }, facing: GATE.facing, wide: GATE.wide, high: 3.4, over: 5, to: 'red-door' }, { at: { x: 136, y: Y, z: -10.4 }, facing: 0, wide: 4.2, high: 3.4, over: 5, to: 'mask-yard' },
    // (over the gorge to Hum Street)
    { at: { x: RED.x, y: RED.y, z: RED.z }, facing: RED.facing + Math.PI, wide: 2 * HALF, high: 3, to: 'wire-bridge' }],
  spots: { /** where he gets up after he was beaten */ rise: spot(131, Y, -27, 20), head: spot(133, TOP, -49.4, -20), middle: spot(126, 230.67, -36.8, -41), foot: spot(128.5, Y, -34, 20), gate: spot(153, Y, -10.4, 35) },
};

// D14, the Night Market: what lies under it. (The ten lines of the district are in ../night-market.) What is true only here:
//   nobody buys anything. every bowl of the market comes down here dirty and goes up again clean, on a rope that has no end and is never stopped
//   the market is a noise in the ceiling: one hears the band's drum, and knows by the bowls how good the evening is
import type { Mark } from '../../../pages/one/types';
import type { Box, Card } from '../../zone/city/district';
import { BRIDGE, STAIR, STANDS, Y } from './where';

const spot = (x: number, z: number, facing: number): Mark => ({ at: { x, y: Y + .05, z }, facing: facing * Math.PI / 180 }), box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): Box => ({ min: { x: x0, y: y0, z: z0 }, max: { x: x1, y: y1, z: z1 } });
const HALL = box(-25.2, 13.7, Y - 1.5, 194.9, 82.6, 123.6);
export const card: Card = {
  ...(STANDS ? { open: true as const } : {}), id: 'under-market', partOf: 'night-market', number: 14, name: 'Night Market', stops: {},
  box: HALL, walk: [HALL, box(BRIDGE.x0 - .5, BRIDGE.x1 + .5, Y - 1, Y + 3.4, BRIDGE.z0, BRIDGE.z1), box(11.6, 21, Y - 1, STAIR.top - 2, 82.7, 94.2)],
  // (two painted shutters across the landing: with them there was a gap of 1.5 m behind the bridge)
  ...(STANDS ? { unpainted: [box(-8.6, 10.6, Y, Y + 4, 88, 88.8)] } : {}),
  // (no gate at either end: the stair comes down past The Well's street, and the bridge begins on the ring street of the low bridge's stair)
  joins: [{ at: { x: STAIR.x, y: STAIR.top, z: 85 }, to: 'the-well' }, { at: { x: (BRIDGE.x0 + BRIDGE.x1) / 2, y: Y, z: BRIDGE.z0 }, to: 'the-well' }],
  spots: { /** where he gets up after he was beaten */ rise: spot(-4, 91.4, 0), landing: spot(3, 91, -90), stair: spot(STAIR.x, STAIR.z, -90), bridge: spot(-2.7, 80, 0), steamers: spot(-14, 93.6, 0), wash: spot(-17, 118, 90), rope: spot(-11, 118.2, 90), view: spot(-6.6, 103.2, 25), 'find 1': spot(-10.4, 102.5, 90), 'find 2': spot(9.6, 102.8, 180) },
};

// D20, Cloud Gardens: the rain garden, which lies under the Tea Terraces. (The ten lines of the district are in ../cloud-gardens.) What is true only here:
//   what seeps through the terraces falls 20 m, in single drops, into seven jars, and every jar has its note
//   nothing is sold and nobody talks. One comes to sit down and listen
import type { Mark } from '../../../pages/one/types';
import type { Box, Card } from '../../zone/city/district';
import { STANDS, Y } from './where';

const spot = (x: number, z: number, facing: number): Mark => ({ at: { x, y: Y + .05, z }, facing: facing * Math.PI / 180 }), box = (x0: number, x1: number, z0: number, z1: number): Box => ({ min: { x: x0, y: 393.5, z: z0 }, max: { x: x1, y: 402.3, z: z1 } });
const HALL = box(219, 252, -75, 9.6);
export const card: Card = {
  ...(STANDS ? { open: true as const } : {}), id: 'rain-garden', partOf: 'cloud-gardens', number: 20, name: 'Cloud Gardens', stops: {}, box: HALL, walk: [HALL, /* the bend round the houses, from the lane at the foot of the gardeners' stair */ box(200, 226, -101, -74.9)],
  // (no gate: the gallery goes on into that lane)
  joins: [{ at: { x: 204.3, y: 395.2, z: -98.5 }, to: 'kite-roofs' }],
  spots: { /** where he gets up after he was beaten */ rise: spot(232.6, -31, 14), garden: spot(234.6, -8.8, 40), sand: spot(241.4, -23.4, 70), listen: spot(245.4, -5.2, -90), sweeps: spot(239.2, 1.2, 0), view: spot(231.6, -5.4, -90), 'find 1': spot(248.2, -11.4, -90), 'find 2': spot(223.8, -50, 90) },
};

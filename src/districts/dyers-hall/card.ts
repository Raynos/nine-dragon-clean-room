// D14, the Night Market: the Dyers' Hall, the storey under its great floor. (The ten lines of the district are in ../night-market.) What is true only here:
//   all the red cloth of the city comes out of these vats: the lanterns' paper, the banners, the opera's robes. Whoever works here has hands of one colour, and one knows them by it
//   the wind of the gorge goes through it from the west, and dries what hangs there
import type { Mark } from '../../../pages/one/types';
import type { Box, Card } from '../../zone/city/district';
import { FRONTS, GREAT, HALL, STAIR, UPPER, Y } from './plan';
import { STANDS } from './stands';

const spot = (x: number, z: number, degrees: number, y: number = Y): Mark => ({ at: { x, y: y + 0.05, z }, facing: degrees * Math.PI / 180 }), box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): Box => ({ min: { x: x0, y: y0, z: z0 }, max: { x: x1, y: y1, z: z1 } }), shop = (sells: string): number => FRONTS.find((f) => f[3] === sells)![0];
export const card: Card = {
  ...(STANDS ? { open: true as const } : {}), id: 'dyers-hall', partOf: 'night-market', number: 14, name: 'Night Market', stops: { stop: 'The Dyers’ Hall' },
  box: box(HALL.x0 - 0.8, STAIR.x1 + 0.6, Y - 2, UPPER - 1.6, HALL.z0 - 0.4, HALL.z1 + 0.8), walk: [box(HALL.x0 - 0.2, HALL.x1 + 0.2, Y - 1, UPPER - 0.6, HALL.z0, HALL.z1 + 0.2), box(STAIR.x0 - 0.6, STAIR.x1 + 0.4, Y - 1, UPPER + 6, STAIR.gap[0] - 0.4, STAIR.end + 0.4)],
  // the plain stalls and kiosks of the storey, and the inner walls that made nine rooms of it
  gone: [box(-30.4, 32.6, Y - 0.02, 218.2, 94.7, 145.4), ...[104, 124].map((z) => box(-30.4, 32.6, Y - 0.02, 224.6, z - 0.85, z + 0.85)), ...[-9, 11].flatMap((x) => [[94.7, 104.2], [123.8, 145.6]].map(([a, c]) => box(x - 0.85, x + 0.85, Y - 0.02, 224.6, a!, c!)))], unpainted: [box(-30.6, 32.7, Y - 0.02, 224.6, 94.6, 145.6)],
  // south of the bow from (-31, 139) through (1, 127) to (31, 141) the hall lies inside the cliff
  rooms: [{ c: [1, 217.9, 133.2], half: [32, 7.5, 13.2], yaw: 0 }],
  ways: [], joins: [{ at: { x: 32.2, y: UPPER, z: (STAIR.gap[0] + STAIR.gap[1]) / 2 }, to: 'night-market' }],
  spots: {
    stop: spot(29.4, 127.2, -90), /** where he gets up after he was beaten: nearer to both gangs than the market's own place over them */ rise: spot(4, 98.2, 0), trader: spot(shop('trader'), 96.9, 180), 'trader-keeper': spot(shop('trader'), 94.4, 0), tea: spot(shop('tea'), 96.9, 180), 'tea-keeper': spot(shop('tea'), 94.4, 0),
    vat: spot(GREAT.x + 7.6, GREAT.z, -90), camp: spot(-23.4, 131.6, 0), gorge: spot(-29.2, 123, -90), wheel: spot(-3.6, 101.4, 25, Y + 9.35), foreman: spot(19.8, 116.4, -90),
    'find 1': spot(-7.8, 101.4, 90, Y + 9.35), 'find 2': spot(-26.4, 144, 45), 'find 3': spot(28.6, 143.8, -45), 'find 4': spot(-18.6, 96.2, 0),
  },
};

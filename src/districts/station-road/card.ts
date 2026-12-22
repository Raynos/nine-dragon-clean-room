// D24, Station Road: one long road on a ledge over the drop, with the railway over it. Data only; how it looks is in look.ts.
import houses from './covers.json';
import type { Box, Card } from '../../zone/city/district';

const spot = (x: number, y: number, z: number, facing: number) => ({ at: { x, y: y + 0.05, z }, facing });
/** The first street, its roofs, and the cliff stair to its second landing: the third is bare. Below it only Tsang's hall and the way down: whoever
 *  falls over the railing onto a roof or a terrace under the road is set back */
const ROAD: Box = { min: { x: 138, y: 249.8, z: -49 }, max: { x: 216, y: 262.6, z: 60 } }, UNDER: Box = { min: { x: 178.8, y: 243.7, z: 16.9 }, max: { x: 195.1, y: 249.8, z: 34 } };
/** the middles of the city's bicycle racks along both edges of the road (x, z). The street has furniture of its own, and three of them stood over the hall's stair */
const RACKS = [[172.7, -33.5], [173.7, -32.1], [174.7, -30.8], [175.7, -29.4], [176.7, -28], [192.9, 32.2], [194.5, 33.9], [196, 35.6], [197.1, 36.9], [198.6, 38.6], [196.2, 41.4], [198.7, 44.4], [199.8, 45.6], [199.3, 50.9], [200.8, 52.7], [201.9, 54]] as const;
export const card: Card = {
  id: 'station-road', number: 24, name: 'Station Road', box: { min: { x: 138, y: 240, z: -52 }, max: { x: 216, y: 300, z: 64 } },
  // (the plain paving, for the street's own lies there, and the houses that towers.bin has dressed)
  covers: [{ min: { x: 130, y: 249.1, z: -56 }, max: { x: 204, y: 250.4, z: 66 } }, ...houses],
  // (and a drain's lid that hung in the open stair)
  unpainted: [...RACKS.map(([x, z]) => ({ min: { x: x - .5, y: 250.5, z: z - .5 }, max: { x: x + .5, y: 251.25, z: z + .5 } })), { min: { x: 193.7, y: 250, z: 31.2 }, max: { x: 194, y: 250.2, z: 31.6 } }],
  // (behind both ends the road goes on, not dressed yet: names of districts that do not exist keep them closed)
  stops: { travel: 'East Cliff' }, walk: [ROAD, UNDER], ways: [{ at: { x: 198.1, y: 250.12, z: 57 }, facing: 0.29, wide: 13.8, high: 4, over: 4, to: 'station-road-south' }, { at: { x: 141.33, y: 250.12, z: -48.17 }, facing: -2.35, wide: 8.4, high: 4, over: 4, to: 'station-road-north' }, { at: { x: 188.05, y: 260.1, z: -18.24 }, facing: -1.32, wide: 3, high: 2.7, over: 4, to: 'station-road-above' },
    // (the porters' stair behind the hall's back door goes to the platform, which is bare)
    { at: { x: 197.99, y: 251.4, z: 12.55 }, facing: 0, wide: 1.9, high: 2.7, to: 'station-road-platform' },
    // (the outside stair to the upper gallery beside the shops, which is bare too)
    { at: { x: 197.15, y: 250.12, z: 42.1 }, facing: -0.855, wide: 1.6, high: 2.7, over: 1.1, to: 'station-road-gallery' }],
  spots: { /** before the ticket office */ travel: spot(186.6, 250.22, 17.2, 1.3), road: spot(186, 250.12, 31, Math.PI), 'under-the-line': spot(171, 250.12, -2, 0), 'arch-end': spot(144, 250.12, -44, 0.8), 'south-end': spot(195, 250.12, 57, Math.PI),
    // Tsang's hall under the road (hall.ts): he in the ring, who comes in, the rope where the sword hangs, his brother by the door
    'tsang': spot(185.5, 244.1, 26.2, -2.75), 'tsang-in': spot(184.67, 243.8, 22.31, 0.29), 'tsang-rope': spot(186.6, 244.1, 23.62, -2.75), 'tsang-brother': spot(188.25, 243.8, 24.29, -1.18),
  },
};

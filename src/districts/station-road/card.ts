// D24, Station Road: one long road on a ledge over the drop, with the railway over it. Data only; how it looks is in look.ts.
import houses from './covers.json';
import type { Box, Card } from '../../zone/city/district';

const spot = (x: number, y: number, z: number, facing: number) => ({ at: { x, y: y + 0.05, z }, facing });
/** The first street, its roofs, and the cliff stair to its second landing: the third is bare */
const WALK: Box = { min: { x: 138, y: 240, z: -49 }, max: { x: 216, y: 262.6, z: 60 } };
export const card: Card = {
  id: 'station-road', number: 24, name: 'Station Road', box: { min: { x: 138, y: 240, z: -52 }, max: { x: 216, y: 300, z: 64 } },
  // (the plain paving, for the street's own lies there, and the houses that towers.bin has dressed)
  covers: [{ min: { x: 130, y: 249.1, z: -56 }, max: { x: 204, y: 250.4, z: 66 } }, ...houses],
  // (behind both ends the road goes on, not dressed yet: names of districts that do not exist keep them closed)
  stops: { travel: 'East Cliff' }, walk: [WALK], ways: [{ at: { x: 198.1, y: 250.12, z: 57 }, facing: 0.29, wide: 13.8, high: 4, to: 'station-road-south' }, { at: { x: 141.33, y: 250.12, z: -48.17 }, facing: -2.35, wide: 8.4, high: 4, to: 'station-road-north' }, { at: { x: 189.2, y: 260, z: -18.54 }, facing: -1.32, wide: 2.6, high: 2.7, to: 'station-road-above' }],
  spots: { /** before the ticket office */ travel: spot(186.6, 250.22, 17.2, 1.3), road: spot(186, 250.12, 31, Math.PI), 'under-the-line': spot(171, 250.12, -2, 0), 'arch-end': spot(144, 250.12, -44, 0.8), 'south-end': spot(195, 250.12, 57, Math.PI),
    // Tsang's hall under the road (hall.ts): he in the ring, who comes in, the rope where the sword hangs, his brother by the door
    'tsang': spot(185.5, 244.1, 26.2, -2.75), 'tsang-in': spot(184.67, 243.8, 22.31, 0.29), 'tsang-rope': spot(186.6, 244.1, 23.62, -2.75), 'tsang-brother': spot(188.25, 243.8, 24.29, -1.18),
  },
};

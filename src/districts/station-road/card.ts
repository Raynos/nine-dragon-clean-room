// D24, Station Road: one long road on a ledge over the drop, with the railway over it. Data only; how it looks is in look.ts.
import houses from './covers.json';
import type { Box, Card } from '../../zone/city/district';

const spot = (x: number, y: number, z: number, facing: number) => ({ at: { x, y: y + 0.05, z }, facing });
/** The first street, its roofs, and the cliff stair to its second landing: the third is bare. Below it only Tsang's hall and the way down: whoever
 *  falls over the railing onto a roof or a terrace under the road is set back */
const ROAD: Box = { min: { x: 138, y: 249.8, z: -49 }, max: { x: 216, y: 262.6, z: 60 } }, UNDER: Box = { min: { x: 178.8, y: 243.7, z: 16.9 }, max: { x: 195.1, y: 249.8, z: 34 } };
/** the porters' stair behind the hall's back door, ten flights up to the platform; and that, with the track before it and the footbridge over the track (bridge.ts) */
const STAIR: Box = { min: { x: 196.4, y: 251, z: 10.8 }, max: { x: 201.3, y: 283, z: 19 } }, PLATFORM: Box = { min: { x: 185.4, y: 277, z: -7.6 }, max: { x: 199.6, y: 289, z: 19 } };
const LANDING: Box = { min: { x: 200.25, y: 251.2, z: 10.95 }, max: { x: 201.1, y: 252.75, z: 12.85 } };
/** the city's railing along the platform's edge, with its posts: ours has a gap for the footbridge's stair (bridge.ts) */
const RAIL: Box = { min: { x: 190.3, y: 279, z: 5.2 }, max: { x: 190.6, y: 280.3, z: 18.6 } };
export const card: Card = {
  // from the noodle stall's railing up on the station's own roof
  climb: { name: 'the station roof', sign: { at: [187.6, 259.3, 19.6], turn: 0 }, from: [187.3, 250.05, 23.2], steps: [{ line: 'city/188.6_260.93_19.7' }], view: 'station-roof', prize: 'station-roof' },
  id: 'station-road', number: 24, name: 'Station Road', box: { min: { x: 138, y: 240, z: -52 }, max: { x: 216, y: 300, z: 64 } },
  // (the plain paving, for the street's own lies there, and the houses that towers.bin has dressed)
  covers: [{ min: { x: 130, y: 249.1, z: -56 }, max: { x: 204, y: 250.4, z: 66 } }, /* (and the hut and the tank on the roof under the railing: roof.ts) */ { min: { x: 167.9, y: 241.7, z: 30.9 }, max: { x: 177.4, y: 245.6, z: 43.6 } }, ...houses],
  // (a bicycle rack of the city that `covers` hides all but one bar of)
  // (and, with the railing itself, the low wall between the hall's landing and the tea counter: one steps down there, tea.ts)
  unpainted: [{ min: { x: 172.2, y: 250.5, z: -34 }, max: { x: 173.2, y: 251.25, z: -33 } }, LANDING], gone: [LANDING, RAIL],
  // (behind both ends the road goes on, not dressed yet: names of districts that do not exist keep them closed)
  open: true, stops: { travel: 'East Cliff' }, walk: [ROAD, UNDER, STAIR, PLATFORM], ways: [{ at: { x: 198.1, y: 250.12, z: 57 }, facing: 0.29, wide: 13.8, high: 4, over: 4, to: 'station-road-south' }, { at: { x: 141.33, y: 250.12, z: -48.17 }, facing: -2.35, wide: 8.4, high: 4, over: 4, to: 'station-road-north' }, { at: { x: 188.05, y: 260.1, z: -18.24 }, facing: -1.32, wide: 3, high: 2.7, over: 4, to: 'station-road-above' },
    // (the outside stair to the upper gallery beside the shops, which is bare too)
    { at: { x: 197.15, y: 250.12, z: 42.1 }, facing: -0.855, wide: 1.6, high: 2.7, over: 1.1, to: 'station-road-gallery' }],
  spots: { /** before the station's doorway: whoever comes by train stands here, the travel post at his right hand, and looks over the road to the towers */ travel: spot(185.36, 250.17, 13.54, -.785), /** he gets up here when he was beaten: on the open road before the station, 4 m free all round, 30 m from the nearest gang */ rise: spot(180.18, 250.12, 14.58, -2.69), road: spot(186, 250.12, 31, Math.PI), 'under-the-line': spot(171, 250.12, -2, 0), 'arch-end': spot(144, 250.12, -44, 0.8), 'south-end': spot(195, 250.12, 57, Math.PI),
    // Tsang's hall under the road (hall.ts): he in the ring, who comes in, the rope where the sword hangs, his brother by the door
    'tsang': spot(185.5, 244.1, 26.2, -2.75), 'tsang-in': spot(184.67, 243.8, 22.31, 0.29), 'tsang-rope': spot(186.6, 244.1, 23.62, -2.75), 'tsang-brother': spot(188.25, 243.8, 24.29, -1.18),
  },
};

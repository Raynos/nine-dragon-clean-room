// D16: the Hanging Village's great wheel on the cliff's lip, and the basket that goes up to it from the end of the first row. (The ten lines of the district are in ../hanging-village.) What is true only
// here: one sees it turn from Gold Street, 75 m below, and it is the one place of the village that has the sky over it and the whole gorge under its floor.
import type { Mark } from '../../../pages/one/types';
import type { Card } from '../../zone/city/district';
import { CAGE, DECK, FOOT, HEAD, HIGH, LOW, ROW_END, STANDS } from './where';

const spot = (x: number, z: number, facing: number, y: number = HIGH): Mark => ({ at: { x, y: y + .05, z }, facing: facing * Math.PI / 180 });
const { x0, x1, z0, z1 } = DECK;
export const card: Card = {
  ...(STANDS ? { open: true as const } : {}), id: 'village-wheel', partOf: 'hanging-village', number: 16, name: 'Hanging Village', stops: {},
  box: { min: { x: x0 - .4, y: LOW - 1.5, z: z0 - .4 }, max: { x: FOOT.x + CAGE.half + .2, y: 413, z: z1 + .4 } },
  // (only the planks at the lip: at the lower end he is on the village's first row)
  floor: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], aloft: true,
  walk: [{ min: { x: x0 - .3, y: HIGH - 1.5, z: z0 - .3 }, max: { x: x1 + .3, y: HIGH + 12, z: z1 + .3 } }, /* the basket, all the way */ { min: { x: ROW_END.x - .1, y: LOW - 1, z: FOOT.z - 1.8 }, max: { x: FOOT.x + 1.6, y: HIGH + 6, z: FOOT.z + 1.8 } }],
  // the city's plain stall and poles on that terrace: the planks lie there now
  gone: [{ min: { x: -191, y: HIGH + .1, z: -97.2 }, max: { x: -182.4, y: HIGH + 4, z: -86.4 } }],
  joins: [{ at: { x: ROW_END.x, y: LOW, z: FOOT.z }, to: 'hanging-village' }], rides: [[{ ...FOOT }, { ...HEAD }]],
  spots: {
    /** where he gets up after he was beaten */ rise: spot(-179.6, -91, 90), lift: spot(-177.6, -91, 90), view: spot(-176.6, -87.5, 90), /** in the basket's gate: a step west of it he is in the village's first row, where this ground has no say */ coil: spot(-176.4, -91, 90, LOW),
    'find 1': spot(-190.2, -90.6, 90), 'find 2': spot(-176.5, -94.7, 90),
  },
};

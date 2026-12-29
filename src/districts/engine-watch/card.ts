// The open service room on the south lip of Last Roof and its outside stair, in Engine Row.
import type { Mark } from '../../../pages/one/types';
import type { Card } from '../../zone/city/district';
import { LOWER, STAIR, stops } from './site';

const spot = (name: keyof typeof stops, turn: number): Mark => ({ at: stops[name], facing: turn * Math.PI / 180 });
const tread = (STAIR.top - STAIR.foot) / 10;
export const card: Card = {
  id: 'engine-watch', partOf: 'engine-row', number: 23, name: 'Engine Row', open: true,
  stops: {}, fails: true, aloft: true,
  box: { min: { x: -216.1, y: 479.65, z: -132 }, max: { x: -182.91, y: 496.2, z: -123.27 } },
  walk: [
    { min: { x: -216.1, y: 489.7, z: -132 }, max: { x: -182.91, y: 496.2, z: -123.27 } },
    { min: { x: -189.3, y: 479.65, z: -131.88 }, max: { x: -183.4, y: 484.3, z: -123.69 } },
    // Keep the sheds and awnings beside the stair on the floor below.
    ...Array.from({ length: 10 }, (_, i) => ({
      min: { x: STAIR.foot + tread * (i + 1), y: LOWER + i - .19, z: STAIR.north - .17 },
      max: { x: STAIR.foot + tread * i, y: LOWER + i + 3.35, z: STAIR.south + .12 },
    })),
  ],
  joins: [{ at: stops.join, to: 'last-roof' }],
  spots: {
    rise: spot('sunrise', -90), bench: spot('bench', 180), shutter: spot('vent', -90),
    'east drum': spot('east', 180), 'west drum': spot('west', 180),
    'outside stair': spot('top', 90), foot: spot('foot', -90), clasp: spot('clasp', 0),
  },
};

// The service side of the Four Towers. The street keeps its own railing.
// Both stairs climb over it and return to their own side of the road.
import type { Mark } from '../../../pages/one/types';
import type { Card } from '../../zone/city/district';
import { area, owner, spots, starts, STREET } from './site';

const spot = (id: keyof typeof spots, degrees: number): Mark => ({ at: spots[id], facing: degrees * Math.PI / 180 });
const street = (z: number) => ({ x: 130.58, y: STREET + .05, z: z + 8.575 });
export const card: Card = {
  id: area, partOf: owner, number: 19, name: 'The Four Towers', open: true, stops: {},
  box: { min: { x: 97.8, y: 326.6, z: -235.4 }, max: { x: 131.74, y: 354.3, z: -166.2 } },
  walk: [
    { min: { x: 114.39, y: 332.97, z: -217.56 }, max: { x: 126.03, y: 353.98, z: -166.42 } },
    { min: { x: 98.76, y: 332.97, z: -235.06 }, max: { x: 110.39, y: 353.9, z: -184.71 } },
    { min: { x: 110.19, y: 332.97, z: -212.01 }, max: { x: 114.58, y: 349.25, z: -191.96 } },
    ...starts.map(z => ({ min: { x: 125.82, y: STREET - .21, z: z - 1.42 }, max: { x: 131.58, y: 336.39, z: z + 8.76 } })),
  ],
  joins: starts.map(z => ({ at: street(z), to: owner })),
  spots: {
    pantry: spot('pantry', -90), linen: spot('linen', 90), stair: spot('stair', -90), return: spot('return', -90),
    'tray stair': { at: street(starts[0]), facing: Math.PI }, 'press stair': { at: street(starts[1]), facing: Math.PI },
  },
};

// The landing where bowls come back along the bridge, a part of The Well.
import type { Mark } from '../../../pages/one/types';
import type { Card } from '../../zone/city/district';
import { stops } from './site';

const spot = (name: keyof typeof stops, turn: number): Mark => ({ at: stops[name], facing: turn * Math.PI / 180 });
export const card: Card = {
  id: 'meal-rail', partOf: 'the-well', number: 7, name: 'The Well', open: true, stops: {}, fails: true,
  box: { min: { x: 52.2, y: 199.7, z: -12.9 }, max: { x: 111.9, y: 217.6, z: 14.72 } },
  walk: [
    { min: { x: 52.2, y: 210.5, z: -4.7 }, max: { x: 95.05, y: 216.8, z: 3.3 } },
    { min: { x: 69.3, y: 205.4, z: 3.15 }, max: { x: 91.8, y: 213, z: 8.55 } },
    { min: { x: 59.04, y: 202.5, z: 3.55 }, max: { x: 69.5, y: 212.6, z: 7.92 } },
    { min: { x: 69.3, y: 202.5, z: 5.75 }, max: { x: 92.4, y: 204.8, z: 14.35 } },
    { min: { x: 94, y: 210.6, z: -8.9 }, max: { x: 103.4, y: 216, z: 2.8 } },
    { min: { x: 102.8, y: 210.6, z: -11.6 }, max: { x: 110.6, y: 216, z: -1 } },
  ],
  joins: [{ at: stops.west, to: 'the-well' }],
  spots: {
    west: spot('west', 90), east: spot('east', -64), brake: spot('brake', 0), rise: spot('chair', 90),
    'meal stair': spot('stair', 0), 'return wheel': spot('bearing', 180),
  },
};

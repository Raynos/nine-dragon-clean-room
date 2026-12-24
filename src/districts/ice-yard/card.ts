// D5, Drowned Market: the ice yard, on the gorge's floor behind the Drum. (The ten lines of the district are in ../drowned-market.)
// What is true only here: the market sells fish, and whatever ice it doesn't use by evening gets carved into something until it melts.
import type { Mark } from '../../../pages/one/types';
import type { Card } from '../../zone/city/district';
import { STANDS, Y } from './where';

const spot = (x: number, z: number, facing: number): Mark => ({ at: { x, y: Y + .05, z }, facing: facing * Math.PI / 180 });
export const card: Card = {
  ...(STANDS ? { open: true as const } : {}), id: 'ice-yard', partOf: 'drowned-market', number: 5, name: 'Drowned Market', stops: {},
  box: { min: { x: 32.7, y: Y - 1.5, z: 93.7 }, max: { x: 79, y: 74, z: 168 } },
  floor: [[32.7, 93.7], [70.9, 93.7], [70.9, 104.6], [79, 104.6], [79, 168], [58.8, 168], [58.8, 151], [50, 145], [32.7, 137]],
  // (no gate: the low road's paving goes on into the yard)
  joins: [{ at: { x: 46.6, y: Y, z: 93.7 }, to: 'low-road-east' }],
  spots: { /** where he gets up after he was beaten */ rise: spot(51.4, 116, -40), north: spot(46.6, 95.4, 0), carp: spot(49.6, 104.4, -40), lane: spot(68, 133, 0), south: spot(69.4, 165, 180), 'find 1': spot(44.9, 134.4, 180), 'find 2': spot(75.4, 105, 180) },
};

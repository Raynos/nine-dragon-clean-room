// D3, Kitchen Line: the lunch line, between the tall houses under Gold Street and the north road. (The ten lines of the district are in ../kitchen-line.)
// What is true only here: lunch goes by on a rope. The kitchens send it in tins to everybody who hangs on a cable and can't come down, and their own washing-up water turns the wheel that pulls it.
import type { Mark } from '../../../pages/one/types';
import type { Card } from '../../zone/city/district';
import { EDGE, FRONTS, Y } from './where';

/** walked by keys from end to end on 24 December */ export const STANDS: boolean = true;
const spot = (x: number, z: number, turn: number): Mark => ({ at: { x, y: Y + .05, z }, facing: turn * Math.PI / 180 });
export const card: Card = {
  ...(STANDS ? { open: true } : {}), id: 'lunch-line', partOf: 'kitchen-line', number: 3, name: 'Kitchen Line', stops: {},
  box: { min: { x: -128, y: Y - 2, z: -147 }, max: { x: -104.3, y: Y + 11, z: -80 } },
  // (its own floor: to a step inside the houses in the west, or the street behind them would be named at their doors; and to the road's low wall in the east)
  floor: [...FRONTS.flatMap(([x, a, b]) => [[x - 1.5, a], [x - 1.5, b]] as const), ...[...EDGE].reverse()],
  walk: [{ min: { x: -126.4, y: Y - 1, z: -99 }, max: { x: -105.4, y: Y + 9, z: -84.4 } }, { min: { x: -123.4, y: Y - 1, z: -130 }, max: { x: -104.6, y: Y + 9, z: -98 } }, { min: { x: -122.2, y: Y - 1, z: -146.4 }, max: { x: -109.6, y: Y + 9, z: -129 } }],
  ways: [{ at: { x: -105.3, y: Y, z: -101.6 }, facing: Math.PI / 2, wide: 4, high: 3, over: 4, to: 'north-road' }, { at: { x: -112.2, y: Y, z: -133.5 }, facing: Math.PI / 2 + .4, wide: 3.8, high: 3, over: 4, to: 'north-road' }],
  spots: { /** where he gets up after he was beaten: by the packing shed, 19 m from the thieves. (Nobody follows him on to the ground round it) */ rise: spot(-115.6, -92.2, 180), view: spot(-108.6, -117.6, -56), start: spot(-117.4, -91.6, 180), 'find 1': spot(-112.2, -117.6, 0), 'find 2': spot(-122.2, -86, 90), 'find 3': spot(-120.2, -146, 0) },
};

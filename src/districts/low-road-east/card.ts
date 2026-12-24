// D10, Riverside: the low road's eastern half, from the river bank to the Drowned Market, 64 m up on the gorge's own ground. (The ten lines of the district are in ../riverside.)
// What is true only here: whatever falls off the city lands on this road, and there are people who live by it.
import type { Mark } from '../../../pages/one/types';
import type { Card } from '../../zone/city/district';
import { BANK, LANE, STANDS, TOLL, Y } from './where';

const spot = (x: number, z: number, facing: number): Mark => ({ at: { x, y: Y + .05, z }, facing: facing * Math.PI / 180 });
export const card: Card = {
  ...(STANDS ? { open: true as const } : {}), id: 'low-road-east', partOf: 'riverside', number: 10, name: 'Riverside', stops: { stop: 'The Low Road' },
  box: { min: { x: -43, y: Y - 1.5, z: 78.2 }, max: { x: LANE.x, y: Y + 9, z: 92.6 } }, walk: [{ min: { x: -43.6, y: Y - 1.5, z: 77.5 }, max: { x: LANE.x + .4, y: Y + 9, z: 93.6 } }],
  /* a row of the city's shut shops stood right across the road */ unpainted: [{ min: { x: -25.4, y: Y - .5, z: 85.6 }, max: { x: -23.8, y: Y + 5, z: 92 } }],
  ways: [{ at: { x: BANK.x, y: Y, z: BANK.z }, facing: (BANK.facing - 180) * Math.PI / 180, wide: BANK.wide, high: 3.2, to: 'river-bank' }, { at: { x: LANE.x, y: Y, z: LANE.z }, facing: Math.PI / 2, wide: LANE.wide, high: 3.4, over: 5, to: 'drowned-market' }],
  spots: { /** where he gets up after he was beaten */ rise: spot(-37, 88.6, 90), stop: spot(-36, 88.8, 90), toll: spot(TOLL.x, TOLL.z, -90), view: spot(70.4, 81.6, -90), 'find 1': spot(31.6, 88.4, -90), 'find 2': spot(81.6, 88.6, -90) },
};

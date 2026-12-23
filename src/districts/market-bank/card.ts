// D5, Drowned Market: the bank at the foot of the wall stair, between the market's lane and Sparrow Town. (The ten lines of the district are in ../drowned-market.)
import type { Mark } from '../../../pages/one/types';
import type { Card } from '../../zone/city/district';
import { GATE, LANE, UP, X0, X1, Y, Z0, Z1 } from './plan';

const E = Math.PI / 2, spot = (x: number, z: number, facing: number): Mark => ({ at: { x, y: Y + .05, z }, facing });
export const card: Card = {
  id: 'market-bank', partOf: 'drowned-market', number: 5, name: 'Drowned Market',
  open: true, stops: {},
  // (only as high as the stair's first landing: over that the stairwell is Sparrow Town's)
  box: { min: { x: X0, y: Y - 1, z: Z0 }, max: { x: 203, y: UP.y + .3, z: Z1 } }, walk: [{ min: { x: X0 - .2, y: Y - 1, z: Z0 }, max: { x: 203, y: UP.y + .4, z: Z1 } }],
  ways: [{ at: { x: X0, y: Y, z: GATE.z }, facing: -E, wide: GATE.wide, high: GATE.high, over: 5, to: 'drowned-market' }, { at: { x: UP.x, y: UP.y, z: UP.z }, facing: E, wide: UP.wide, high: 3, to: 'sparrow-town-steps' },
    { at: { x: LANE.x, y: Y, z: Z1 }, facing: 0, wide: LANE.wide, high: LANE.high, to: 'lampless-lane' }],
  spots: { /** where he gets up after he was beaten */ rise: spot(190.6, 181, E), corner: spot(195.4, 186.4, E) },
};

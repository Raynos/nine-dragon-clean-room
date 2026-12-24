// D5, Drowned Market: the sign menders' yard, on the gorge's floor south of the Drum. (The ten lines of the district are in ../drowned-market.)
// What is true only here: every sign that goes dark in the city is carried down to this yard. Those that burn again wait here to be fetched, and most never are.
import type { Mark } from '../../../pages/one/types';
import type { Card } from '../../zone/city/district';
import { STANDS, Y } from './where';

const spot = (x: number, z: number, facing: number): Mark => ({ at: { x, y: Y + .05, z }, facing: facing * Math.PI / 180 });
export const card: Card = {
  ...(STANDS ? { open: true as const } : {}), id: 'sign-yard', partOf: 'drowned-market', number: 5, name: 'Drowned Market', stops: {},
  box: { min: { x: 164.6, y: Y - 1.5, z: 190 }, max: { x: 186, y: 74, z: 250.4 } },
  floor: [[164.6, 190], [186, 190], [186, 250.4], [177.6, 250.4], [177.6, 235.4], [164.6, 235.4]],
  // (no gate: the market's strip along the Drum goes on into the yard)
  joins: [{ at: { x: 176, y: Y, z: 190.4 }, to: 'drowned-market' }],
  spots: { /** where he gets up after he was beaten */ rise: spot(175, 199, 30), north: spot(176, 191.6, 0), phoenix: spot(179.8, 204.4, 90), lane: spot(181.4, 226, 0), view: spot(181.6, 247.8, 0), 'find 1': spot(165.9, 226.6, 180), 'find 2': spot(176.6, 234.2, -90) },
};

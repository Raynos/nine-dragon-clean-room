// D8, Coffin Row: the lower half of the western public stair, from the street at 162.5 down nine storeys to Temple Street's ledge at 110. (The ten lines are in ../coffin-row; the stair itself with its homes is drawn by ../temple-stair.)
import type { Mark } from '../../../pages/one/types';
import type { Card } from '../../zone/city/district';
import { DOWN } from '../temple-stair/plan';
import { FOOT, SHELF, STREETS } from './plan';

const spot = (x: number, y: number, z: number, degrees: number): Mark => ({ at: { x, y: y + .05, z }, facing: degrees * Math.PI / 180 }), [LOW, FIRST, SECOND] = STREETS;
export const card: Card = {
  id: 'temple-stair-low', partOf: 'coffin-row', number: 8, name: 'Coffin Row',
  box: { min: { x: -114.6, y: LOW - 2, z: -42 }, max: { x: -94.6, y: 161.9, z: -25 } },
  // (Lady Sung's street begins beside the lowest one, and its box reaches over the ground before the shelf's gate)
  floor: [[-94.4, -38], [-94.4, -35], [-96.4, -30], [-98.6, -26.8], [-99.2, -23.4], [-104.4, -24.6], [-108.5, -27.5], [-114.5, -31], [-109.5, -41.8], [-99, -41.8]],
  walk: [{ min: { x: -114, y: LOW - 1, z: -41.4 }, max: { x: -95, y: 164, z: -24.4 } }],
  ways: [{ at: { x: DOWN.at[0], y: DOWN.at[1], z: DOWN.at[2] }, facing: DOWN.facing + Math.PI, wide: DOWN.wide, high: 3, to: 'temple-stair' }, { ...FOOT, to: 'temple-street' }, { ...SHELF, to: 'temple-street' }],
  spots: { /** where he gets up after he was beaten */ rise: spot(-100.6, LOW, -33.4, 60), first: spot(-100.6, FIRST, -33.4, 60), second: spot(-100.6, SECOND, -33.4, 60), view: spot(-101.6, SECOND, -29, 61), 'find 1': spot(-98.5, FIRST, -39.6, 150), 'find 2': spot(-104.5, SECOND, -27.6, -30) },
  open: true, stops: {},
};

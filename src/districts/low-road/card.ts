// W6, Riverside: the low road's western half, from the river bank round the foot of the main tower to the stair below Red Door, 64 m up on the gorge's own ground. (The ten lines are in ../riverside.)
// What is true only here: nobody owns the light he walks by. One takes a lantern from the rack at one end and hangs it back at the other.
import type { Mark } from '../../../pages/one/types';
import type { Card } from '../../zone/city/district';
import { BANK, CAMP, EAST, STANDS, Y } from './where';

const spot = (x: number, z: number, facing: number): Mark => ({ at: { x, y: Y + .05, z }, facing: facing * Math.PI / 180 });
export const card: Card = {
  ...(STANDS ? { open: true } : { waits: true }), id: 'low-road', partOf: 'riverside', number: 10, name: 'Riverside', stops: { stop: 'The Tower\'s Foot' },
  box: { min: { x: BANK.x, y: Y - 1.5, z: 43.6 }, max: { x: EAST.x, y: Y + 9, z: 71 } }, walk: [{ min: { x: BANK.x - .4, y: Y - 1.5, z: 43 }, max: { x: EAST.x + .4, y: Y + 9, z: 72 } }],
  ways: [{ at: { x: BANK.x, y: Y, z: BANK.z }, facing: -Math.PI / 2, wide: BANK.wide, high: 3.4, over: 5, to: 'river-bank' }, { at: { x: EAST.x, y: Y, z: EAST.z }, facing: Math.PI / 2, wide: EAST.wide, high: 3.4, over: 5, to: 'drowned-market' }],
  spots: { /** where he gets up after he was beaten */ rise: spot(-36, 48.8, 90), stop: spot(-27, 50.9, 90), middle: spot(4, 59, 90), camp: spot(CAMP.x, CAMP.z, 180), view: spot(-13.6, 63.4, 172), 'find 1': spot(-9.8, 68, 0), 'find 2': spot(79.6, 47.4, 0) },
};

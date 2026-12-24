// D1, Dragon Gate Square: the street behind its southern gate, down to the sea. (The ten lines of the district are in ../dragon-gate. A folder of its own, so that a phone holds only the part he is in.)
import type { Mark } from '../../../pages/one/types';
import type { Card } from '../../zone/city/district';
import { IRON } from './hooks';
import { MID, ROOF, SOUTH, Y } from './plan';

const spot = (x: number, z: number, facing: number, y = Y): Mark => ({ at: { x, y: y + .05, z }, facing: facing * Math.PI / 180 });
export const card: Card = {
  open: true, id: 'shutter-street', partOf: 'dragon-gate', number: 1, name: 'Dragon Gate Square', stops: {},
  box: { min: { x: ROOF.x0 - .1, y: 248, z: 151.9 }, max: { x: 10.4, y: 275, z: SOUTH + .3 } }, walk: [{ min: { x: ROOF.x0 - .1, y: 248, z: 151.9 }, max: { x: 8.4, y: 264, z: SOUTH + .2 } }],
  // the passage under the gate house: the square's card has the same place
  ways: [{ at: { x: 1, y: 250, z: 151.9 }, facing: Math.PI, wide: 5.4, high: 4.2, to: 'dragon-gate' }],
  // the cross street to the terrace over the gorge, and the walk over the sea
  joins: [{ at: { x: -6.6, y: Y, z: 165.4 }, to: 'lantern-terrace' }, { at: { x: -7, y: Y, z: 247.8 }, to: 'lantern-terrace' }, { at: { x: 8.6, y: Y, z: 165.4 }, to: 'radio-lane' }, { at: { x: 9, y: Y, z: 247.8 }, to: 'radio-lane' }],
  // up on the roof over the western stalls, by the red cloth halfway down the street: it hangs on a room that is built out, so that one sees it from both ends
  climb: { name: 'the shut roof', sign: { at: [-4.15, 259.5, 187.5], turn: 90 }, from: [.2, Y, 185], steps: [{ line: IRON }], view: 'roof', prize: 'roof' },
  spots: { /** where he gets up after he was beaten */ rise: spot(MID, 161, 0), camp: spot(MID, 213, 0), /** before the mast, looking up into the keys */ keys: spot(-3.4, 170.3, 38), sea: spot(MID, SOUTH - .95, 0), roof: spot(-6.3, 196.4, 162, ROOF.y), 'roof-chest': spot(-7.1, 181.8, 90, ROOF.y), 'find 1': spot(6.9, 192.7, -90), 'find 2': spot(-5, 230.4, 90) },
};

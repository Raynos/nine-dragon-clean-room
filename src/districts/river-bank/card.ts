// D10, Riverside: the river's eastern bank, from the southern bridge to the back of the Foundry. (The ten lines of the district are in ../riverside.)
import type { Mark } from '../../../pages/one/types';
import type { Card } from '../../zone/city/district';
import { OUT } from '../riverside/where';
import { DOOR, FLOOR, STEPS, Y } from './plan';

const spot = (x: number, z: number, facing: number): Mark => ({ at: { x, y: Y + .05, z }, facing: facing * Math.PI / 180 });
export const card: Card = {
  id: 'river-bank', partOf: 'riverside', number: 10, name: 'Riverside', open: true,
  stops: {},
  box: { min: { x: -74, y: Y - 1.5, z: OUT.at.z }, max: { x: -38.5, y: Y + 8, z: 112.4 } }, floor: FLOOR,
  walk: [{ min: { x: -74, y: Y - 1.5, z: OUT.at.z - .2 }, max: { x: -38.5, y: Y + 8, z: 78 } }, { min: { x: -56, y: Y - 1.5, z: 77 }, max: { x: -38.5, y: Y + 8, z: 112.4 } }],
  ways: [{ at: { ...OUT.at }, facing: Math.PI, wide: OUT.wide, high: OUT.high, over: 3, to: 'riverside' }, { at: { x: DOOR.x, y: DOOR.deck, z: DOOR.z }, facing: STEPS.turn - Math.PI, wide: 4, high: 3.6, to: 'foundry' }],
  // the city's blank sign boxes over the water and on the far bank
  unpainted: [/* the white slats the city's river falls with: ours falls in their place (fall.ts) */ { min: { x: -88, y: 36, z: 11.5 }, max: { x: -72.5, y: 38, z: 12.8 } }, { min: { x: -86, y: 62, z: -44 }, max: { x: -66, y: 74, z: 11 } }, /* and the hall's lit windows behind the piers over there: blank sheets 16 m high */ { min: { x: -104, y: 73.4, z: -20 }, max: { x: -95, y: 74.4, z: 10.6 } }],
  spots: { rise: spot(-43.4, -67, 0), north: spot(-43.8, -64, 0), middle: spot(-49.9, -4, 0), fall: spot(-67.6, 9.4, -120), deck: spot(-55, 47, 0), gap: spot(-51.6, 80, 0), south: spot(-43.4, 104, 180) },
};

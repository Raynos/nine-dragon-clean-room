// D11, The Foundry: the slag road, from the brass lift's foot to the first street (W8). (The ten lines of the district are in ../foundry.)
// What is true only here: the ground is warm. It is made of what the furnace could not use.
import type { Mark } from '../../../pages/one/types';
import type { Card } from '../../zone/city/district';
import { LIFT, STREET, Y } from './where';

const spot = (x: number, z: number, facing: number): Mark => ({ at: { x, y: Y + .05, z }, facing: facing * Math.PI / 180 });
export const card: Card = {
  id: 'slag-road', partOf: 'foundry', number: 11, name: 'The Foundry', open: true, stops: {},
  box: { min: { x: -178, y: Y - 2, z: 49 }, max: { x: -78, y: Y + 9, z: 104 } },
  walk: [/* the coke store */ { min: { x: -109.6, y: Y - 1, z: 49.6 }, max: { x: -100, y: Y + 8, z: 73 } }, { min: { x: -178, y: Y - 1, z: 89 }, max: { x: -145, y: Y + 8, z: 104 } }, { min: { x: -153, y: Y - 1, z: 72 }, max: { x: -144, y: Y + 8, z: 92 } }, { min: { x: -150, y: Y - 1, z: 72 }, max: { x: -92, y: Y + 8, z: 78 } }, { min: { x: -99, y: Y - 1, z: 72 }, max: { x: -80, y: Y + 9, z: 90 } }, { min: { x: -99, y: Y - 1, z: 88 }, max: { x: -80, y: Y + 9, z: 104 } }],
  ways: [{ at: { x: LIFT.x, y: Y, z: LIFT.z }, facing: -Math.PI / 2, wide: 2.2, high: 3, to: 'temple-yard' }, { at: { x: STREET.x, y: Y + 1, z: STREET.z }, facing: STREET.turn * Math.PI / 180, wide: 4, high: 3.6, to: 'foundry' }, { at: { x: -166, y: Y, z: 103.8 }, facing: 0, wide: 8, high: 3.6, over: 6, to: 'foundry-homes' }, { at: { x: -121.6, y: Y, z: 72 }, facing: Math.PI, wide: 4.6, high: 3.4, to: 'casting-floor' }, { at: { x: -145.4, y: Y, z: 80 }, facing: Math.PI / 2, wide: 3, high: 3.4, to: 'pot-line' }, { at: { x: -94.8, y: Y, z: 88.1 }, facing: -73 * Math.PI / 180, wide: 2.2, high: 3.4, to: 'pot-line' }, { at: { x: -146.1, y: Y, z: 95.8 }, facing: 37 * Math.PI / 180, wide: 5, high: 3.6, to: 'scrap-yard' }],
  spots: { /** where he gets up after he was beaten */ rise: spot(-168.6, 99, 90), view: spot(-159.6, 97.4, -96), 'find 1': spot(-151.6, 80, 180), 'find 2': spot(-172.4, 102.8, 90), 'find 3': spot(-108.4, 50.2, 40) },
};

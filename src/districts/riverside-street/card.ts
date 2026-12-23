// Lady Sung's street: Riverside's second part (D10), in a folder of its own, so that a phone holds only the part he is in. The card of the whole is in ../riverside.
//
//   Shape      a short street on a terrace, gaming houses on one side, hers on the other, the river at its end; round the corner the winding gate, and behind that the public stair, 46 m down to the quay
//   Light      gold paper windows, strings of lanterns from eave to eave, and below them the dark gorge
//   Only here  whoever sits at these tables has a packed bag beside him
import type { Mark } from '../../../pages/one/types';
import type { Card } from '../../zone/city/district';
import { QUAY, ROAD, WAY, gate, on, type V2 } from './where';

const mark = ([x, z]: V2, degrees: number): Mark => ({ at: { x, y: ROAD + 0.05, z }, facing: degrees * Math.PI / 180 });
export const card: Card = {
  open: true, id: 'riverside-street', partOf: 'riverside', number: 10, name: 'Riverside', stops: {},
  // (with the long stair from the gate down to the quay, and the lane from its foot)
  box: { min: { x: -101.4, y: 63, z: -48 }, max: { x: -70, y: 121, z: -10 } },
  walk: [{ min: { x: -101.4, y: 109, z: -38 }, max: { x: -80.5, y: 121, z: -10 } }, { min: { x: -94, y: 63, z: -38 }, max: { x: -82.5, y: 112, z: -30 } }, { min: { x: -88, y: 63, z: -48 }, max: { x: -70, y: 70, z: -32 } }],
  // over the slab to Temple Street's shelf (../temple-street/ledge.ts)
  ways: [{ at: { x: -100.5, y: ROAD, z: -20.6 }, facing: -121 * Math.PI / 180, wide: 2.6, high: 3.2, over: 3, to: 'temple-street' }],
  // and at the foot of the stair the lane runs on into the quay's yard
  joins: [{ at: { x: -78.6, y: QUAY, z: -45.4 }, to: 'riverside' }],
  // (no leap is meant here: a railing over a hut's roof right under the terrace, 1.7 m of room and no way in from anywhere)
  leaps: [{ min: { x: -86.6, y: 107.4, z: -27 }, max: { x: -84.6, y: 109.4, z: -24.8 } }],
  // the green house on the stair's roof, and the low walls beside it: hers stands before them
  covers: [{ min: { x: -97, y: 109.8, z: -31 }, max: { x: -88.2, y: 116.2, z: -22.6 } }],
  unpainted: [{ min: { x: -101.4, y: 109.9, z: -38 }, max: { x: -80.5, y: 121, z: -10 } }, /* the stall on the lane */ { min: { x: -88.4, y: 63.9, z: -45 }, max: { x: -70, y: 67.4, z: -30.4 } }],
  spots: { street: mark(WAY[0]!, 69.5), house: mark(on(-1.1, -3.4), 159.5), tables: mark(on(1.5, 0.2), 69.5), rail: mark(on(5.8, 0), 69.5), gate: mark(gate(0.2, 2), 75.5 + 180), below: { at: { x: -83.5, y: QUAY + 0.05, z: -36.5 }, facing: 2.4 } },
};

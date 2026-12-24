// D22, Goodnight Bridge: its eastern end and the way down from it to the Four Towers. (The card of the whole is in ../goodnight-bridge.)
//
//   Shape      seven homes, then nothing on either side: a square of steel in the air. Below it, on the rock, a ball court between towers
//   Light      paper lanterns over the square, one floodlight for the court
//   Landmark   the lanterns, which one sees from the Four Towers and from the ring road
//   Only here  a pipe as thick as a man lies across the court. Nobody asked them. Now each half has its own team, and the stile over it is the grandstand
import type { Mark } from '../../../pages/one/types';
import type { Card } from '../../zone/city/district';
import { STANDS as KITES } from '../kite-fall/where';
import { DECK, EAST, MID, WEST, spot } from '../goodnight-bridge/where';
import { COURT, FROM, LOW, TO } from './where';

const RAD = Math.PI / 180, mark = (x: number, q: number, turn: number): Mark => { const [a, y, z] = spot(x, q, .05); return { at: { x: a, y, z }, facing: turn * RAD }; }, low = (x: number, z: number, turn: number, y: number = LOW): Mark => ({ at: { x, y: y + .05, z }, facing: turn * RAD });
export const card: Card = {
  id: 'goodnight-bridge-end', partOf: 'goodnight-bridge', number: 22, name: 'Goodnight Bridge',
  box: { min: { x: FROM, y: LOW - 2, z: -99 }, max: { x: 192, y: 362, z: -48 } },
  // the deck from the last piece on, and the rock round the court
  floor: [[FROM, -48], [176.3, -48], [176.3, -70.9], [192, -70.9], [192, -99], [156, -99], [156, -96], [131.4, -96], [131.4, -90], [150, -90], [150, -76], [FROM, -76]],
  walk: [{ min: { x: FROM, y: DECK - 1, z: MID - 10.2 }, max: { x: TO + .2, y: 360, z: MID + 10.2 } }, { min: { x: 169.8, y: LOW - .6, z: -80.4 }, max: { x: 191.4, y: DECK + 6, z: -71 } }, { min: { x: 158, y: LOW - .6, z: -98.9 }, max: { x: 192, y: 337, z: -71 } }, { min: { x: 132, y: LOW - .6, z: -98.9 }, max: { x: 160, y: 337, z: -91.2 } }],
  ways: [{ ...mark(FROM + .1, 0, WEST), wide: 20, high: 6.4, over: 8, to: 'goodnight-bridge-east' }, { at: { x: 136.6, y: LOW, z: -95.75 }, facing: Math.PI, wide: 6.6, high: 3, over: 4, to: 'four-towers' }],
  covers: [{ min: { x: 104, y: DECK - .1, z: -71.7 }, max: { x: 149.4, y: 355, z: -50 } }],
  unpainted: [{ min: { x: FROM, y: DECK - .3, z: -72 }, max: { x: TO, y: 357, z: -50 } },
    // the court: a kerb that lies across both its gaps, and the boards in the west, where the way goes out
    { min: { x: 158, y: 330.6, z: -98.8 }, max: { x: 170.6, y: 331, z: -77.8 } }, { min: { x: 169.4, y: 330.6, z: -92.2 }, max: { x: 182, y: 331, z: -71.2 } }, { min: { x: 164.4, y: 330.4, z: -98.8 }, max: { x: 170.4, y: 331.7, z: -88.6 } }, /* (short sticks that hang in the air over it) */ { min: { x: 161, y: 331.1, z: -97.5 }, max: { x: 182, y: 331.95, z: -73.5 } }, /* (a plank and bundles of pipe that shut the way round the stair's foot) */ { min: { x: 188.25, y: 329.9, z: -80.6 }, max: { x: 192.4, y: 331.5, z: -72.8 } }],
  joins: KITES ? [{ at: { x: 181.4, y: LOW, z: -70.6 }, to: 'kite-fall' }] : [],
  spots: { rise: mark(120, 0, EAST), lanterns: mark(161, 0, EAST), foot: low(186, -80.6, -110), court: low(173.6, -83.6, -120, COURT.y), gate: low(150.6, -94.4, -80) },
  open: true, stops: {},
};

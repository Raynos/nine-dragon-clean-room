// The east of Goodnight Bridge (D22), its second street, in a folder of its own, so that a phone holds only the part he is in. The card of the whole is in
// ../goodnight-bridge. SHUT until the whole way to the Four Towers holds: this deck up to x 176, the stair down, and the rink.
//
//   Shape      a street of homes out of the wind, 6 m wide, with slots through which one sees how high it is
//   Light      front rooms and small lamps; the blue of the screen fades from house to house
//   Landmark   the giant screen from its side: Shing, 23 m tall and as thin as a board
//   Only here  the neighbours have put out chairs to watch the show from the edge, where one cannot make out a thing
import type { Mark } from '../../../pages/one/types';
import type { Card } from '../../zone/city/district';
import { DECK, EAST, MID, SQUARE, WEST, spot } from '../goodnight-bridge/where';
import { FROM, SLOT, TO } from './where';

const RAD = Math.PI / 180, mark = (x: number, q: number, turn: number): Mark => { const [a, y, z] = spot(x, q, .05); return { at: { x: a, y, z }, facing: turn * RAD }; };
export const card: Card = {
  id: 'goodnight-bridge-east', partOf: 'goodnight-bridge', number: 22, name: 'Goodnight Bridge',
  box: { min: { x: FROM + .2, y: 336, z: -73 }, max: { x: TO, y: 362, z: -48 } },
  walk: [{ min: { x: FROM, y: DECK - 1, z: MID - 10.2 }, max: { x: TO, y: 360, z: MID + 10.2 } }],
  ways: [{ ...mark(FROM + .1, 0, WEST), wide: 20, high: 5.2, over: 8, to: 'goodnight-bridge' }, { ...mark(TO - .3, 0, EAST), wide: 20, high: 6.4, over: 8, to: 'goodnight-bridge-end' }],
  // the homes and the house over the street, drawn here anew. The deck stays the city's
  covers: [{ min: { x: 33.9, y: DECK - .1, z: -71.7 }, max: { x: 104.6, y: 355, z: -50 } }],
  unpainted: [{ min: { x: FROM, y: DECK - .3, z: -72 }, max: { x: TO, y: 357, z: -50 } }],
  // two bare beams over the street. (Measured by half their diagonal: with tighter boxes they are unseen and still solid)
  gone: [{ min: { x: 41.5, y: 344.2, z: -65.6 }, max: { x: 51, y: 345.2, z: -56.1 } }, { min: { x: 70.6, y: 347.2, z: -65.5 }, max: { x: 79.9, y: 348.2, z: -56.2 } }],
  spots: { rise: mark(37, 0, EAST), slot: mark((SLOT.x0 + SLOT.x1) / 2, 4, SQUARE), street: mark(84, 0, EAST) },
  stops: {},
};

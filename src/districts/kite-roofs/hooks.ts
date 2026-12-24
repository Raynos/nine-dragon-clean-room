// Irons on the Kite Roofs: from the street up to the roofs along it, from those to the two high ones, and from the net back to the street. None leads
// to the engine house: up there one goes with the wind. Data only, the city's metres.
import type { Hook } from '../../zone/hooks';
import { PERCH } from './ridge';
import { HALF, STREET, houseOf, middle } from './where';

const EAST = 90, SOUTH = 0, OUT = .5, OVER = 1.35;
/** over a roof's western edge, `along` metres from its middle */
function west(id: string, along = 0): Hook { const h = houseOf(id); return { id, at: [h.x - h.hx - OUT, h.top + OVER, h.z + along], turn: EAST, floor: h.top, in: OUT + .9 }; }
/** out of the net, over the street's edge */
const lip = (z: number): Hook => ({ id: `lip${Math.round(-z)}`, at: [middle(z) - HALF - OUT, STREET + OVER, z], turn: EAST, floor: STREET, in: OUT + 1 });
export const hooks: readonly Hook[] = [west('w1', -1), west('w2'), west('w3', .6), west('w4', 1.4), west('w5'), west('w6'), west('b1'),
  // (on to the last roof in the footbridge's line, a step before its lower end and facing up it: beside it he ran down along the railing's outside)
  { id: 'e3', at: [199.9, houseOf('e3').top + OVER, houseOf('e3').z - houseOf('e3').hz - OUT], turn: -24, floor: houseOf('e3').top, in: 2.85, faces: -147.7, /* (over the rope on the roof's edge) */ clears: 1.4 }, lip(-172), lip(-147), lip(-123.6),
  // up on the board on the ridge's last post, and nowhere further
  { id: 'last-post', at: [PERCH.x, PERCH.y + .7, PERCH.z], turn: SOUTH, floor: PERCH.y, in: 0 }];

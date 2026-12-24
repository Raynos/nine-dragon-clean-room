// D10, Riverside: the sailmakers' yard behind the round tower, east of the washers' bank. (The ten lines of the district are in ../riverside. A folder of its own, so that a phone holds only the part he is in.)
// What is true only here: junk sails as high as a house glow over the yard, and he hoists the largest himself.
import type { Mark } from '../../../pages/one/types';
import type { Card } from '../../zone/city/district';
import { WINCH, Y } from './where';

const spot = (x: number, z: number, facing: number): Mark => ({ at: { x, y: Y + .05, z }, facing: facing * Math.PI / 180 });
const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => ({ min: { x: x0, y: y0, z: z0 }, max: { x: x1, y: y1, z: z1 } });
const w = WINCH.turn * Math.PI / 180;
export const card: Card = {
  open: true, id: 'sail-yard', partOf: 'riverside', number: 10, name: 'Riverside', stops: { stop: 'Sail Yard' },
  box: box(-25.4, 30.6, 62.5, 90, -191.8, -162.4),
  // (the washers' house and their paving lie in its corner)
  floor: [[-25.4, -179.8], [-21.8, -179.8], [-21.8, -191.8], [30.6, -191.8], [30.6, -162.4], [-25.4, -162.4]],
  // what the city had painted on the bare earth (and nothing in the round tower, whose foot is a corner of this)
  unpainted: [box(-25.4, 30.6, Y - .13, Y + 3.9, -191.8, -171.6), box(-25.4, -16.2, Y - .13, Y + 3.9, -171.6, -164), box(16.2, 30.6, Y - .13, Y + 3.9, -171.6, -162.4)],
  joins: [{ at: { x: -25.4, y: Y, z: -173.6 }, to: 'wash-steps' }],
  spots: { stop: spot(-20.8, -176, 90), /** where he gets up after he was beaten */ rise: spot(-17.4, -178.2, 90), winch: spot(WINCH.x - Math.sin(w) * .9, WINCH.z - Math.cos(w) * .9, WINCH.turn), sewn: spot(-11.6, -177.8, 0), camp: spot(23.6, -174.8, -90), 'find 1': spot(-18.6, -188.2, 180), 'find 2': spot(25.4, -164.2, 0), 'find 3': spot(3.6, -187, 180) },
};

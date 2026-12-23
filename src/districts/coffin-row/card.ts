// D8, Coffin Row, levels 7 to 9: homes the size of a bed, stacked on plank roads before a cliff, and a whole life behind each curtain.
//
//   Shape      thin plank roads on pegs, 4.6 m wide, one over the other; the rock on one side, the gorge on the other
//   Moving     up through people's homes: in by one curtain, past somebody's supper, out by another on to the next road. The stair in the rock is the plain way
//   Light      one small lamp to a home, hundreds of them; behind the curtains it is warm
//   Landmark   three homes open like drawers over the gorge, one above the other
//   Trade      beds by the shift, tea, mending, whatever fits on a shelf
//   Runs it    Chow, warden of nine hundred bunks, 55, with two bed-irons
//   People     whoever works nights sleeps by day; so somebody is always asleep, and somebody always minds
//   Only here  everybody he climbs over has something to say about it
//
// Shut (no `open`) until its first street is dressed.
import type { Card } from '../../zone/city/district';
import { LOWER, out, TURN, UPPER } from './where';

const spot = (x: number, y: number, z: number, facing = 0): { at: { x: number; y: number; z: number }; facing: number } => ({ at: out(x, y + .05, z), facing: TURN + facing });
export const card: Card = {
  id: 'coffin-row', number: 8, name: 'Coffin Row',
  box: { min: { x: -108, y: LOWER - 3, z: -126 }, max: { x: -78, y: UPPER + 8, z: -48 } },
  // the two plain homes of the lower road in the bay of the climb: his own way goes through there
  gone: [{ min: { x: -91.5, y: LOWER - .2, z: -95.6 }, max: { x: -83, y: LOWER + 3.4, z: -87.9 } }],
  // the upper road's railing before the climb, and the lantern of the lower one: drawn anew, with a gap where he comes up
  unpainted: [{ min: { x: -85.2, y: UPPER - .1, z: -94 }, max: { x: -83.6, y: UPPER + 1.3, z: -89.4 } }],
  spots: { foot: spot(4.2, 0, 4.2, -Math.PI / 2), climb: spot(.5, 0, 4.2, Math.PI), top: spot(-1, UPPER - LOWER, 3.7, 0), stop: spot(8, UPPER - LOWER, 3.6, -Math.PI / 2) },
};

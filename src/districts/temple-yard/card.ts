// D9, Temple Street: the brass yard at its southern end (W8), and the lift from there down to the Foundry. (The ten lines of the district are in ../temple-street.)
// What is true only here: the brass that the dead leave behind goes down by this lift to be melted, handles and bed knobs, and comes up again as little bells.
import type { Mark } from '../../../pages/one/types';
import type { Card } from '../../zone/city/district';
import { FOOT, HEAD, LOW, TAKERS, Y } from './where';

const spot = (x: number, z: number, facing: number): Mark => ({ at: { x, y: Y + .05, z }, facing: facing * Math.PI / 180 });
const part = (x0: number, x1: number, z0: number, z1: number) => ({ min: { x: x0, y: Y - 1.6, z: z0 }, max: { x: x1, y: Y + 9, z: z1 } });
export const card: Card = {
  id: 'temple-yard', partOf: 'temple-street', number: 9, name: 'Temple Street', open: true, stops: {},
  box: { min: { x: -186, y: Y - 2, z: 44 }, max: { x: -136, y: Y + 9, z: 98.4 } },
  // (Temple Street's box lies over its northern end; the lift's foot is ../slag-road's)
  floor: [[-154.6, 44.6], [-147.4, 46.4], [-136.6, 58.3], [-165.4, 98], [-173, 97.4], [-176.8, 97.4], [-183, 96], [-185.4, 94.4], [-176, 74], [-161.6, 59.6]],
  // (the lane and the yard lie across the city's axes: in slices. The last is the lift, all the way)
  walk: [part(-156.4, -136.4, 44, 58), part(-166, -136.4, 56, 68), part(-177, -143, 66, 78), part(-182, -150, 76, 88), part(-186, -156, 86, 98.4), { min: { x: FOOT.x - 2.2, y: LOW - 1, z: FOOT.z - 2.2 }, max: { x: FOOT.x + 5, y: Y + 6, z: FOOT.z + 2.2 } }],
  ways: [{ at: { x: -150.75, y: Y, z: 44.7 }, facing: 147 * Math.PI / 180, wide: 4.4, high: 4.4, over: 5, to: 'temple-street' }, { at: { x: FOOT.x + 4.4, y: LOW - .08, z: FOOT.z }, facing: Math.PI / 2, wide: 5, high: 3.4, over: 4, to: 'slag-road' }], rides: [[HEAD, FOOT]],
  spots: { /** where he gets up after he was beaten */ rise: spot(-153.4, 51.6, -36), lift: spot(-174.8, 89.6, 0), takers: spot(TAKERS.x, TAKERS.z, -37), view: spot(-138.6, 58.9, 70), 'find 1': spot(-149.6, 52.2, 60), 'find 2': spot(-183.2, 93.6, 180), 'find 3': spot(-142.9, 60.6, -90), back: spot(-164.8, 86.6, 146) },
};

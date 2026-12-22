// D3, Kitchen Line, the Rail King's district (levels 1 to 3). In the city it is the west bowl under the railway: x -190 to -100, z -48 to 107.
//
//   Shape       a comb: thin blocks stand end-on to the valley, and the rails lie across their tops
//   Moving      along the comb's back, under the trestle; between its teeth from landing to landing; up to the rails by the kitchens' stairs
//   Light       stove light and steam under a high red trestle; the landmark is the gate, a block one walks under, with the trestle over it
//   Trade       cooking: for the street, for the station, and by the bowl up to a train that has stopped
//   Runs it     the Rail King: one great swing, and its far side is safe; the trains bring him, the platforms are his ring
//   No power    the train stands between two blocks, people lay planks to it, and only the stoves are still lit
//   Only here   hand a bowl up to a stopped train before it goes on
//   After him   the train stops here again by the clock, and there are tables on the platform
//
// Mission 2 ends in this district: the terminus with its clock at twenty to seven, and the flats whose kitchens touch the track.
import type { Mark } from '../../../pages/one/types';
import type { Card } from '../../zone/city/district';

/** the paving, in the city's metres */
export const FOOT = 250.12;
const spot = (x: number, z: number, facing: number): Mark => ({ at: { x, y: FOOT + 0.04, z }, facing });
export const card: Card = {
  id: 'kitchen-line', number: 3, name: 'Kitchen Line',
  box: { min: { x: -200, y: 248, z: -40 }, max: { x: -150, y: 290, z: 28 } },
  // the city's plain blocks and what it hangs on them: all four are built anew here, side by side, and so is the gate's middle
  covers: [
    { min: { x: -166, y: 249, z: -22 }, max: { x: -150, y: 276, z: -2 } }, { min: { x: -178, y: 249, z: -22 }, max: { x: -160, y: 276, z: -2 } }, { min: { x: -177.2, y: 249, z: 1 }, max: { x: -160, y: 276, z: 20 } },
    { min: { x: -199, y: 250.2, z: -18.9 }, max: { x: -181, y: 294, z: -2 } }, { min: { x: -199, y: 250.2, z: 1 }, max: { x: -181, y: 294, z: 20 } },
    // the great arcade behind the cooks' yard, and the pier by the gate (bodies.json holds what was in these two)
    { min: { x: -204, y: 249.95, z: -50 }, max: { x: -173.4, y: 300, z: -14 } }, { min: { x: -182.4, y: 247, z: -11.7 }, max: { x: -175.6, y: 270, z: -4.9 } },
  ],
  spots: {
    start: spot(-160, -28.5, -0.48), gate: spot(-168.6, -12, -0.42), square: spot(-176, 1.5, -0.4), south: spot(-186, 24, 2.7),
    /** ways in: from West Market along the cliff, and from the south arm */ 'from the market': spot(-146, -40, -1.1), 'from the arm': spot(-192, 39, 2.8),
    food: spot(-176.8, 7, -1.57), shop: spot(-175, 12, 1.57), giver: spot(-183.6, 2, 1.2), camp: spot(-171, -27, 1.1), rare: spot(-197, 0, 1.57), view: spot(-158.5, -26, 2.1),
  },
};

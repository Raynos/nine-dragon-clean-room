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
import { FOOT as UP } from '../cliff-stair/where';

/** the paving, in the city's metres */
export const FOOT = 250.12;
const roof = (x: number, z: number, facing: number): Mark => ({ at: { x, y: 269.46, z }, facing });
const spot = (x: number, z: number, facing: number): Mark => ({ at: { x, y: FOOT + 0.04, z }, facing });
export const card: Card = {
  // past the kitchens and on under the railway, to the row nobody cooks on
  climb: { name: 'under the rails', sign: { at: [-173.18, 262.9, -13], turn: -90 }, from: [-181, FOOT, -11.9], steps: [{ line: 'gate-ledge' }, { line: 'to-the-roofs' }, { goes: [-171.5, 269.45, -6.2] }, { line: 'across-south' }, { goes: [-165, 269.45, 16] }], view: 'roofs', prize: 'south-roof' },
  open: true, id: 'kitchen-line', number: 3, name: 'Kitchen Line',
  box: { min: { x: -200, y: 248, z: -71 }, max: { x: -136, y: 290, z: 28 } },
  // the street with its roofs, from the cliff's edge in the north to the long tables
  walk: [{ min: { x: -198, y: 247, z: -52 }, max: { x: -137, y: 284, z: 23.8 } }, { min: { x: -162, y: 247, z: -70 }, max: { x: -137, y: 284, z: -52 } }], /* the plain city's signs and awnings over the passage by the noodle shops, at the height of his head: not drawn, and he ran into them */ unpainted: [{ min: { x: -175.7, y: 250.2, z: 4.6 }, max: { x: -173, y: 257, z: 17 } }, /* and its shacks on the two low roofs, where the kitchens and the tank are: whoever climbed up there stood before nothing and got no further */ { min: { x: -173.3, y: 269.3, z: -17 }, max: { x: -162.9, y: 275.8, z: -6.1 } }, { min: { x: -173.3, y: 269.3, z: 6.4 }, max: { x: -162.9, y: 274.4, z: 15.9 } }, /* and its bays at the southern block's side, from 2 m up */ { min: { x: -163.9, y: 252, z: 8 }, max: { x: -160.2, y: 264, z: 15.8 } }], stops: { stop: 'Kitchen Line' },
  // two of the city's plain trains that stood on the line for ever, six blocks on the rails: the one that goes drove through them (rides/city-train.ts)
  gone: [{ min: { x: -30.5, y: 278.1, z: -3 }, max: { x: 38.5, y: 283, z: 1.6 } }, { min: { x: 137.5, y: 278.1, z: -3 }, max: { x: 185.3, y: 283, z: 1.6 } }],
  // the city's plain blocks and what it hangs on them: all four are built anew here, side by side, and so is the gate's middle
  covers: [
    { min: { x: -166, y: 249, z: -22 }, max: { x: -150, y: 276, z: -2 } }, { min: { x: -178, y: 249, z: -22 }, max: { x: -160, y: 276, z: -2 } }, { min: { x: -177.2, y: 249, z: 1 }, max: { x: -160, y: 276, z: 20 } },
    { min: { x: -199, y: 250.2, z: -18.9 }, max: { x: -181, y: 294, z: -2 } }, { min: { x: -199, y: 250.2, z: 1 }, max: { x: -181, y: 294, z: 20 } },
    // the great arcade behind the cooks' yard, and the pier by the gate (bodies.json holds what was in these and in the next two)
    { min: { x: -204, y: 249.95, z: -50 }, max: { x: -173.4, y: 300, z: -14 } }, { min: { x: -182.4, y: 247, z: -11.7 }, max: { x: -175.6, y: 270, z: -4.9 } },
    // and the tall house and the high trestle's legs at the northern end
    { min: { x: -178, y: 249.95, z: -64 }, max: { x: -160.5, y: 342, z: -38 } }, { min: { x: -160.5, y: 249.6, z: -78 }, max: { x: -131, y: 336.5, z: -44 } },
    // what one sees past the railing and over the shutters there: the head of the stair to the coffin homes, and the road north along the cliff
    { min: { x: -140.4, y: 232.4, z: -50 }, max: { x: -119, y: 252, z: -29 } }, { min: { x: -145.6, y: 249.1, z: -104 }, max: { x: -96, y: 250.2, z: -53 } },
  ],
  ways: [
    // (north along the cliff, down to the coffin homes by the stair at the edge, and south to the long tables)
    { at: { x: -135.4, y: FOOT, z: -61.2 }, facing: 2.3, wide: 9, high: 5, over: 4, /* (no district's name: the road runs on at this height, and the Hanging Village hangs 83 m over it) */ to: 'cliff-road' }, { at: { x: -137.8, y: FOOT, z: -42.4 }, facing: 0.79, wide: 7, high: 4, /* (no district's name: the way down is a stub, and stays shut when Coffin Row opens) */ to: 'coffin-stair' }, /* behind the camp at the tap, from the cliff's house to the railing at the notch */ { at: { x: -185.4, y: FOOT, z: 24 }, facing: 0, wide: 12.2, high: 5, over: 4, to: 'kitchen-line-arm' },
    // the public stair up the cliff to the Hanging Village
    { at: { x: UP.x, y: UP.y, z: UP.z }, facing: UP.facing - Math.PI, wide: UP.wide, high: 2.6, over: 3, to: 'cliff-stair' },
  ],
  spots: {
    start: spot(-160, -28.5, -0.48), /** the terminus' street door, where mission 2 lets him out, and the travel stop before it */ station: spot(-194.8, -0.7, 1.57), /* (he looks down the street of kitchens, not back at the station) */ stop: spot(-192.6, -2.6, 1.57), /** where he gets up after he was beaten: by the ticket office */ rise: spot(-190.6, -3.9, 1.3), gate: spot(-168.6, -12, -0.42), square: spot(-176, 1.5, -0.4), south: spot(-185, 21.4, 2.7),
    /** ways in: along the cliff from the north, and from the long tables */ 'from the north': spot(-142.6, -47.5, -0.56), 'from the tables': spot(-187.4, 21.6, 2.8),
    food: spot(-174.6, 6, 1.57), shop: spot(-175, 12, 1.57), giver: spot(-183.6, 2, 1.2), /** where the lane bends to the long tables: 6 x 5 m of free floor */ camp: spot(-183, 16.8, 2.7), /** at the northern end, under the high trestle: 7 x 6 m */ elite: spot(-145, -38.7, -0.86), /** the same place by his name, and where he walks off to: behind the low houses */ conductor: spot(-145, -38.7, -0.86), 'conductor-out': spot(-153, -48, -1.3), /** two or three who walk from the yard to the square and back */ patrol: spot(-161, -26, -0.44), rare: spot(-190.5, 2.4, 1.57),
    view: spot(-158.5, -26, 2.1), /** the kitchens on the roofs, under the rails, and the lift for bowls */ roof: roof(-165.4, -9, 0), lift: roof(-165.6, -7, 0),
    /** before the noodle row's northern wall, well away from the gangs; the middle of the free half of the roof over the gate, the one he comes to first by the iron; and the foot of the station's steps */
    'noodle-wall': spot(-168.8, 3.9, 3.14), 'gate-roof': roof(-168.4, -15.2, 0), 'station-foot': spot(-194.4, 3.4, 1.57),
    /** six places for something hidden: behind the roof's cistern, on the row's roof, under the high trestle, behind the last cook, in the lane by the station, at the gate's foot */
    'find 1': roof(-172, -8, 1.2), 'find 2': roof(-165.6, 14.6, 3.1), 'find 3': spot(-153, -51.6, 0.5), 'find 4': spot(-175.1, -36.2, 0.9), 'find 5': spot(-188.2, -4.8, 0), 'find 6': spot(-161.9, -6.9, -1.2),
  },
};

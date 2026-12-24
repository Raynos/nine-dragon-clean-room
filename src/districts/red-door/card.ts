// D4, Red Door, Kang's district, levels 1 to 3: a terrace on the rock's edge with a theatre on it, and one stair tower up to its door.
//
//   Shape      five decks in a row, 42 m, with the rock behind and nothing before them; a stair tower goes 68 m down from their north end
//   Moving     round the tower, landing by landing, over its roof and along the terrace; or behind the houses, through the kitchens' lane
//   Light      warm bulbs and one red front. Below the railing it is blue and far
//   Landmark   the theatre's great name, eight metres over its door: one steers by it from across the gorge
//   Trade      evenings: tickets, costumes, paper lamps, noodles before the show
//   Runs it    Kang, until mission 6. He stands on the uppermost step and doesn't move
//   People     neighbours who share one kitchen lane, players in half a costume, whoever waits for the door to open
//   Trouble    a gang that takes toll on the landing
//   Only here  a door that is hung anew, a house that comes down, and a street that goes on living at its foot
//   Sound      an erhu that practises behind a wall, plates in the lane, rain on tin
//
import type { Box, Card, Way } from '../../zone/city/district';
import { inLane, spot } from '../../look/street/where';
import covers from './covers.json';
import { at, IN, lane, NORTH, OUT, SOUTH, strip } from './frame';
import { after } from './m6';
import { OPEN } from './open';
import { TAILOR_SPOTS } from './trade';
import { ROOF_PAINTED, ROOF_SPOTS, ROOF_WALK } from './roof-homes';

/** a way out that is shut: across the terrace's own frame, like everything here */
const way = (s: number, q: number, facing: number, wide: number): Way => { const [x, y, z] = spot(s, q); return { at: { x, y, z }, facing, wide, high: 3.4, over: 8.6, to: 'red-door-behind' }; };
/** from one point of the frame to another */
const from = (s0: number, q0: number, s1: number, q1: number): number => { const a = spot(s0, q0), b = spot(s1, q1); return Math.atan2(b[0] - a[0], b[2] - a[2]); }, NORTH_EAST = from(-26.7, -6.7, -25, -14.5), LANE_END = from(-22.2, -22.8, -33.7, -25.2), /* (the first flight, from its uppermost step) */ DOWN = from(-26.6, 7.6, -25.6, 2.5);
const WALK: readonly Box[] = [...strip(spot, -11, 32, .3, 9.5), /* the theatre's hall, while its door is open (doorway.ts) */ ...strip(spot, 14.7, 22.6, -10.6, .5), /* the wide place at the rail */ ...strip(spot, 23.6, 31.6, 8.4, 11.4), ...strip(spot, 32, 43, 4.8, 8), ...strip(spot, -23, -11, -3, 11), ...strip(spot, -30, -14, 8, 14), ...strip(spot, -29, -21, -7.2, 8), /* the passage beside the theatre to the lane, and the gap at its other side */ ...strip(spot, -8.5, 0, -18.5, 0.5), ...strip(spot, 23, 29, -6.5, 5), ...strip(inLane, -6, 30, 0, 3), /* on the canopy over the door, and on the small house's roof (hooks.ts) */ ...strip(spot, 13.5, 20.5, 0, 3, 4, 203), ...strip(spot, -19.5, -14.5, 0, 8.5, 4, 203), /* the homes on the roof beside the theatre, 31 m up */ ...ROOF_WALK];
const SPOTS = {
    /** where he gets up, and where he comes in */ rise: at(13.4, 4.6, IN), /** before the house over the stair street */ stair: at(18.6, 6.7, IN), /** at the south steps, where mission 3 begins */ foot: at(27.6, 6.6, NORTH),
    /** before the theatre's steps */ door: at(16.3, 4.4, IN), /** where one stops and looks: the gorge, the railway, the far wall */ /* (its telescope not behind the stop: there it stood before the lens of whoever arrived) */ view: at(28.7, 10.9, OUT), /** he eats here: before the cart, and the cook behind it (src/zone/open/food.ts) */ noodles: at(10.4, 5.2, OUT), 'noodles-keeper': at(10.4, 7.72, IN),
    /** the travel stop, inside the rail, with the theatre's front before him */ stop: at(23, 7.6, (IN + NORTH) / 2),
    south: at(31, 6.5, NORTH), north: at(-6.6, 3, SOUTH), camp: at(1.5, 4.4, SOUTH), /** before the side door, the stair up to the rooms over the theatre; and where one comes out of it */ side: at(21.2, 2.2, OUT), rooms: at(21.2, 2, OUT), lane: lane(10.1, 1.2, NORTH), shop: lane(17.1, 1.4, SOUTH),
    /** the stair up to the homes on the roof: its door in the passage, and where one comes out above */ ...ROOF_SPOTS, /** the theatre's tailor, before the tall house */ ...TAILOR_SPOTS,
};
export const card: Card = {
  ...(OPEN ? { open: true as const } : {}),
  // from the terrace's northern end up on the small house before the stair tower
  climb: { name: 'the small house', sign: { at: spot(-14.95, 4.5, 4.75), turn: SOUTH * 180 / Math.PI }, from: spot(-9.5, 2.8), steps: [{ line: 'small-house' }], view: 'terrace-house', prize: 'terrace-roof' },
  walk: WALK,
  id: 'red-door', number: 4, name: 'Red Door', box: { min: { x: /* (the stair tower and its gang are in it: what lies outside is not offered to him) */ 126, y: 186, z: -10 }, max: { x: 190, y: 243, z: 74 } }, /* (over it, at 243.8, lies a hall of Station Road) */ /* (tools/zone/red-door.mjs) */ covers, unpainted: [...ROOF_PAINTED, /* two thin panes by the house at the arch, which nobody sees */ { min: { x: 45.2, y: 237.7, z: 170.2 }, max: { x: 45.7, y: 238.1, z: 171.5 } }],
  // what lies behind these is not dressed yet: the south steps' end, the tower's far side and the stair down inside it, the back of the neighbour's house from both sides, the slit behind the theatre
  ways: [{ ...way(42.2, 7.2, SOUTH, 6), to: 'swallow-walk' }, { ...way(-29.2, 10, NORTH, 7), to: 'mask-yard' }, { ...way(-26.7, 7.1, DOWN, 3.6), high: 2.6, over: 9.4, to: 'stair-below-red-door' }, way(-26.4, -7.4, NORTH_EAST, 4), { ...way(-32.5, -25.9, LANE_END, 8), to: 'stair-to-red-door' }, way(2, -16.2, SOUTH, 5.6)],
  spots: SPOTS, stops: { stop: 'Red Door' },
  after: after({ walk: WALK, spots: SPOTS }),
};

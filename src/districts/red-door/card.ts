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
// The stair street of mission 3 (src/one/m3) is this district's first free place, on its own. This is the same hill on the city's own floors.
import type { Box, Card, Way } from '../../zone/city/district';
import { ALONG, inLane, spot } from '../../look/street/where';
import covers from './covers.json';
import { OPEN } from './open';

const { u, out } = ALONG, OUT = Math.atan2(out[0], out[1]), IN = OUT + Math.PI, SOUTH = Math.atan2(u[0], u[1]), NORTH = SOUTH + Math.PI;
const at = (s: number, q: number, facing: number) => { const [x, y, z] = spot(s, q, 0.05); return { at: { x, y, z }, facing }; };
const lane = (s: number, q: number, facing: number) => { const [x, y, z] = inLane(s, q, 0.05); return { at: { x, y, z }, facing }; };
/** where he may be: along the terrace, the bridge and the steps, and in the lane, up to 6 m over the ground. In short boxes, because neither runs north */
const strip = (of: typeof spot, from: number, to: number, near: number, far: number, step = 4): Box[] => Array.from({ length: Math.ceil((to - from) / step) }, (_, i) => {
  const a = from + i * step, b = Math.min(to, a + step), c = [of(a, near), of(a, far), of(b, near), of(b, far)], x = c.map((p) => p[0]), z = c.map((p) => p[2]);
  return { min: { x: Math.min(...x), y: 191.2, z: Math.min(...z) }, max: { x: Math.max(...x), y: 198.2, z: Math.max(...z) } };
});
/** a way out that is shut: across the terrace's own frame, like everything here */
const way = (s: number, q: number, facing: number, wide: number): Way => { const [x, y, z] = spot(s, q); return { at: { x, y, z }, facing, wide, high: 3.4, to: 'red-door-behind' }; };
/** from one point of the frame to another */
const from = (s0: number, q0: number, s1: number, q1: number): number => { const a = spot(s0, q0), b = spot(s1, q1); return Math.atan2(b[0] - a[0], b[2] - a[2]); }, NORTH_EAST = from(-26.7, -6.7, -25, -14.5), LANE_END = from(-22.2, -22.8, -33.7, -25.2), /* (the first flight, from its uppermost step) */ DOWN = from(-26.6, 7.6, -25.6, 2.5);
export const card: Card = {
  ...(OPEN ? { open: true as const } : {}),
  walk: [...strip(spot, -11, 32, .3, 9.5), ...strip(spot, 32, 43, 4.8, 8), ...strip(spot, -23, -11, -3, 11), ...strip(spot, -30, -14, 8, 14), ...strip(spot, -29, -21, -7.2, 8), /* the passage beside the theatre to the lane, and the gap at its other side */ ...strip(spot, -8.5, 0, -18.5, 0.5), ...strip(spot, 23, 29, -6.5, 5), ...strip(inLane, -6, 30, 0, 3)],
  id: 'red-door', number: 4, name: 'Red Door', box: { min: { x: 138, y: 186, z: -10 }, max: { x: 190, y: 243, z: 74 } }, /* (over it, at 243.8, lies a hall of Station Road) */ /* (tools/zone/red-door.mjs) */ covers,
  // what lies behind these is not dressed yet: the south steps' end, the tower's far side and the stair down inside it, the back of the neighbour's house from both sides, the slit behind the theatre
  ways: [way(42.2, 7.2, SOUTH, 6), way(-29.2, 10, NORTH, 7), { ...way(-26.7, 7.1, DOWN, 3.6), high: 2.6 }, way(-26.4, -7.4, NORTH_EAST, 4), way(-32.5, -25.9, LANE_END, 8), way(2, -16.2, SOUTH, 5.6)],
  spots: {
    /** where he gets up, and where he comes in */ rise: at(13.4, 4.6, IN), /** before the house over the stair street */ stair: at(18.6, 6.7, IN), /** at the south steps, where mission 3 begins */ foot: at(27.6, 6.6, NORTH),
    /** before the theatre's steps */ door: at(16.3, 4.4, IN), /** where one stops and looks: the gorge, the railway, the far wall */ view: at(24.4, 9.6, OUT), /** he eats here: before the cart, and the cook behind it (src/zone/open/food.ts) */ noodles: at(10.4, 5.2, OUT), 'noodles-keeper': at(10.4, 7.72, IN),
    south: at(31, 6.5, NORTH), north: at(-6.6, 3, SOUTH), camp: at(1.5, 4.4, SOUTH), side: at(21.2, 2.2, OUT), lane: lane(10.1, 1.2, NORTH), shop: lane(17.1, 1.4, SOUTH),
  },
};

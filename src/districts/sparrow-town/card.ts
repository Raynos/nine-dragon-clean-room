// D17, Sparrow Town, levels 13 to 15: the steel gangs' streets on the east wall of the lower city, round the Drum.
//
//   Shape      a ladder. Thin streets one over another on the bare wall, thin towers before them.
//   Moving     along a beam. The street is a ledge, and what is being built goes on beyond its rail.
//   Light      nothing but work. Rivets fly orange from the forge to a tin cone, and by them one sees the street.
//   Landmark   the supper beam: seven in a row over the drop, on a beam across it, facing whoever arrives.
//   Trade      steel: rivets by the keg, rope, gloves, bolts.
//   Runs it    Szeto, who heats the rivets. Her gang built the New Tower, on the roof of the place where they live.
//   Without    since the riverside closed no lamp burns here, and nobody has locked it. The forges do.
//   Only here  one finds the bad rivet by its sound.
//   Sound      a hammer that goes along the beams, tap, tap, and stops when one sounds wrong.
import type { Card } from '../../zone/city/district';
import { CEILING, FLOOR, LONG, NORTH, OUT, ROCK, SOUTH, PLAIN, spot } from './where';
import states from './states.json';

const RAD = Math.PI / 180;
const mark = (s: number, q: number, turn: number, up = 0) => { const [x, y, z] = spot(s, q, up + 0.05); return { at: { x, y, z }, facing: turn * RAD }; };
export const card: Card = {
  id: 'sparrow-town', number: 17, name: 'Sparrow Town',
  // (down to the net under her gantry, and out to its far rail. The dark stair's box lies beside that: ../sparrow-town-below/card.ts)
  box: { min: { x: 178, y: FLOOR - 10, z: 186 }, max: { x: 206, y: CEILING + 1, z: 250 } }, covers: [PLAIN],
  // the street with its homes and the gantry under it: the box of the dark street below lies over the foot of the stair to her, and there the contract about her and its mark went out
  floor: [[-1, -14.5], [61, -14.5], [61, 13.5], [-1, 13.5]].map(([s, q]) => spot(s!, q!)).map(([x, , z]) => [x, z] as const),
  // (thin fronts of the plain city inside the bays: hidden, and he ran into them)
  unpainted: ([[197.55, 245.46], [197.33, 241.38], [196.67, 224.45], [198.78, 210.09], [198.76, 209.27], [199.51, 199.3], [198.39, 197.77], [195.84, 195.05]] as const).map(([x, z]) => ({ min: { x: x - .1, y: FLOOR + .3, z: z - .1 }, max: { x: x + .1, y: FLOOR + 2.5, z: z + .1 } })),
  // the same street, but its lamps are out from then on (shapes.ts)
  after: { mission: states.dark, card: {} },
  walk: [{ min: { x: 187.6, y: FLOOR - 1, z: 187.4 }, max: { x: 199.5, y: FLOOR + 7, z: 249 } }, { min: { x: 178.5, y: FLOOR - 10, z: 195 }, max: { x: 186, y: FLOOR - .5, z: 224 } }, /* the stair down to her gantry (way-down.ts) */ { min: { x: 185.5, y: FLOOR - 7, z: 189.4 }, max: { x: 188.8, y: FLOOR + 7, z: 201.5 } }],
  // the few steps up to the stair street at the north end; behind it the way to the Drowned Market's bridge
  ways: [{ ...mark(0.4, 1.6, NORTH), wide: 2.4, high: 3.2, to: 'sparrow-town-steps' }], open: true, stops: { stop: 'Sparrow Town' },
  spots: {
    stop: mark(3.4, 0.4, SOUTH), rise: mark(5, 0, SOUTH),
    // the bays, from the north: the rope and bolt shop, the soup, the spare forge, plates and kegs, hammocks, the table
    trader: mark(10.3, -2.1, ROCK), 'trader-keeper': mark(10.3, -4.3, OUT), noodles: mark(14.5, -2.1, ROCK), 'noodles-keeper': mark(14.5, -4.3, OUT), forge: mark(18.7, -2, ROCK), kegs: mark(22.9, -2, ROCK), hammocks: mark(27.1, -2, ROCK), table: mark(31.3, -2.4, ROCK),
    supper: mark(18, 1.6, OUT), round: mark(35, 1.6, SOUTH), board: mark(7.4, -1.9, ROCK), view: mark(1.6, -1.2, OUT),
    /** those who come for the steel */ strip: mark(47, 0, NORTH), end: mark(LONG - 1.6, -0.6, NORTH),
    /** her gantry under the street (szeto.ts has the same two): she by her forge, and where one comes in */ szeto: mark(30, 9.3, NORTH, -6), 'szeto-in': mark(16, 9.3, SOUTH, -6),
  },
};

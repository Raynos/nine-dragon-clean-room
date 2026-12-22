// Dragon Gate Square, D1. Its card, ten lines, so that no two districts are alike:
//   shape      one open deck, 62 m square, sky above it, an opening in its middle down to the market halls
//   moves      flat and wide: he runs round the opening; ways out by the gate, over three bridges and down the stair
//   light      last daylight on wet stone, red lanterns on lines from house to house
//   landmark   the temple with two roofs at its south end; the gate with its name at the north
//   trade      breakfast: tea, noodles, cakes, roast
//   runs it    nobody. It is home; the tea house is Auntie Seven's
//   only here  the ring where those he has beaten come and ask again (from mission 15 on)
//   sounds     cups, a bell, the halls below
//   danger     none: no camps, no head
//   next to    West Market below and south-west, Station Road, Kitchen Line
import type { Card } from '../../zone/city/district';
import { DECK, FLOOR, RING } from './plan';

/** `turn` in degrees: 0 looks south to the temple, 90 east */
const spot = (x: number, z: number, turn: number): { at: { x: number; y: number; z: number }; facing: number } => ({ at: { x, y: FLOOR + .05, z }, facing: turn * Math.PI / 180 });
export const card: Card = {
  id: 'dragon-gate', number: 1, name: 'Dragon Gate Square',
  box: { min: { x: DECK[0], y: FLOOR - 1, z: 73 }, max: { x: DECK[1], y: FLOOR + 24, z: DECK[3] } },
  // all that the city itself draws on the deck: its plain houses with the shelves, kiosks and lamps painted before them, the temple, the stair's rails
  covers: [{ min: { x: DECK[0] - 3, y: FLOOR - .03, z: DECK[2] - .4 }, max: { x: DECK[1] + 3, y: FLOOR + 34, z: DECK[3] + .6 } },
    // the lookout before the gate
    { min: { x: -11.8, y: 247.6, z: 73 }, max: { x: -6, y: 249.9, z: 83.1 } },
    // and in the opening: its ring of beams and its four columns, which opening.ts draws
    { min: { x: -14.1, y: 247.1, z: 102.4 }, max: { x: 16.1, y: 249.1, z: 125.6 } }, ...([[-9, 114], [11, 114], [1, 104], [1, 124]] as const).map(([x, z]) => ({ min: { x: x - .7, y: 225.9, z: z - .7 }, max: { x: x + .7, y: 250.1, z: z + .7 } }))],
  // start: where every new player first stands. The temple is in the middle, through the gap between two stalls, under the lanterns
  spots: { start: spot(-2.6, 88.6, 4), gate: spot(-9.05, 86, 0), ring: spot(RING[0], RING[1], 0), tea: spot(-11.8, 90.45, 0), incense: spot(1, 127.6, 0), noodles: spot(-18.15, 101.92, 270), tailor: spot(20.15, 136.31, 90), smith: spot(20.15, 130.27, 90), 'look down': spot(-9.8, 116.4, 90), stair: spot(12.6, 89, 90), 'south edge': spot(1, 144, 0),
    // who sells stands behind the counter, inside the shop's front (the house itself is solid there: nobody walks in)
    'tea-keeper': spot(-11.8, 92, 180), 'noodles-keeper': spot(-19.7, 101.92, 90), 'tailor-keeper': spot(21.7, 136.31, 270), 'smith-keeper': spot(21.7, 130.27, 270) },
};

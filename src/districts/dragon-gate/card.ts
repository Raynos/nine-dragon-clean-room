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

const spot = (x: number, z: number, facing: number): { at: { x: number; y: number; z: number }; facing: number } => ({ at: { x, y: FLOOR, z }, facing });
export const card: Card = {
  id: 'dragon-gate', number: 1, name: 'Dragon Gate Square',
  box: { min: { x: DECK[0], y: FLOOR - 1, z: 73 }, max: { x: DECK[1], y: FLOOR + 24, z: DECK[3] } },
  // all that the city itself draws on the deck: its plain houses with the shelves, kiosks and lamps painted before them, the temple, the stair's rails
  covers: [{ min: { x: DECK[0] - 3, y: FLOOR - .03, z: DECK[2] - .4 }, max: { x: DECK[1] + 3, y: FLOOR + 34, z: DECK[3] + .6 } }],
  spots: { gate: spot(-9.05, 86, 0), ring: spot(RING[0], RING[1], 0), tea: spot(-9.2, 94.4, 270), incense: spot(1, 127.6, 0), noodles: spot(-17.4, 98.6, 270), tailor: spot(-17.4, 116.6, 270), smith: spot(19, 129, 90), 'look down': spot(-9.8, 116.4, 90), stair: spot(12.6, 89, 90), 'south edge': spot(1, 144, 0) },
};

// The Night Market, D14: the halls under Dragon Gate Square. Its card, ten lines, so that no two districts are alike:
//   shape      a hall 19 m wide between two walls, 23 m high, open to the gorge in the north; three passages lead off it
//   moves      on foot, from stall to stall; nobody runs far here
//   light      no daylight: red and green tubes, warm lamps, lanterns, all of it twice on the wet floor
//   landmark   the great sign that fell on a stall, and the stair behind its grille
//   trade      noodles, tea, fish, fruit, cases and bags, kites, masks
//   runs it    Pui's fire watch, but not here: that is a place of its own behind a gate
//   only here  the heap he fell into, and Mrs Fong at her lamp post
//   sounds     frying, tubes humming, talk
//   danger     none in the halls: no camps
//   next to    Dragon Gate Square above
import { LIES } from '../../kit/wreck-hall';
import { SPOTS } from '../../night/spots';
import type { Box, Card } from '../../zone/city/district';
import states from './states.json';

const moved = Object.fromEntries(Object.entries(SPOTS).map(([name, { at, facing }]) => [name, { at: { x: at.x + LIES.x, y: at.y + LIES.y, z: at.z + LIES.z }, facing }]));
const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): Box => ({ min: { x: x0, y: y0, z: z0 }, max: { x: x1, y: y1, z: z1 } });
export const card: Card = {
  // The enemies' floors are felt with this card (src/zone/city/bake.ts): whoever changes `box`, `covers`, `gone` or `unpainted` has them felt again
  open: true, id: 'night-market', number: 14, name: 'Night Market',
  box: box(-21, 22, 224.5, 249.8, 82, 105),
  // the hall with its passages, and the stair in its open bay up to the square: its columns and beams stay the city's
  walk: [box(-21, 19.6, 225, 232, 82, 105), box(10.9, 21, 225, 250.6, 82.8, 94)],
  // (the first as far as behind the east wall, which is 1.2 m thick; the second is the row of pillars, which go up into the square's floor;
  // the fourth is the stair's well with the homes round it, the fifth the stair itself, whose rails stand up
  // over the deck, the last what juts into the light well under this floor)
  covers: [box(-30.6, 12.4, 224, 249.2, 82, 105), box(0.2, 1.8, 225.9, 249.99, 83, 105), box(10.9, 22, 224, 249.2, 94.2, 105), box(10.9, 30.6, 224, 249.2, 82, 95.6), box(10.9, 20.9, 225.9, 251.3, 85.5, 92.5), box(-10.6, 12.6, 205, 226.5, 102, 126)],
  // the plain stalls and shelves on this floor: ours stand elsewhere
  gone: [box(-8.5, 10.5, 225.98, 231, 82.6, 104.2), box(-21, -8.5, 225.98, 231, 87, 101), box(10.9, 20, 225.98, 231, 97, 101)],
  // (the last two: the shelves of the plain halls behind the closed ends of the passages)
  unpainted: [box(-21, 20, 225.98, 232, 82.6, 105), box(-28.4, -21, 225.98, 232, 82.6, 105), box(20, 27.2, 225.98, 232, 82.6, 95.6)],
  // From most of the square's deck one sees nothing of the hall, tried with the lens at 77 places: only in its north, where the deck ends, and by the
  // stair's hole. (A net lies over the square's opening. When that goes, this has to be looked at again.) On the roofs, higher up, it is drawn
  unseen: [box(-34, 36, 250.2, 253.4, 99, 158), box(-34, 4, 250.2, 253.4, 91.5, 103)],
  ways: [
    // (the square's card has the same door from its side)
    { at: { x: 13.6, y: 250, z: 90.7 }, facing: -Math.PI / 2, wide: 3.2, high: 3.4, to: 'dragon-gate' },
    // where the stair goes on down into The Well, whose card has the same way from its side
    { at: { x: 13.6, y: 226, z: 90.6 }, facing: Math.PI / 2, wide: 2.4, high: 3, to: 'the-well' },
  ],
  // (`rise`: where he gets up when he was beaten)
  spots: { ...moved, rise: moved.in }, stops: { stop: 'Night Market' },
  // (when all is over the great sign has gone up out of it)
  after: { mission: states.hung, card: {} },
};

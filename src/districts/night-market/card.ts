// The Night Market, D14: the halls under Dragon Gate Square. Its card, ten lines, so that no two districts are alike:
//   shape      one floor of 62 x 62 m, 21 m high, open to the gorge on three sides; in its middle a square under the opening of the square above
//   moves      on foot, from stall to stall; nobody runs far here
//   light      no daylight: red and green tubes, warm lamps, lanterns, all of it twice on the wet floor
//   landmark   the great sign that fell on a stall, and the stair behind its grille
//   trade      noodles, tea, fish, fruit, cases and bags, kites, masks
//   runs it    Pui's fire watch, but not here: that is a place of its own behind a gate
//   only here  the heap he fell into, and Mrs Fong at her lamp post
//   sounds     frying, tubes humming, talk
//   danger     none for whoever is new; after the second mission three gangs, on the great floor and on the square (camps.ts)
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
  // then its stalls can break, the roofs come down and the grille shuts (look.ts)
  fought: [{ mission: 'm1' }, { mission: 'm19', after: 'm18' }],
  box: box(-51, 61, 224.5, 248.8, 55, 149),
  // the square in the north and the hall behind it, but not what is under the opening in the middle: its galleries, higher up, are the square's above
  floor: [[-50, 62], [-16, 62], [-16, 56], [14, 56], [14, 65], [60, 65], [60, 82.8], [33, 82.8], [33, 104], [-9, 104], [-9, 124], [11, 124], [11, 104.01], [33, 104.01], [33, 148.4], [-31, 148.4], [-31, 82.8], [-50, 82.8]],
  // the hall with its passages, and the stair in its open bay up to the square: its columns and beams stay the city's
  walk: [box(-31, 33, 225, 236, 82, 148.4), box(-50.4, 60.4, 225, 236, 55.6, 83), box(10.9, 21, 225, 250.6, 82.8, 94)],
  // (the first as far as behind the east wall, which is 1.2 m thick; the second is the row of pillars, which go up into the square's floor;
  // the fourth is the stair's well with the homes round it, the fifth the stair itself, whose rails stand up
  // over the deck, the last what juts into the light well under this floor)
  covers: [box(-9.8, 12.4, 224, 249.2, 82, 105), box(0.2, 1.8, 225.9, 249.99, 83, 105), box(10.9, 22, 224, 249.2, 94.2, 105), box(10.9, 30.6, 224, 249.2, 82, 95.6), box(10.9, 20.9, 225.9, 251.3, 85.5, 92.5), box(-10.6, 12.6, 205, 226.5, 102, 126)],
  // Gone from the whole storey: its plain stalls, kiosks and shelves; the eight inner walls that made four closed halls of it; and what stood on the bridge in the south
  gone: [box(-30.4, 10.35, 225.98, 233, 82.6, 145.4), box(10.35, 32.6, 225.98, 233, 94.6, 145.4), box(21.4, 32.6, 225.98, 233, 82.6, 94.7), box(-8.3, 0.4, 225.98, 231.9, 133.9, 148.7),
    ...[[-30.4, -8.3], [10.3, 32.5]].flatMap(([a, c]) => [104, 124].map((z) => box(a!, c!, 225.98, 249.05, z - 0.85, z + 0.85))), ...[-9, 11].flatMap((x) => [[82.6, 104.2], [123.8, 145.6]].map(([a, c]) => box(x - 0.85, x + 0.85, 225.98, 249.05, a!, c!)))],
  // The mountain reached 17 m into this storey, in from the south: it ends at the floor's edge now, and the tunnel in it begins there
  rooms: [{ c: [1, 237.2, 133.2], half: [32, 12, 13.2], yaw: 0 }],
  // (and what was painted on the kiosks' roofs, up to the square's lower gallery: it would hang in the air)
  unpainted: [box(-30.6, 32.7, 225.98, 233, 82.5, 145.6), box(-30.6, 10, 232.9, 242, 94.4, 145.6), box(10, 32.7, 232.9, 242, 94.4, 145.6)],
  // From most of the square's deck one sees nothing of the hall, tried with the lens at 77 places: only in its north, where the deck ends, and by the
  // stair's hole. (A net lies over the square's opening. When that goes, this has to be looked at again.) On the roofs, higher up, it is drawn
  /* (where a new player starts, on the square: painted and counted, 24 December 2026, not one of its pixels is in his first view. Waited for, these two cost him 3 of 15 s at 20 Mbit) */ later: [{ min: { x: -5, y: 249, z: 86 }, max: { x: 0, y: 253, z: 91 } }], unseen: [box(-34, 36, 250.2, 253.4, 99, 158), box(-34, 4, 250.2, 253.4, 91.5, 103), /* the streets south of the square, up to their roofs, and the terraces beside them: the square's houses stand between */ box(-46, 46, 250.2, 263, 160, 250)],
  // (24 December 2026, from 171 places in the hall and looking all round. The two with the most to draw, Radio Lane and Lantern Terrace, are seen from its western edge alone, so the box ends 11 m before that)
  closed: { in: [box(-20, 32, 225, 236, 84, 147)], hides: ['radio-lane', 'lantern-terrace', 'shutter-street', 'lantern-hoist', 'under-market', 'gorge-lift', 'tower-lift'] },
  ways: [
    // (the square's card has the same door from its side)
    { at: { x: 13.6, y: 250, z: 90.7 }, facing: -Math.PI / 2, wide: 3.2, high: 3.4, to: 'dragon-gate' },
    // where the stair goes on down into The Well, whose card has the same way from its side
    { at: { x: 13.6, y: 226, z: 90.6 }, facing: Math.PI / 2, wide: 2.4, high: 3, to: 'the-well' },
  ],
  // (from the square's eastern edge up to the walk round the New Tower)
  joins: [{ at: { x: 60, y: 226, z: 78.6 }, to: 'tower-stair' }, /* and from the great floor's eastern edge down to the storey under it */ { at: { x: 32.2, y: 226, z: 98.7 }, to: 'dyers-hall' }],
  // (`rise`: where he gets up when he was beaten)
  spots: {
    ...moved, rise: moved.in,
    // On the city's open deck between the two glasses, clear of the stall awnings behind the old mark in the hall.
    'view rail': { at: { x: 1.3, y: 226.05, z: 57.2 }, facing: Math.PI },
    /* (the fire watch, before the lane where nothing stands: src/zone/open/pui.ts) */ pui: { at: { x: -22, y: 226, z: 137.5 }, facing: Math.PI }, 'pui-in': { at: { x: -23.2, y: 226, z: 131.6 }, facing: 0.2 },
  }, stops: { stop: 'Night Market' },
  // (its gangs come, and when all is over the great sign has gone up out of it)
  after: { mission: states.gangs, card: {}, then: [{ mission: states.hung, card: {} }] },
};

// D20, Cloud Gardens: the Tea Terraces, south of the last lawn. (The ten lines are in ../cloud-gardens/card.ts; a folder of its own, so that a phone holds only the part he is in.) What is true
// only here: the whole hill looks west into the sun, a pot as large as a house pours over it all day, and tea is drunk ten steps from where it grew.
import type { Mark } from '../../../pages/one/types';
import type { Card } from '../../zone/city/district';
import { FLOOR, LINK, LOFT, MANY, MID, NEST, POND, R, ROOMS, WATER, at, deck, door, link, on, type Deck } from './plan';
import { STANDS } from './stands';

/** `turn` 0 looks to the open place, 180 at the wall, 90 along the terrace to the south, -90 to the north */
const spot = (d: Deck, x: number, z: number, turn: number): Mark => { const [X, Y, Z] = on(d, x, z, .05); return { at: { x: X, y: Y, z: Z }, facing: (d.turn + turn) * Math.PI / 180 }; };
const room = (i: number): Deck => door(ROOMS[i]!), PLACE: Deck = { ...at(0, 0, FLOOR[4]) }, gate = on(link, (LINK.door[0] + LINK.door[1]) / 2, .2);
export const card: Card = {
  id: 'tea-terraces', partOf: 'cloud-gardens', number: 20, name: 'Cloud Gardens', stops: { stop: 'The Tea Terraces' }, ...(STANDS ? { open: true as const } : {}),
  box: { min: { x: 205, y: FLOOR[4] - 1.5, z: -28.6 }, max: { x: 250, y: NEST.y + 5, z: 30 } }, walk: [{ min: { x: 205, y: FLOOR[4] - 1.5, z: -28.6 }, max: { x: 250, y: NEST.y + 5, z: 30 } }],
  ways: [], joins: [{ at: { x: gate[0], y: gate[1], z: gate[2] }, to: 'cloud-gardens' }],
  spots: {
    /* (along the terrace: straight out, its own balustrade hid him from the waist down) */ stop: spot(deck(0, 5), 0, 1.6, 60), rise: spot(deck(0, 5), 0, 1.6, 0), board: spot(deck(0, 6), 1.2, 1, 0),
    tea: spot(room(7), .3, -1.35, 180), 'tea-keeper': spot(room(7), .3, -2.72, 0), noodles: spot(room(5), .3, -1.35, 180), 'noodles-keeper': spot(room(5), .3, -2.72, 0), smith: spot(room(6), .3, -1.35, 180), 'smith-keeper': spot(room(6), .3, -2.72, 0),
    taste: spot(room(0), .3, -1.35, 180), camp: spot(deck(2, 6), 0, 2, -90), foreman: spot(deck(3, 5), 1.2, 2.4, -90), sun: spot(at(97, R[4] - .8, FLOOR[4]), 0, 0, 180), nest: spot(NEST, -.35, -.95, 90), pond: spot(at(WATER, R[4] - POND.out - 4, FLOOR[4]), 0, 0, 180),
    'find 1': spot(room(0), -1.1, -2.8, 90), 'find 2': spot(NEST, .7, -.7, 0), 'find 3': spot(deck(1, MANY[1] - 1), 1.7, 2.6, -90), 'find 4': spot(PLACE, 3.5, 8.6, 0), 'find 5': spot(deck(0, MANY[0] - 1), 1.7, 2.6, -90), loft: spot(LOFT, 0, 0, 0),
  },
};

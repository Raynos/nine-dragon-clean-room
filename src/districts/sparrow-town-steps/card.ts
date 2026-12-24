// D17, Sparrow Town, its stairs: the city's stairwell north of the first street. From here one goes down to the dark stair, and one day on to the river and up to
// the lit half. A card of its own, because one box round it and a street would swallow the other street. Every opening that leads nowhere yet has its shutter.
import type { Card, Way } from '../../zone/city/district';

const E = Math.PI / 2, N = Math.PI;
const way = (x: number, y: number, z: number, facing: number, wide: number, to: string, high = 3.2): Way => ({ at: { x, y, z }, facing, wide, high, to });
/** the two streets it joins: at y 103 and at y 87 */
export const JOINS = ['sparrow-town', 'sparrow-town-below'] as const;
export const card: Card = {
  id: 'sparrow-town-steps', partOf: 'sparrow-town', number: 17, name: 'Sparrow Town',
  // (from its first landing up: under that is the bank, and before the bank's gate the market's lane)
  box: { min: { x: 187, y: 66.5, z: 176 }, max: { x: 203, y: 107, z: 188 } },
  // (not down to its foot at y 64: that floor is open on three sides, and what lies behind it is still bare city)
  walk: [{ min: { x: 187, y: 67, z: 176 }, max: { x: 203, y: 107, z: 189.6 } }],
  ways: [
    way(189.3, 103.1, 188.6, 0, 2.4, JOINS[0]), way(189.3, 86.9, 188.4, 0, 2.4, JOINS[1]),
    // up to the bird market, by the flight that begins at the upper landing; and the two landings' open north sides
    way(195.3, 104, 182, E, 2.9, 'bird-market', 3.4), way(190.2, 104, 175.9, N, 5, 'drowned-market'), way(190.2, 84, 175.9, N, 5, 'north-of-the-steps'),
    // the storey at y 76, where nobody has built, and the last flight down to the foot
    way(192.5, 76.1, 188.2, 0, 1.8, 'under-the-dark-stair'), way(198.6, 67.3, 181.3, -E, 2.9, 'market-bank', 3),
  ],
  open: true, stops: {},
  spots: { upper: { at: { x: 190.3, y: 104.05, z: 183 }, facing: N }, lower: { at: { x: 190.6, y: 84.05, z: 181.5 }, facing: 0 } },
};

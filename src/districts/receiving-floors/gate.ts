import type { Card, Box } from '../../zone/city/district';
import { area, owner, opens, street, floor } from './plan';
import { card as tower } from '../new-tower/card';

const strip = (x: number, a: number, z: number, b: number, top = floor(6) - .23): Box =>
  ({ min: { x, y: floor(0) - .22, z }, max: { x: a, y: top, z: b } });
export const landing = { x: 97.5, y: floor(0) + .05, z: 142.26 };
const walk: Box[] = [
  strip(96.29, 101.62, 142.12, 144.58, 252.91),
  strip(101.49, 110.06, 132.19, 147.81), strip(129.94, 138.51, 132.19, 147.81),
  strip(112.19, 127.81, 121.49, 130.06), strip(112.19, 127.81, 149.94, 158.51),
  ...[-1, 1].flatMap(h => [-1, 1].map(k => {
    const x = 120 + h * 11.077, z = 140 + k * 11.077;
    return strip(x - 6.355, x + 6.355, z - 6.355, z + 6.355);
  })),
];
// The load envelope includes sixteen ties to the wall beneath the foot.
// With no walk at all, pavementOnly leaves the empty shaft unclaimed and
// the gate is the only route by which the new floor ever comes into play.
export const receiving: Card = {
  id: area, partOf: owner, number: tower.number, name: tower.name, pavementOnly: true,
  box: { min: { x: 95.75, y: 246.91, z: 115.75 }, max: { x: 144.25, y: 270.44, z: 164.25 } },
  stops: {}, spots: {},
  after: { mission: opens, card: { open: true, walk,
    joins: [{ at: landing, to: owner }], spots: street.card.spots } },
};

import type { Shapes } from '../../zone/city/shapes';
import { StreetFrame } from '../../zone/rooms/street/build';
import { BELOW } from '../hanging-village/below';
import { dress, houses } from './lofts';
import { pavement } from './planks';
import { card, rooms } from './site';

export { houses };
export const shapes: Shapes = ({ phone }) => {
  const street = new StreetFrame(phone);
  street.local([0, BELOW, 0], 0, pavement);
  for (const [i, room] of houses().entries()) {
    const site = rooms[i]!;
    street.house(room);
    street.local(site.foot, site.turn, f => dress(f, room, site, i));
  }
  return street.finish(card.id, [BELOW, BELOW + .76]);
};

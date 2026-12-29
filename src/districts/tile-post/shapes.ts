import type { Shapes } from '../../zone/city/shapes';
import { lowerStreet } from '../../zone/rooms/street/waterline';
import { fulcrum } from './potters-shade-balance';
import { ferries } from './potters-shade-stamps';
import { street } from './site';

const shops = lowerStreet(street, 'mail');
export const houses = shops.houses;
export const shapes: Shapes = o => {
  const drawing = shops.shapes(o);
  const s = drawing.look.shapes[street.card.id]!;
  fulcrum(s, o.phone);
  ferries(s, o.phone);
  return drawing;
};

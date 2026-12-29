import type { Show } from '../scenery';
import { laundry } from './laundry';
import { porch } from './porch';
import { scale } from './scale';

export const show: Show = street => {
  scale(street);
  porch(street);
  laundry(street);
};

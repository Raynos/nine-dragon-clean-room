import type { Show } from '../scenery';
import { bench } from './bench';
import { fellow } from './fellow';
import { forks } from './forks';
import { laundry } from './laundry';
import { people } from './people';
import { porch } from './porch';
import { scale } from './scale';
import { shoes } from './shoes';

export const show: Show = street => {
  scale(street);
  bench(street);
  porch(street);
  laundry(street);
  forks(street);
  fellow(street);
  shoes(street);
  people(street);
};

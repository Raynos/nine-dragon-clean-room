import type { Show } from '../scenery';
import { bench } from './bench';
import { fellow } from './fellow';
import { forks } from './forks';
import { laundry } from './laundry';
import { people } from './people';
import { porch } from './porch';
import { reeds } from './reeds';
import { scale } from './scale';
import { shoes } from './shoes';
import { splice } from './splice';
import { thread } from './thread';

export const show: Show = street => {
  scale(street);
  bench(street);
  porch(street);
  reeds(street);
  laundry(street);
  forks(street);
  fellow(street);
  shoes(street);
  people(street);
  splice(street);
  thread(street);
};

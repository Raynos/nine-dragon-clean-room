import { neighbours } from '../../zone/rooms/street/neighbours';
import { houses } from './shapes';
import { street } from './site';

export const zone = neighbours(street, houses(), {
  'dye-pot': ['trade', 'Sleeve before sunset', 'Unroll the wet edge',
    'Pull the thread at this end and it falls into two sleeves.',
    'The one in the sun will be a shade paler. I turn them at noon.'],
});

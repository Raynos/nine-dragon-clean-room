import { neighbours } from '../../zone/rooms/street/neighbours';
import { houses } from './shapes';
import { street } from './site';

export const zone = neighbours(street, houses(), {
  'true-weight': ['home', 'A tael short', 'Try the worn pan',
    'The old coin tips it. Now try this new one, all shine and no weight.',
    'Look under the pan. The scrape is the thickness of a single coin.'],
  'anneal': ['trade', 'Tongs for gold', 'Test the short pair',
    'They close just short of meeting. Otherwise you cut the foil in half.',
    'My brother takes them downstairs to pick the bits of shell out of his eggs.'],
});

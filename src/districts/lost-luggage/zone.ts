import { neighbours } from '../../zone/rooms/street/neighbours';
import { houses } from './shapes';
import { street } from './site';

export const zone = neighbours(street, houses(), {
  'thread': ['home', 'A silk knot', 'Ask about the knot',
    'Someone tied a strip of my old apron to this handle.',
    'It came back all the way from the island. I can still see the flower I embroidered.'],
});

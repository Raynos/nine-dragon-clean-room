import { neighbours } from '../../zone/rooms/street/neighbours';
import { houses } from './shapes';
import { street } from './site';

export const zone = neighbours(street, houses(), {
  apron: ['home', 'The apron strings', 'Ask which passage is fastest',
    'Watch for the brass strips in the floor. A full cart will roll right through.',
    'My apron snagged on a wheel once. The whole hall had soup that morning.'],
});

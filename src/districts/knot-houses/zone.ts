import { neighbours } from '../../zone/rooms/street/neighbours';
import { houses } from './shapes';
import { street } from './site';

export const zone = neighbours(street, houses(), {
  'gust': ['paper', 'A name on a string', 'Turn the kite over',
    'That is my daughter’s old address. Let it go and the wind takes it right there.',
    'She lives up here now. She still ties on a tail for the longer flight.'],
});

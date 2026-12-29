import { neighbours } from '../../zone/rooms/street/neighbours';
import { houses } from './shapes';
import { street } from './site';

export const zone = neighbours(street, houses(), {
  'battery': ['trade', 'Nine minutes fast', 'Compare the two hands',
    'If you need the right time, take the clock by the door.',
    'I set the other one fast when I was late for a wedding. We still laugh about it.'],
});

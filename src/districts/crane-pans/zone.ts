import { neighbours } from '../../zone/rooms/street/neighbours';
import { houses } from './shapes';
import { street } from './site';

export const zone = neighbours(street, houses(), {
  'buckles': ['trade', 'The disappearing buckle', 'Find the broken tooth',
    'A boot loses one of these on the slag road every day.',
    'Give me a week and I can sell a pair back to its owner.'],
  'trim': ['trade', 'The second chair', 'Ask about the mirror near the door',
    'The glass points down the pot line. You get to see a friend approaching.',
    'He has to wait for the bell. I keep my scissors still when the brake goes.'],
});

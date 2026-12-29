import { neighbours } from '../../zone/rooms/street/neighbours';
import { houses } from './shapes';
import { street } from './site';

export const zone = neighbours(street, houses(), {
  'night-call': ['home', 'Night call', 'Read the call card',
    'A knock on the wall starts the next shift. No one else in this house hears it.',
    'The rubber feet on the bed stop the knocking from going downstairs.'],
  'brackets': ['trade', 'A travelling bolt', 'Check the left thread',
    'Try turning it the other way. See how it tightens when the axle turns?',
    'It cost me a whole morning’s wages to learn that.'],
  'shade': ['trade', 'A sprig for the journey', 'Smell the folded paper',
    'Mint and dried peel. You can tuck the whole thing underneath your seat.',
    'The man upstairs buys one every time he goes home by train.'],
});

import { neighbours } from '../../zone/rooms/street/neighbours';
import { houses } from './shapes';
import { street } from './site';

export const zone = neighbours(street, houses(), {
  'collar': ['home', 'A floating collar', 'Read the cord on the bag',
    'The cotton is old. The cork inside is good.',
    'Even when the street is gone I can tell which case belongs to us.'],
  'pitch': ['trade', 'A patch for the punt', 'Study the dry patch',
    'The boat has a second skin along the part that rubs the quay.',
    'That little white spot is where the dog sat. You can see his tail as well.'],
  'splice': ['trade', 'Orange thread', 'Inspect the patched sail',
    'Follow the orange thread. It goes from the bright side to the shadow side.',
    'The helmsman feels it with his thumb in fog.'],
  'reed': ['song', 'Sounding the bank', 'Try the reed call',
    'That high note comes back twice from the old covered bridge.',
    'A boat will know which side of the pillar you are on. Leave a call here for the next one.'],
});

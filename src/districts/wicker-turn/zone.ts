import { neighbours } from '../../zone/rooms/street/neighbours';
import { houses } from './shapes';
import { street } from './site';

export const zone = neighbours(street, houses(), {
  'nest': ['home', 'Low table', 'Check the bent leg',
    'I weave sitting like this, one sandal under the short leg.',
    'My sister says that is how she can tell when I have gone out.'],
});

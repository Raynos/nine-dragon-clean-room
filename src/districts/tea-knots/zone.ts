import { neighbours } from '../../zone/rooms/street/neighbours';
import { houses } from './shapes';
import { street } from './site';

export const zone = neighbours(street, houses(), {
  'sugar': ['cake', 'Folded moon', 'Turn the cake mould',
    'This impression is deepest under the thumb. Press the seam into it.',
    'Leave it two breaths. When you turn it out, the rabbit should keep both ears.'],
});

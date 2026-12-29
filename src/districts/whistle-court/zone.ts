import { neighbours } from '../../zone/rooms/street/neighbours';
import { houses } from './shapes';
import { street } from './site';

export const zone = neighbours(street, houses(), {
  'lining': ['trade', 'A second lining', 'Look under the lining',
    'The second pocket was sewn over the first. Someone was in a hurry.',
    'There is enough silk to let it out again, even after all those years.'],
  'index': ['drawers', 'Unclaimed articles', 'Match the lost property slips',
    'The photograph gives the year. The clip tells you the platform.',
    'There is a strip missing from the last card. Leave the corner for whoever comes back.'],
});

import { neighbours } from '../../zone/rooms/street/neighbours';
import { houses } from './shapes';
import { street } from './site';

export const zone = neighbours(street, houses(), {
  'bell-jar': ['song', 'Two tones', 'Strike the low rim',
    'High and low, same little stick. Dip the glass in the bowl and try again.',
    'We tune them when it is quiet. It was quiet once last spring.'],
  'tongue': ['plate', 'A little brass', 'Fit the rattle',
    'We keep the bell tongues out on laundry day. Nothing but sheets blowing out there.',
    'That little one goes over the stair. You hear it at both ends.'],
  'draw': ['dice', 'A good pair', 'Roll them softly',
    'One has six dots on both ends. The other has no sixes.',
    'My daughters swap them before every game. Neither has told the other.'],
  'ring': ['tea', 'Steam in a bell', 'Rinse the second cup',
    'The bronze rings once when the tea goes in. It rings twice if you use water.',
    'The boy at the stove can tell which one I have from two floors down.'],
});

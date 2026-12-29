import { neighbours } from '../../zone/rooms/street/neighbours';
import { houses } from './shapes';
import { street } from './site';

export const zone = neighbours(street, houses(), {
  gust: ['home', 'No draught', 'Feel the edge of the blanket',
    'Two lead washers in each corner. Even a rooftop gust leaves this one alone.',
    'We once found our old sheet wrapped round the mast.'],
  whistle: ['home', 'The late signal', 'Ask about the kettle',
    'It whistles a whole note higher than the end of shift.',
    'That way I know when to make tea and when to put my boots on.'],
  graphite: ['trade', 'The black pencil', 'Ask for a little graphite',
    'Rub it on the teeth. Your key will turn like the wheel downstairs.',
    'Take care with your shirt. That dust stays where you put it.'],
});

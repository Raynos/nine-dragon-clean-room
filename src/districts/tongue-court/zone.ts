import { neighbours } from '../../zone/rooms/street/neighbours';
import { houses } from './shapes';
import { street } from './site';

export const zone = neighbours(street, houses(), {
  courier: ['home', 'Steam on the stairs', 'Ask who takes the late run',
    'My brother. You can hear his little bell from the other end of the Tongue.',
    'That second bell is mine. I ring it when the rice is ready.'],
  'silk-purse': ['home', 'Worn silk', 'Admire the coin purse',
    'My husband cut this from the hem of my wedding coat.',
    'He kept the other half. Look for a man with two red knees.'],
  'joss-shop': ['home', 'Ash in the hair', 'Ask about the sweet smoke',
    'We roll the sticks at night. The scent gets into everything.',
    'I once sent my boy to school smelling like an entire funeral.'],
  jacket: ['home', 'Extra buttons', 'Feel the jacket hem',
    'Five brass buttons sewn in the lining. Enough to buy a supper.',
    'My aunt taught me to keep something in reserve when we came through the gate.'],
  stockpot: ['home', 'The last ladle', 'Look in the pot',
    'The fighters bring the bones over. I keep a bowl aside for each of them.',
    'I save the marrow for the one who comes in last.'],
});

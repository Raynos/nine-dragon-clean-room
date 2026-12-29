import { neighbours } from '../../zone/rooms/street/neighbours';
import { houses } from './shapes';
import { street } from './site';

export const zone = neighbours(street, houses(), {
  'chain-sling': ['home', 'Swings and chains', 'Ask about the short sling',
    'We used it to swing the baby when the shift changed.',
    'He is a big man now. Still rocks on his heels when the wheels turn.'],
  spill: ['home', 'Soot flowers', 'Look at the marks on the table',
    'My daughter drew the petals in the soot I brought home.',
    'I clean round them with a damp rag every morning.'],
  'worn-key': ['home', 'A tooth missing', 'Look at the old locker key',
    'I used to hang this on the line to say I was back.',
    'My partner has a new locker now. I still hang the key up.'],
  grease: ['trade', 'Oil and brass', 'Try the small hand crank',
    'One drop of oil and it turns for a whole minute.',
    'The foreman times his breaks by it. I give him an extra drop.'],
});

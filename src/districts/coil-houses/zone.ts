import { neighbours } from '../../zone/rooms/street/neighbours';
import { houses } from './shapes';
import { street } from './site';

export const zone = neighbours(street, houses(), {
  reed: ['home', 'A better whistle', 'Listen to the strip of reed',
    'Hold it at this end and you can catch the sound from the cable.',
    'My brother can name the broken fan by the pitch alone.'],
  straightedge: ['home', 'On the level', 'Read the pencil marks',
    'Every year the floor leans another inch. I measure against the table.',
    'It turns out one of the legs is wearing down.'],
  'two-wheels': ['home', 'The handcart', 'Ask about the worn wheel',
    'The road curves round and round. The outside wheel always goes first.',
    'My daughter swaps them over while I sleep. She thinks I have not noticed.'],
  fan: ['trade', 'Sleepless fan', 'Spin the repaired blade',
    'That click comes from the little brass cap.',
    'I could take it out. Then the owner would think the fan had stopped.'],
  sash: ['trade', 'Copper thread', 'Touch the bright embroidery',
    'Each loop remembers a turn of the street. The whole rising road fits on a cuff.',
    'I leave a loop loose so the wearer can find the way home by touch.'],
  ferrule: ['trade', 'Round sleeves', 'Ask what the brass tubes are for',
    'You crimp one over each cable end. Otherwise a single strand can prick right through a glove.',
    'I sell them by the handful to the woman who mends the fans.'],
  tapping: ['dice', 'Two taps', 'Try the electrician’s cup',
    'We heard it through the wall and thought the relay was sticking.',
    'Put it on the ledge. The next shift will need practice.'],
  record: ['plate', 'First broadcast', 'Develop the radio crew’s photograph',
    'My mother is the one holding the big coil.',
    'Leave the print near the lamp. She passes here on her way home.'],
});

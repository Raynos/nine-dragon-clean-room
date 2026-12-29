import { neighbours } from '../../zone/rooms/street/neighbours';
import { houses } from './shapes';
import { street } from './site';

export const zone = neighbours(street, houses(), {
  'blue-sheet': ['home', 'A strip of blue', 'Ask about the torn edge',
    'The sheet was caught under the last load we took away.',
    'I come down to fold it in the morning. Every evening somebody hangs it up again.'],
  'peg': ['home', 'One peg left', 'Try the smooth peg',
    'It has a polished side where the white line turns.',
    'When the lantern goes out I know which floor I am on by that notch.'],
  'hole': ['home', 'The buttonhole', 'Follow the loose thread',
    'The bottom button on his coat was always too big.',
    'He could find it with a glove on. That was the idea.'],
  'chalk': ['home', 'A crooked line', 'Look where the line bends',
    'There was a bucket here when the keeper came through with the chalk.',
    'We took the bucket upstairs. Everyone still walks round it.'],
  'spare': ['home', 'The spare key', 'Feel behind the peg',
    'Leave the key where it is. The people from the floor below still use this door.',
    'They stop to listen to the river before they carry the washing up.'],
  'tea-stain': ['home', 'An old ring', 'Ask about the mark on the stool',
    'I set the light there when I come to air the room.',
    'It sits inside the ring our old kettle left. I can find it in the dark.'],
  'sailcloth': ['home', 'Over the stairs', 'Lift the short fold',
    'The last strip is sailcloth from the river boats.',
    'When it moves that way, a boat is coming. Wait here and listen.'],
});

import { neighbours } from '../../zone/rooms/street/neighbours';
import { houses } from './shapes';
import { street } from './site';

export const zone = neighbours(street, houses(), {
  'splint': ['home', 'Left-handed cane', 'Follow the curl',
    'My father makes a walking stick for every member of the family.',
    'Mine turns the other way. It hangs on the same peg as my coat.'],
  'foot': ['home', 'One good shoe', 'Turn the wooden last',
    'My boy is growing so fast the pair never fit on the same day.',
    'We have the same left foot this week.'],
  'bow': ['home', 'Bent under steam', 'Try the warm rail',
    'Still warm. If I leave it too long it opens straight out again.',
    'That is what happened to the back of your chair.'],
  'wedge': ['trade', 'Cold joints', 'Wiggle the plug',
    'Mind that bend. The bare copper is just under my thumb.',
    'Watch the little fan when I let go. Right round and home again.'],
  'peg': ['song', 'Half a pair', 'Test the grain',
    'I can make any two pegs sound alike, as long as one of them is mine.',
    'Set these two apart. She will know the door is hers in the dark.'],
  'joint': ['drawers', 'A room on a hinge', 'Slide the low catch',
    'Your side toward me, my side toward you. Now we have an extra shelf.',
    'He carved it for our first place. We never had enough room to open it.'],
  'twist': ['home', 'The family tree', 'Find the fork',
    'Two people carried this branch all the way up the back stair.',
    'We hang the pots at the wide end, the old photo at the other.'],
});

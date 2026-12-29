import { neighbours } from '../../zone/rooms/street/neighbours';
import { houses } from './shapes';
import { street } from './site';

export const zone = neighbours(street, houses(), {
  hubs: ['home', 'The maker’s mark', 'Read the stamped initials',
    'My mother stamped every hub that came off the old line.',
    'You can tell how far through her shift she was by the depth of the letters.'],
  coalman: ['home', 'One bright collar', 'Ask about the white shirt',
    'The boy from the laundry wraps it twice before he brings it up here.',
    'I save it for the walk home after the last long shift.'],
  breakfast: ['home', 'Warm bread', 'Ask where the bread comes from',
    'We leave the dough by the pipes for an hour. It rises as high as the bowl.',
    'The first slice goes to the woman who turns the valve.'],
  clamps: ['home', 'The chair doctor', 'Look under the repaired seat',
    'A spare clamp from the wheel shop. It will hold until my father gets home.',
    'When he sees it he will make one for every chair in the house.'],
  forge: ['trade', 'An even cut', 'Ask about the narrow blade',
    'I grind it in the morning before the forge is hot.',
    'My first customer will only sit down once he sees his face in the steel.'],
  lathe: ['trade', 'A good tooth', 'Pick up a broken gear tooth',
    'Blue at the edge. They ran the wheel dry again.',
    'I can make another by supper. That will give them time to find some oil.'],
});

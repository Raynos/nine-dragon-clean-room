import { neighbours } from '../../zone/rooms/street/neighbours';
import { houses } from './shapes';
import { street } from './site';

export const zone = neighbours(street, houses(), {
  'early': ['home', 'The first pillow', 'Ask for the early call',
    'Put the ticket on the left hook. I wake that side first.',
    'From this bed you can hear a railway worker strike the wheels before dawn.'],
  'borrowed': ['home', 'A borrowed jacket', 'Check the missing button',
    'My brother comes home at six. I put his coat on at a quarter past.',
    'He left me the ticket money in the pocket again.'],
  'distant': ['home', 'Across the tracks', 'Look out past the peg',
    'Watch the last carriage. My daughter waves from the guard’s step.',
    'I have been hanging that yellow scarf out for twelve years.'],
  'pole': ['home', 'The long parcel', 'Ask how it came upstairs',
    'It went through the stair window sideways. Four men held the wrapping.',
    'My father’s fishing rod. No one has dared unpack it yet.'],
});

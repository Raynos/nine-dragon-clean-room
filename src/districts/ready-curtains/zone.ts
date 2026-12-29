import { neighbours } from '../../zone/rooms/street/neighbours';
import { houses } from './shapes';
import { street } from './site';

export const zone = neighbours(street, houses(), {
  lined: ['trade', 'A quiet lining', 'Rub two hems together',
    'One layer of rice paper between them. The door can shut on a loose corner and you never hear it.',
    'Feel the cool side. That faces the glass.'],
  fold: ['paper', 'Bird in the pleat', 'Copy the paper fold',
    'The bird faces out until the order goes upstairs.',
    'I put its twin up at the rail. Nobody has asked for the curtain.'],
  rail: ['trade', 'Travelling hooks', 'Try the curtain runner',
    'Push the brass end. The white one only stops it falling out.',
    'Twenty-six hooks made that long scratch. One for every empty track.'],
  burn: ['trade', 'The early lamp', 'Look for the scorched wire',
    'This lamp was on before the plaster had dried. The bulb sat in a pocket of steam.',
    'The new flex hangs in a loop. Leave it slack for the seamstress.'],
  hem: ['trade', 'Four fingers of cloth', 'Help pin the lower hem',
    'Measure from that new board, please. The old one bows under your shoe.',
    'Leave that much again. The inside floor is lower than this landing.'],
});

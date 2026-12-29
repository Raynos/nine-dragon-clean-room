import { neighbours } from '../../zone/rooms/street/neighbours';
import { houses } from './shapes';
import { street } from './site';

export const zone = neighbours(street, houses(), {
  blank: ['trade', 'A blank of brass', 'Check the teeth against the light',
    'All the cuts are low except that one. It keeps the apprentice from closing the sample by mistake.',
    'The only key he gets to keep is the one he files himself.'],
  glaze: ['trade', 'Frosted glass', 'Test the little switch',
    'You can count the filaments through this one. Back to the grinder.',
    'Feel the white dust under the switch. I wash my hands twice before tea.'],
  parcel: ['drawers', 'The crossed-out flat', 'Search the shallow drawers',
    'There was no flat with that number. I kept the tag.',
    'It fits the box below it. Both labels are in the same hand.'],
  cloth: ['trade', 'A coat for a hinge', 'Check the leather gusset',
    'See how it opens flat and folds around the pin? No grease on the passenger’s sleeve.',
    'It took me three cuffs to learn that seam.'],
  shoes: ['trade', 'Shoes for the jamb', 'Tap the corner plate',
    'The bright side rests against the stone. The grit on the other side grips the wood.',
    'The little bend is deliberate. Two strokes of the hammer, then it sits flat.'],
});

import { neighbours } from '../../zone/rooms/street/neighbours';
import { houses } from './shapes';
import { street } from './site';

export const zone = neighbours(street, houses(), {
  'cork-lid': ['home', 'The quiet kettle', 'Feel the loose lid',
    'The vents shake at every pour. The lid used to chatter all night.',
    'See that little wedge of cork. I slept till noon.'],
  'rye': ['home', 'The bread shelf', 'Look for the flour mark',
    'We set the dough by the warm wall when the first ladle goes round.',
    'When the flour mark vanishes under the loaf the whole floor knows.'],
  'dish-stand': ['home', 'The leaning rack', 'Set a plate on its edge',
    'One foot is a finger shorter than the rest.',
    'The rack stands level at this turn of the tower. I made it here.'],
  'basket-iron': ['home', 'Market day', 'Try the handle on the basket',
    'Six strips came out of a cracked fan casing.',
    'Carry it the long way home. The man in the yard likes to see what became of his fan.'],
  'small-heat': ['tea', 'The last cup', 'Pour from the short pot',
    'The short pot fits exactly between the two warm pipes.',
    'Leave a full cup outside. The lamplighter still has half a turn to go.'],
  'snow': ['cake', 'Casting sugar', 'Tap out a small cake',
    'The flour drifts onto the board just like white ash.',
    'You can tell this tray by the little crescent. Save one for the hot shift.'],
});

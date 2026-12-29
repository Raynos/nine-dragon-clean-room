import { neighbours } from '../../zone/rooms/street/neighbours';
import { houses } from './shapes';
import { street } from './site';

export const zone = neighbours(street, houses(), {
  bias: ['scales', 'Three counterweights', 'Weigh a blade tip',
    'The heavy end belongs on the third spar. That little mark keeps the wheel from tugging.',
    'One washer in the wrong place made the keeper hear a knock every twelve turns.'],
  yoke: ['plate', 'Red iron', 'Quench the pin',
    'The steam should curl back into the spout. A sharp hiss means the iron is too hot.',
    'Cold enough to handle. We take it over when the west wind drops.'],
  sails: ['paper', 'A torn pattern', 'Match the sail patches',
    'Hold it up to the lamp. See the grain running from the broad corner to the tie?',
    'The new cloth came up from the river. The blue side sheds the rain.'],
  stator: ['song', 'A loose winding', 'Hear the high note',
    'Hear that? One wire is loose enough to sing under its breath.',
    'When I was small I thought each wheel had a bird inside.'],
  cords: ['drawers', 'Grease on the reel', 'Find the clean cord',
    'The short one with the orange end. It has to slide through the rope brake.',
    'You can see the stain the old one left on the cuff of my coat.'],
  bearing: ['dice', 'A skipped turn', 'Set the brass balls',
    'Each ball sits one slot ahead. They press against the outer ring in sequence.',
    'Listen from the far end of the planks. You can hear the difference out there.'],
});

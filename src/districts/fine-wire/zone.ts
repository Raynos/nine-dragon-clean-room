import { neighbours } from '../../zone/rooms/street/neighbours';
import { houses } from './shapes';
import { street } from './site';

export const zone = neighbours(street, houses(), {
  'bobbin': ['home', 'One long piece', 'Turn the empty reel',
    'Look along the grain. We made the bobbin and its stand from one length of timber.',
    'Save that little shaving. It curls round the spindle one last time.'],
  'insulator': ['trade', 'The house lead', 'Check the spare fuse',
    'I leave one loose in the box. The day the power goes out, you need a fuse you can find by feel.',
    'The spare in your hand came out of my radio.'],
  'wire-brush': ['trade', 'A soft touch', 'Try the fine brush',
    'Go across the thread. Lengthwise you lose a bristle in every hole.',
    'We turn the worn ones into eyebrow brushes for the lions.'],
  'peel': ['tea', 'A coil in the tea', 'Lift the strainer',
    'We let the peel dry on copper wire so it keeps its curl.',
    'Drop it in the cup. Wait for the little flower to open.'],
  'fire-glow': ['paper', 'Seven turns', 'Try the shade',
    'Seven turns round the cup, one more round the handle. Take the cup away.',
    'A wire lantern. The cup goes home with the boy who held it.'],
  'ferrule': ['drawers', 'Fits in a thimble', 'Unwind the fine strand',
    'On the last turn you should hear a little click.',
    'The box is for storing all the ends that insist on working loose.'],
  'kettle': ['home', 'The afternoon boil', 'Listen at the handle',
    'New wood on the grip. Hold it to your ear and you hear water long before it boils.',
    'My uncle stands here and listens with the stove off.'],
  'flux': ['trade', 'Clean fingers', 'Rub the bitter leaf',
    'Mind the juice. It lifts the black marks from your hands after you hammer all day.',
    'Smell your palm next time you go to buy fruit. You will never pick a sour one.'],
});

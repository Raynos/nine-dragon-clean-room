import cityHours from '../../../story/city-hours.json';
// The words belong to the person whose hands we can see. No cast member, quest line or voice take
// is borrowed. Each greeting is for a different meeting on foot.
import type { Pose } from '../../crowd/poses';
import type { Thing } from '../../crowd/things';
import type { RGB } from '../../town/clothes';
import type { Handle } from '../parts/wire';

export interface Gesture { pose: Pose; holds: Thing[] }
export interface Regular {
  name: string;
  level: number;
  after?: string;
  coat: RGB;
  trim: RGB;
  habit: Gesture;
  carry: Gesture;
  hold: Gesture;
  /** What one sees now, and when the late crew comes on. */
  shifts: readonly [string, string];
  meetings: readonly [string, string, string];
  offer: string;
  start: string;
  solo: string;
  finish: string;
  done: string;
  late?: string;
}
const hand = (pose: Pose, ...holds: Thing[]): Gesture => ({ pose, holds });

export const regulars: Record<Handle, Regular> = {
  'tin-cup': {
    name: 'Tin Cup', level: 1, coat: [.38,.074,.025], trim: [.82,.64,.33],
    habit: hand('cup', 'bowl'), carry: hand('bowl', 'bowl'), hold: hand('eat', 'bowl', 'sticks'),
    shifts: ['sorting bowls for the train crew', 'taking tea to the square'],
    meetings: [
      'Hear the rattle? I keep the chip in the cup. It tells me when I’m running.',
      'One lid short again. I’ll keep the soup under my coat.',
      'Two lids today. They asked for the chipped cup by name.',
    ],
    offer: 'Take the hot tray. I’ll take half. The driver gets cold soup if we dawdle.',
    start: 'Lift half the order', solo: 'Stack both bowls', finish: 'Serve the driver',
    done: 'Steam on the window. The driver’s still eating.', late: 'The driver got cold soup. I owe her the first bowl next time.',
  },
  hem: {
    name: 'Hem', level: 2, coat: [.02,.16,.39], trim: [.69,.86,.74],
    habit: hand('fold'), carry: hand('bag','bag'), hold: hand('grips'),
    shifts: ['rolling cloth for the lift', 'fitting a patch on the awning'],
    meetings: [
      'One sleeve up. The other tells me what colour we’re making.',
      'Put that blue edge in the sun. You can see every old stitch.',
      'I kept the seam outside. They can find the repair from the stair now.',
    ],
    offer: 'Free the hanging roll. I’ll catch it before the dye eats the dry edge.',
    start: 'Release the roll', solo: 'Catch the roll in the sling', finish: 'Draw the seam tight',
    done: 'Dry all the way along. Look for this seam at the market.',
  },
  'long-step': {
    name: 'Long Step', level: 1, coat: [.21,.13,.075], trim: [.76,.044,.018],
    habit: hand('over'), carry: hand('cart','cart'), hold: hand('push'),
    shifts: ['weighing a second load', 'bringing the empty cart back'],
    meetings: [
      'One red shoe. My brother takes the other shift.',
      'He tied that lace himself. I can get up the stair without stopping.',
      'Two pairs on the sill now. For once we can walk home together.',
    ],
    offer: 'Set the brake while I brace the far wheel. The tea tins bruise easily.',
    start: 'Release the near brake', solo: 'Wedge the far wheel', finish: 'Set the wheel chock',
    done: 'There. No dents. You can hear the leaves slide.',
  },
  chalk: {
    name: 'Chalk', level: 4, coat: [.032,.13,.12], trim: [.78,.74,.62],
    habit: hand('fold'), carry: hand('bag','bag'), hold: hand('points'),
    shifts: ['marking the school stair', 'checking the last satchel'],
    meetings: [
      'One arc on my cuff per landing. Easy to lose count with a bag on each arm.',
      'The smallest one drew an extra arc. That’s her window.',
      'She carries her own bag now. I still walk the stair with her.',
    ],
    offer: 'Follow my chalk round the stair. I’ll take the last bag to the landing.',
    start: 'Hand over the satchel', solo: 'Rig the bag hook', finish: 'Match the chalk arc',
    done: 'Same height as the sill. She can reach her bag from here.',
  },
  'spare-coil': {
    name: 'Spare Coil', level: 4, coat: [.055,.16,.215], trim: [.79,.34,.047],
    habit: hand('winds'), carry: hand('bag','bag'), hold: hand('pressed'),
    shifts: ['testing a stiff radio knob', 'bringing a repaired dial back'],
    meetings: [
      'The knob has a dead spot. Keep your thumb on it while I go round.',
      'The old fan makes the needle jump. I’ve wound the spare a little tighter.',
      'Hear that? Just the fan. It finally has a line of its own.',
    ],
    offer: 'Try the spare contact. I’ll keep it shut while you check the second lamp.',
    start: 'Turn the spare contact', solo: 'Latch the spare contact', finish: 'Test the second lamp',
    done: 'Both steady. Leave the old knob at the radio repair bench.',
  },
  reed: {
    name: 'Reed', level: 7, after: cityHours.stair, coat: [.045,.22,.21], trim: [.74,.70,.5],
    habit: hand('pole','pole'), carry: hand('bag','bag'), hold: hand('shields'),
    shifts: ['drying a cloth on the ferry pole', 'taking the inner quay with the wet post'],
    meetings: [
      'Once round the pole for my cloth. Twice for a letter that’s taken water.',
      'We dried the stamps first. The ink ran into a picture of the river.',
      'A picture came back today. That little wave is me.',
    ],
    offer: 'Untie the wet post. I can carry it flat so the addresses stay clear.',
    start: 'Lift the wet parcel', solo: 'Slide the parcel onto a board', finish: 'Hang the letters to dry',
    done: 'All the names made it. Wave when you see my cloth across the water.',
  },
  'small-hours': {
    name: 'Small Hours', level: 7, after: cityHours.stair, coat: [.125,.072,.19], trim: [.33,.37,.48],
    habit: hand('strap'), carry: hand('behind'), hold: hand('hears'),
    shifts: ['tying my slippers up by the low beds', 'bedding a peg on the upper row'],
    meetings: [
      'Slippers in the belt. The third plank squeaks even through felt.',
      'I marked the loud ones with a knot. Keep on the side with no knots.',
      'She slept through a whole shift. Take the soft pair.',
    ],
    offer: 'Walk the soft side with me. I’ll wave down the next runner before the beds wake.',
    start: 'Step onto the felt', solo: 'Lay the felt runner', finish: 'Bed the loose peg',
    done: 'No spoon moved. Leave the felt where it is.', late: 'A spoon shook. We stopped in time. Try walking beside me next time.',
  },
  wax: {
    name: 'Wax', level: 7, after: cityHours.stair, coat: [.29,.058,.023], trim: [.68,.45,.11],
    habit: hand('cup','bowl'), carry: hand('shields'), hold: hand('shields'),
    shifts: ['catching ash on the lid', 'bringing a light to the paper door'],
    meetings: [
      'That hiss is ash on the tin. Two hands to keep a wick out of this draft.',
      'I turned the lid over. The soot shows which side the wind came from.',
      'The new screen holds. I can leave the light on the step now.',
    ],
    offer: 'Bring the wick to the threshold. I’ll shield it with the lid.',
    start: 'Lift the covered wick', solo: 'Close the wind guard', finish: 'Lower the lid at the door',
    done: 'A clean flame at the door. That’s as far as I take it.',
  },
  offcut: {
    name: 'Offcut', level: 10, after: cityHours.river, coat: [.18,.085,.046], trim: [.8,.22,.042],
    habit: hand('fold'), carry: hand('strap'), hold: hand('up'),
    shifts: ['matching the batch by its test strip', 'bringing moulds back along the cold road'],
    meetings: [
      'A short strip cools first. I scratch the batch into the end.',
      'That split is in the stamp. The metal’s sound.',
      'They left the stamp on the bracket upstairs. I can find it with my thumb.',
    ],
    offer: 'Match the strip at the pour line. Step clear with me so they can fill the bracket mould.',
    start: 'Show the batch strip', solo: 'Match the strip to the mould', finish: 'Fit the cool bracket',
    done: 'A clear stamp on the bracket. The upstairs crew can take it now.',
  },
  'hook-eye': {
    name: 'Hook Eye', level: 13, after: cityHours.station, coat: [.12,.21,.09], trim: [.71,.41,.075],
    habit: hand('winds'), carry: hand('strap'), hold: hand('grips'),
    shifts: ['counting knots with my thimble', 'returning the line under the houses'],
    meetings: [
      'The brass thimble clicks at every knot. Tell me if I miss one.',
      'There’s a child downstairs counting the clicks with me.',
      'Now she answers with a spoon. That’s how we know the line’s still tight.',
    ],
    offer: 'Pass me the loaded end. I’ll take the strain until you reach the next cleat.',
    start: 'Pass the loaded end', solo: 'Lock the rope catch', finish: 'Belay at the next cleat',
    done: 'The plank’s level. I can let go now.',
  },
  'paper-bird': {
    name: 'Paper Bird', level: 16, after: cityHours.supper, coat: [.035,.20,.35], trim: [.63,.055,.032],
    habit: hand('fan','fan'), carry: hand('pockets'), hold: hand('points'),
    shifts: ['testing the tail along the low roof', 'running back past the windbreak'],
    meetings: [
      'I tie the tail twice. One knot comes out at a run.',
      'You can hear the second gust in the paper. That’s the one to take.',
      'Two tails today. I brought a spare so we can go again.',
    ],
    offer: 'Race me along the roof. Touch the striped post first. Keep the low way if the gust dies.',
    start: 'Start the roof race', solo: 'Start a solo time', finish: 'Touch the striped post',
    done: 'You got there first. Another run?', late: 'My post. Watch the tail lift on the second gust. Race again?',
  },
  'last-leaf': {
    name: 'Last Leaf', level: 16, after: cityHours.supper, coat: [.062,.175,.028], trim: [.73,.65,.27],
    habit: hand('fold'), carry: hand('behind'), hold: hand('chats'),
    shifts: ['sharpening shears at the wall', 'setting the water jars by the stair'],
    meetings: [
      'A leaf held by the stalk should cut under its own weight.',
      'We keep the small pair here for the last picking.',
      'I left the seat facing the cable. There’s room for two.',
    ],
    offer: 'Try the small shears. Sit with me while we watch the high cable.',
    start: 'Inspect the sail by the shears', solo: 'Test the shears on spare cloth', finish: 'Rest beside the wall',
    done: 'Listen a moment. The cable carries every footstep.',
  },
};

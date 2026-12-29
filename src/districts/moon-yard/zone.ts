import { neighbours } from '../../zone/rooms/street/neighbours';
import type { Goes } from '../../zone/people';
import { houses } from './shapes';
import { street, work } from './site';

const district = neighbours(street, houses(), {
  'six-bars': ['drawers', 'A spare signal', 'Find the short brass bar',
    'The short one goes above the armrest. Count from the bottom.',
    'Four to call them in. A short flash to let them go.'],
  'milk-can': ['scales', 'The first delivery', 'Balance the enamel cans',
    'I weigh the cans empty. The blue one has two bottoms after the repair.',
    'There should be enough milk for the cooks and the small ones upstairs.'],
  shutter: ['song', 'Before the bell', 'Listen for the third knock',
    'One knock for the yard, two for the light. The third is my father letting me know he’s home.',
    'He still knocks the same way every night.'],
  paste: ['home', 'A wooden spoon', 'Ask about the white mark',
    'My son rests the spoon here every time. Rice paste hardens like bone on the rim.',
    'When it comes off in a strip, the sheet is dry enough to hang.'],
  shadow: ['paper', 'A hare of paper', 'Fit the shadow to its frame',
    'Leave the long ears above the rim. She runs when the moon turns.',
    'That shadow is the first thing the children look for on the bridge.'],
  lamp: ['home', 'Left in the window', 'Ask who needs a lamp',
    'My brother works the late shift. He can see this light from the platform.',
    'He takes the long way so he can count them all.'],
  rack: ['tea', 'While the paper dries', 'Wet the tea leaves',
    'Put the kettle on as you hang the paper. Pour when the edges curl.',
    'The tea lasts about as long as it takes to finish a lamp.'],
  family: ['home', 'An extra plate', 'Ask about the small cake',
    'We bake a little one for the child who cuts the paper circles.',
    'She gave it to her sister and asked me for the tin. She wants to draw round it.'],
});

// Routes are on opposing galleries. These loops use the real thresholds
// twice and leave both the fight mat and the northern bench clear.
function carrier(id: string, west: boolean, hours: [number, number]): Goes {
  const [p, q] = west ? [work[13]!, work[14]!] : [work[3]!, work[5]!];
  return { id, is: west ? 'moon-maker' : 'yard-tutor', name: west ? 'Mrs Ka' : 'Master Yu', voice: west ? 'granny' : 'bun',
    hours, pace: west ? .87 : 1.13, carries: west ? 'parcel' : 'crate',
    dye: { coat: west ? [.23, .16, .063] : [.034, .19, .171], trim: [.54, .243, .083], legs: [.093, .057, .024] },
    along: [p.door, p.at, p.back!, q.back!, q.at, q.door],
    stops: [{ at: 1, secs: 11, does: 'watch', facing: p.facing }, { at: 4, secs: 14, does: west ? 'wash' : 'wave', facing: q.facing }] };
}
export const zone = { ...district, people: { stands: district.people?.stands ?? [],
  rounds: [carrier('paper-frames', true, [6, 13]), carrier('paper-rolls', true, [15, 18]),
    carrier('yard-ropes', false, [11, 17]), carrier('yard-fuses', false, [19, 23])] } };

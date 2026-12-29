// An order has two ways across and a separate decision about tomorrow.
// A line interruption never changes that decision or starts a deadline.
import { line } from '../../../rides/city-train';
import { settledBy } from '../../city/district';
import hours from '../../../../story/city-hours.json';
import type { Work } from '../work';

export const open = () => settledBy().includes(hours.rent) && !line.taken && !line.wanted;
export const EMPTY = 'tale/kitchen-line/empty-stop';
export const supper: Work = {
  id: EMPTY, name: 'The Empty Stop', kind: 'side', first: 'boil',
  turns: {
    boil: { at: 'pot', word: 'A bowl for a blank window',
      hint: 'Po-ying keeps lifting the lid. “No door on that side. No name on the slip. But every time he runs by, the boy looks in my pot.”',
      acts: [{ label: 'Save him a bowl', next: 'flame', who: 'po-ying', load: 'broth',
        reply: '“One bubble at a time. Turn it down till you can see the oil come together.”' }] },
    flame: { at: 'pot', word: 'Turn the boil down', direct: true,
      hint: 'At the pot against the pier. Turn the brass ear left to a single bubble, then catch it.',
      tool: { kind: 'dial', start: 3, stops: ['out', 'one bubble', 'a ring', 'rolling boil'], aim: 1, do: 'Set the flame' },
      acts: [{ label: 'Simmer', next: 'punch', load: 'punched-slip',
        reply: 'The paper lifts. A hole at each end, clean paper in the middle. Follow it round the pier to the west window.' }] },
    punch: { at: 'ticket', word: 'Lay the slip over the stops',
      hint: 'Look up at the west corner of the pier. Two pinholes let light through. The three stop marks read clock, blank, ladle. Which one stays dark?',
      acts: [{ label: 'The clock', tryAgain: 'Light through the clock. That is where they take the empties.' },
        { label: 'The blank stop', next: 'side', load: 'runner', who: 'yan',
          reply: 'Two holes fit two pins. The blank lies over a thumbprint. “Yan. He wrote the slip for himself.”' },
        { label: 'The ladle', tryAgain: 'Daylight through the ladle. That one is our own kitchen.' }] },
    side: { at: 'ticket', word: 'Send Yan his supper',
      hint: '“He takes the bowls over, brings the lids back. Eats the skin off the ladle in between. Which way will you go?”',
      acts: [{ label: 'Use the high window', note: 'Hook up twice by the gate. Take the short cord east of the bowl lift.',
        next: 'call', load: 'sealed', reply: 'From the square, look up into the steam by the gate. Two irons to the roof. Find the short cord marked with two rings.' },
        { label: 'Walk through the kitchens', note: 'Follow the covered passage north. No train to catch.', next: 'cover', load: 'hot' }] },
    call: { at: 'cord', word: 'Signal the blank stop',
      hint: 'Hook up twice by the gate. Face the tracks. Left of the round lift, pull the short cord with two rings. The bell waits for you.',
      acts: [{ label: 'Pull the order cord', next: 'pass', load: 'sealed',
        reply: 'Watch for the white sleeve. Hold the cord when the car stops. Miss it and Yan will meet you under the station clock.' },
        { label: 'Take the covered way instead', next: 'cover', load: 'hot' }] },
    pass: { at: 'cord', word: 'Send the covered bowl', manual: true,
      hint: 'Back to the roof cord beside the lift. Pull when the white sleeve reaches out, or send word to the clock.',
      acts: [{ label: 'Pull', next: 'supper', load: 'empty',
        reply: 'One hand takes it. A second sends the lid back. From the street below, Yan calls you over to the last table before the clock.' },
        { label: 'Meet at the clock', next: 'late', load: 'hot',
          reply: 'The bowl stays warm. Take it west under the station clock.' }] },
    late: { at: 'clock', word: 'Pass it under the clock', direct: true, hold: .55,
      hint: 'The bowl is still covered. Take it west to the station door at street level.',
      acts: [{ label: 'Pass', next: 'supper', load: 'empty',
        reply: 'Yan holds it in both palms. “Stay for a bite. Last table on the station side.”' }] },
    cover: { at: 'gate', word: 'Tuck the cloth under the rim', direct: true, hold: .62,
      hint: 'Go north from the square through the gate at street level. Stop by the left wall, out of the wind.',
      acts: [{ label: 'Fold', next: 'window', load: 'wrapped', reply: 'Find the first pair of steamers just outside the gate in the cooks’ yard.' }] },
    window: { at: 'yard', word: 'Hand it through the yard window', direct: true,
      hint: 'At the first stall out of the gate, hold the bowl until the other hand takes it.',
      tool: { kind: 'bell', stops: ['steam', 'sleeve', 'open hand', 'sleeve'], aim: 2, do: 'Pass the bowl', pace: .94 },
      acts: [{ label: 'Pass', next: 'supper', load: 'empty',
        reply: 'A hand slips through the steam. “Save me a place. Last table on the station side.”' }] },
    supper: { at: 'leaf', word: 'A place for the runner',
      hint: 'Last round table before the station. Yan lifts the lid. “First time I’ve sat down to eat my own dinner. Where do I take the next one?”',
      acts: [{ label: 'Send a stack to The Well', choice: 'relay', note: 'Keep the window running. Look for the marked dishes by the 211 m kitchen.',
        reply: 'Yan ties three bowls together. “If I bring back three clean ones, fill four.”' },
        { label: 'Set out the folding table', choice: 'table', note: 'Keep this end open to the night porters. Yan takes the last seat.',
          reply: 'Po-ying unhooks the leaf. The first porter puts an elbow on it and falls asleep.' }] },
  },
};

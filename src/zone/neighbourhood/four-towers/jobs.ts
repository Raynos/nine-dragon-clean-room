import { DAY } from '../../clock';
import type { Turn, Work } from '../work';

export const LIDS = 'job/four-towers/lids', WHEELS = 'job/four-towers/trolley';
export const lids: Work = {
  id: LIDS, name: 'The Name on the Pot', kind: 'job', first: 'look',
  turns: {
    look: {
      at: 'mark', word: 'A lid in the net',
      hint: '“Thirty years at the stove,” Sze-wai says. “The house calls her Cook. She stamped her name under four lids, a letter for each dish.”',
      acts: [{ label: 'Make a rubbing of the soup lid', who: 'sze-wai', next: 'fish', load: 'P',
        reply: 'A P. A gardener’s note on the handle says a fish went to the split flag by the green door.' }],
    },
    fish: {
      at: 'bowl', word: 'Roll the fish lid', direct: true,
      hint: 'P for the soup. At the white steps beside the green door, roll the fish lid into the light.',
      tool: { kind: 'dial', stops: ['handle', 'dent', 'stamp', 'rust'], aim: 2, do: 'Take the rubbing' },
      acts: [{ label: 'Press', next: 'greens', load: 'PI', reply: 'One upright stroke between two bars. I. The greens went to the next tower.' }],
    },
    greens: {
      at: 'spoon', word: 'Rub the brass ridge', direct: true, hold: .53,
      hint: 'P, I. The green handle lies against the next set of white steps, north of the little door.',
      acts: [{ label: 'Rub', next: 'tea', load: 'PIN', reply: 'An N in the steam. A tea stain runs back into the service lane.' }],
    },
    tea: {
      at: 'pot', word: 'Align the tea stain', direct: true,
      hint: 'P, I, N. Go through the green door. Find the missing lid beyond the soup hatch. Roll the stained rim against the pot.',
      tool: { kind: 'dial', stops: ['spot', 'half moon', 'ring'], aim: 1, start: 2, do: 'Copy the last letter' },
      acts: [{ label: 'Copy', next: 'name', load: 'PING', reply: 'A G. Four outlines on the paper. Put her name on the kitchen rack by the door.' }],
    },
    name: {
      at: 'rack', word: 'Hang the cook’s name',
      hint: 'At the rack inside the green door, hang the lids in the order the dishes went out. Soup, fish, greens, tea.',
      acts: [{ label: 'Pang', tryAgain: 'The fish lid has one upright, with a crossbar at each end. Look again.' },
        { label: 'Ping', choice: 'ping', reply: '“Ping!” The girl under the counter says it first. The cook takes off her apron and gives her a bowl.' },
        { label: 'Pong', tryAgain: 'The round mark is a tea stain. Hold the fish lid up to the window instead.' }],
    },
  },
};

export const evening = (hour: number): boolean => hour >= 17 || hour < 2;
const lengths = ['the close bridge', 'the far bridge'];
const choose = (which: number) => [{
  label: 'Use the watched passage', next: 'short',
  note: 'Keep the tin out of the mirror. A glint costs a pause.', load: 'bare', who: 'yau',
}, {
  label: 'Take the public hatch', next: 'cover',
  note: 'Collect a cover past the pantry. Take the long way round by ' + lengths[1 - which] + '.', load: 'bare', who: 'yau',
}];
const leg = (at: string, next: string, hint: string, second: string, other: string): Turn => ({
  at, manual: true, word: 'Take the trolley brake', hint,
  acts: [{ label: 'Wheel it through', next }], later: [{ at: second, hint: other }],
});

export const trolley: Work = {
  id: WHEELS, name: 'An Empty Return', kind: 'job', first: 'take',
  // Orders post at five. Even a pair of perfect runs at the ends of one
  // night cannot collect two wages. A cart already out can finish by day.
  again: DAY * .5,
  turns: {
    take: {
      at: 'lead', manual: true, word: 'One trolley left',
      hint: 'Yau tilts a bright lid. “See that flash? The door guard can too. Tonight he has the close bridge. The public hatch leads round the other way.”',
      acts: choose(0), later: [{ hint: '“They moved him. The far bridge has the mirror tonight. Take the short cut if you can catch the shutters.”', acts: choose(1) }],
    },
    short: leg('lead', 'guard', 'Take the bare trolley south to the last through room by the pantry.', 'lead',
      'Take the bare trolley north to the next through room, by the three brass stripes.'),
    guard: leg('near', 'shine', 'Behind the pantry, turn north. Cross at the close bridge when the mirror turns.', 'cut',
      'Go through to the rear. Take the far bridge when the mirror turns.'),
    shine: leg('south', 'park', 'Turn north on the far bank and put the cart in the striped passage by the blue apron.', 'north',
      'Take the rear rail north. Stop inside the last striped passage.'),
    cover: {
      at: 'lead', word: 'Wheel to the public hatch', manual: true,
      hint: 'Turn south. The hatch just beyond the pantry keeps a spare cloth.',
      acts: [{ label: 'Park by the cloth', next: 'wrap' }],
    },
    wrap: {
      at: 'drape', word: 'Pull down a cover', direct: true,
      hint: 'At the public hatch, draw the cloth far enough to cover the cups but keep it out of the wheels.',
      tool: { kind: 'dial', stops: ['folded', 'half bare', 'cups hidden', 'wheels caught'], aim: 2, do: 'Tie off' },
      acts: [{ label: 'Tuck it in', next: 'long', load: 'wrapped' }],
    },
    long: leg('drape', 'cloth', 'Go back north to the kitchen passage with the three stripes.', 'drape',
      'Go south, into the last through room past the public hatch.'),
    cloth: leg('cut', 'quiet', 'Turn north behind the kitchens. Keep the cover on to the far bridge.', 'near',
      'Turn north behind the kitchens. Keep the cover on to the close bridge.'),
    quiet: leg('north', 'park', 'Cross, then turn south on the far bank. Stop inside the striped passage by the blue apron.', 'south',
      'Cross and turn north along the far rail to the last striped passage.'),
    park: {
      at: 'fold', word: 'Set the brake', direct: true, hold: .55,
      hint: 'At the striped passage, tuck the brake under the wheel. Leave the handle for the next shift.',
      acts: [{ label: 'Brake', choice: 'blue', reply: 'One blue apron falls over the handle. Tomorrow the other door takes the empties.' }],
      later: [{ at: 'pass', acts: [{ label: 'Brake', choice: 'white', reply: 'Pui hangs a white cuff on the brake. The next trolley comes back by the other bridge.' }] }],
    },
  },
};

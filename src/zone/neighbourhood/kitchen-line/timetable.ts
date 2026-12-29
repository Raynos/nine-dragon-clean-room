import type { Work } from '../work';

export const BLANK = 'secret/kitchen-line/timetable';
// A trail to an existing find. Never write the keepsake claim, even if
// the player read the paper before opening the box or found it long ago.
export const timetable: Work = {
  id: BLANK, name: 'A Seat Across the Tracks', kind: 'secret', first: 'joint',
  turns: {
    joint: { at: 'joint', word: 'A hiss between the rivets',
      hint: 'A twist of red cloth lifts with the steam. Two short puffs and a long one. A strip of paper points back towards the gate.',
      acts: [{ label: 'Follow the paper', next: 'high', load: 'corner', reply: 'Go west to the open side of the gate. Hook the low iron and then the roof. Look back at this joint.' }] },
    high: { at: 'air', direct: true, hold: .52, word: 'Turn the stained corner',
      hint: 'A torn corner flaps just west of the roof stove. Turn it over.',
      acts: [{ label: 'Turn', next: 'cross', load: 'times', reply: 'Two short bars. One long. Look south through the steam and swing under the rails to the other roof.' }] },
    cross: { at: 'other', word: 'Match the rivets',
      hint: 'The far stove has the same paper wrapped round its leg. Which marks did the joint make?',
      acts: [{ label: 'One long, one short', tryAgain: 'An old fare. Try the other edge.' },
        { label: 'Two short, one long', next: 'unfold', load: 'address', reply: '“Behind the last cook.” Back down in the north yard, look behind the last stove against the houses.' }] },
    unfold: { at: 'sheet', direct: true, hold: .78, word: 'Unfold the stained timetable',
      hint: 'Unfold the timetable behind the last cook. The box is still yours to open.',
      acts: [{ label: 'Unfold', choice: 'seat', reply: 'No fare and no time at the blank stop. In the fold, “Come hungry. I’ve kept you a place on the other side.”' }] },
  },
};

// The work book follows every handoff. All actions are on the street,
// so the hour, the moving pieces and the other users of the bridge get a say.
import type { Turn, Work } from '../work';
import { CHUTE, HINGE, MAP, RUN, folds } from './fitter';
import { addresses, type Site } from './stops';

type Stop = Omit<Turn, 'manual' | 'at'> & { at: Site };
const outside = (t: Stop): Turn => ({ ...t, manual: true });

export const door: Work = {
  id: HINGE, name: 'The Door That Opens Out', first: 'sample', kind: 'side',
  turns: {
    sample: outside({
      at: 'bench', word: 'Watch Yuen fit a door',
      hint: '“Runs like butter on the bench. But my brother came up those nine steps with a tray and I had to buy him six new bowls.”',
      acts: [{ label: 'Borrow a stub of chalk', who: 'yuen', next: 'start', load: 'chalk',
        reply: 'Yuen draws a cross on the stair lip. “Start here. Show me how much room he has.”' }],
    }),
    start: outside({
      at: 'stair', word: 'Chalk the stair lip', hold: .46,
      hint: 'By the nine steps on the west bridge. Start at the white cross on the flat, beside the sample door. Yuen works six to nine.',
      acts: [{ label: 'Mark the cross', next: 'sweep', load: 'start', reply: 'Turn in from the cross. Trace the curve to the brass stop at the other end.' }],
    }),
    sweep: outside({
      at: 'arc', word: 'Sweep in to the stop', hold: .56,
      hint: 'By the nine steps, follow the arc in from the stair lip. Hold at the brass stop near the bench.',
      acts: [{ label: 'Trace the arc', next: 'ask', load: 'sweep', reply: 'A whole shoe over the top step. Ask the porter on the other side to show you the turn.' }],
    }),
    ask: outside({
      at: 'load', word: 'Ask for a loaded turn',
      hint: 'Across the top of the nine steps, ask the porter with the tray to try the turn.',
      acts: [{ label: 'Keep both hands on the tray', next: 'pin', who: 'porter', load: 'tray',
        reply: '“Mind the white bit. I can’t see my feet under this lot.” Watch his turn, then meet Yuen at the pin.' }],
    }),
    pin: outside({
      at: 'pin', word: 'Seat the hinge pin',
      hint: 'Watch the tray turn by the nine steps. Tap at the sample frame when the two brass marks meet. The pin slides more slowly in rain.',
      acts: [{ label: 'Seat the pin', next: 'fit', load: 'cut',
        reply: 'One tap. The leaf swings the other way and the bowls go by without a sound. Yuen has the offcut at the bench.' }],
    }),
    fit: outside({
      at: 'bench', word: 'Put the sample to use',
      hint: 'Yuen lays the panel flat. “My brother waits for the last train with a bowl in his lap. Saan crosses the whole bridge for a single parcel. You tell me.”',
      acts: [
        { label: 'A folding table for the wait', choice: 'table', note: 'West end of the bridge, by the waiting rail.', hold: .42,
          reply: 'Yuen drops two legs into the old pin holes. At the west end a seat chart goes down under the first bowl.' },
        { label: 'A shelf for Saan’s parcels', choice: 'shelf', note: 'Across from the steps on the outer rail.', hold: .42,
          reply: 'The hinges take the weight of three sacks. Saan eats a hot bun in the time the new shelf saves.' },
      ],
    }),
  },
};

export const letter: Work = {
  id: CHUTE, name: 'A Letter Edgewise', kind: 'job', first: 'jam',
  turns: {
    jam: outside({
      at: 'chute', word: 'A letter in the slot',
      hint: '“The envelope went straight through. Only there’s a button sewn inside. It’s hung on the lip under that little arch.”',
      acts: [{ label: 'Ease the chute loose', next: 'slide', who: 'saan', load: 'button',
        reply: 'Catch the brass tongue as it comes level with the slot. If it keeps slipping, let the second joint steady it.' }],
    }),
    slide: outside({
      at: 'chute', word: 'Catch the brass tongue',
      hint: 'Opposite the sorting room on Letter Walk. Press when the moving tongue centres under the arch. The joint settles if you wait.',
      acts: [{ label: 'Catch', choice: 'posted',
        reply: 'The button drops with a tick. “A spare for his good coat. I know that stitching. See the child west of here by the rail? We’ve got three more tags to sort.”' }],
    }),
  },
};

const clues = [
  ['A fan at one corner. “Blow on it before you drink,” says Saan.', 'Follow Letter Walk west to the hot buns. Match the fan on the rail across from tea.', 'Steam uncurls the fold. The bun seller slips a hot one in Saan’s bag.'],
  ['Two points like an open beak. “Always hungry by the time that train comes.”', 'Take the beak to the waiting rail, west end of the bridge by the nine steps.', 'Someone at the waiting rail has been saving half a pear for Saan.'],
  ['One square step in the paper. “You can count the other nine from there.”', 'The step goes to the rail across from the nine steps. Look east along that rail, before the gate.', 'A receipt for the porter. He sets his tray down and counts the folds for himself.'],
] as const;

function label(i: number): Stop {
  const fold = folds[i], [hint, reply] = clues[i];
  return { at: 'trace', word: 'A tag without a name', hint,
    acts: [{ label: 'Take the ' + fold + ' fold', next: 'carry', who: 'saan', load: fold, reply }] };
}
function carry(i: number): Stop {
  const fold = folds[i], [, hint, reply] = clues[i];
  return { at: addresses[i], word: 'Match the ' + fold + ' fold', hint, hold: .35,
    acts: [{ label: 'Lay one against the other', choice: fold, reply }] };
}
export const parcel: Work = {
  id: RUN, name: 'The Return Fold', kind: 'job', first: 'collect', requires: CHUTE, again: 420,
  turns: {
    collect: outside({ ...label(0), later: [label(1), label(2)] }),
    carry: outside({ ...carry(0), later: [carry(1), carry(2)] }),
  },
};

export const rubbing: Work = {
  id: MAP, name: 'The Fitter’s Fold', kind: 'secret', first: 'snag',
  turns: {
    snag: outside({
      at: 'kite', word: 'Read the caught kite',
      hint: 'Its tail is stuck under the chip in the rail. Folded like a crate lid. A child has written “Watch out for the toll men” along the edge.',
      acts: [{ label: 'Turn up the tail', next: 'up',
        reply: 'The toll men fight for the yard one landing up, west of the stair. Once it’s quiet, follow the tail. Hop east to the marked lid.' }],
    }),
    up: outside({
      at: 'crate', word: 'Copy the mark on the lid',
      hint: 'The toll men work the west yard on the third landing. When it’s quiet, follow the torn tail. Tap jump towards the stair to reach the high carton.',
      acts: [{ label: 'Press the paper down', next: 'finger', load: 'lid',
        reply: 'Two charcoal strokes like a child’s fingers walking. Follow Letter Walk east past the paper shop. A child is drawing by the rail.' }],
    }),
    finger: outside({
      at: 'trace', word: 'Follow a drawing finger',
      hint: 'On Letter Walk the child traces a parcel going up, then back along the gallery.',
      acts: [{ label: 'Follow the turn', next: 'wash', load: 'paper',
        reply: 'Take the scaffold stair up from Letter Walk. On the first gallery go west past the stalls to the blue washing. Look between the sheets.' }],
    }),
    wash: outside({
      at: 'wash', word: 'Rub the exposed joint', hold: .38,
      hint: 'On the first gallery west of the stalls. When the blue cloth parts, take a rubbing on the back of the arch.',
      acts: [{ label: 'Rub', choice: 'fold',
        reply: 'Three brass pins make a map you can fold. One tier up, east past the stair, the short fold points to a parcel against the wall.' }],
    }),
  },
};

export const work = [door, letter, parcel, rubbing];

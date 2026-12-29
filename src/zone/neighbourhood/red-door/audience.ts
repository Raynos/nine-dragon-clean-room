import type { Turn, Work } from '../work';
import { carried } from './conditions';

export const AUDIENCE = 'tale/red-door/audience';
const twoSides = (after: boolean): Turn => ({
  at: after ? 'rail' : 'wicket',
  word: 'Name the other waiter',
  hint: 'The umbrella closes into a spoon. A chipped green handle. Three chops, a laugh, then your first line. Who got to the punch line first?',
  acts: [
    { label: 'Fen, in the wings', tryAgain: 'Fen spreads two empty hands. A cleaver strikes the board behind the cloth.' },
    { label: 'Ah Tim, the cook', next: 'house', who: 'ah-tim',
      reply: 'Ah Tim. “The neighbours only hear the play on their way past. Start with the laugh and they stay for the whole thing. Even backwards.”' },
    { label: 'Po, with a brush', tryAgain: 'Po wipes the handle on a rag. The brush is blue. That other hand has a kitchen knife.' },
  ],
});
const house = (after: boolean): Turn => ({
  at: after ? 'rail' : 'wicket', word: 'Give the neighbours a show',
  hint: after ? 'There is room in the low yard to put it on again. What should hang here for the people on the road?' :
    '“I have one free hand between bowls. Where do we put the show?”',
  acts: [
    { label: after ? 'Tie the three leaves to the rail' : 'Take the screen to the lower kitchen', choice: 'screen',
      reply: 'Po stitches a bright window into the cloth. Below, the cook in the little window lifts a spoon as big as a boat.' },
    { label: after ? 'Polish the lids and hang them here' : 'Turn the lids up to the families', choice: 'lids',
      reply: 'A nose on one lid, a grin on the next. Turn the last one and an umbrella opens over the whole face.' },
  ],
});

function rehearsal(after: boolean): Work['turns'] {
  return {
    spare: {
      at: after ? 'rail' : 'flats', word: after ? 'Three loose panels' : 'Laughter behind the flats',
      hint: after ? 'Three paper leaves, tied up out of the rain. A waiter, a spoon, an umbrella. There’s a part for a second waiter in Fen’s hand.' :
        'A laugh comes through the wall before the joke. Fen puts a wooden spoon in your hand. “Do the waiter for me. Just this once.”',
      acts: [{ label: after ? 'Unfold the waiter' : 'Take the spare part', next: 'rib', who: 'fen', load: 'waiter',
        reply: '“Waiter! There’s rain in my soup!” Someone on the other side has already answered. Bring the two players into view.' }],
    },
    rib: {
      at: after ? 'rail' : 'flats', word: after ? 'Unfold the spoon' : 'Draw the first screen',
      hint: after ? 'At Station Road’s railing by the stair to Red Door, bring the spoon to the notch on the first leaf.' :
        'Draw the screen until the spoon falls across the waiter’s palm. Work the little brass hinge by the flats.',
      direct: true, tool: { kind: 'dial', stops: ['cuff', 'palm', 'thumb', 'elbow'], aim: 1, start: 3, do: 'Pin here' },
      acts: [{ label: 'Set the pin', next: 'shade', load: 'spoon',
        reply: 'A second hand holds a spoon. Something is opening above it. Catch the umbrella when it fills the other pane.' }],
    },
    shade: {
      at: after ? 'rail' : 'flap', word: after ? 'Unfold the umbrella' : 'Open the second screen',
      hint: after ? 'Hold the third panel when the umbrella fills its window. The little screen hangs beside the stair from Station Road.' :
        'Down the wall towards the big doors, catch the umbrella at full stretch. Hold the catch to wait.',
      direct: true, tool: { kind: 'bell', stops: ['handle', 'ribs', 'open umbrella'], aim: 2, pace: .86, do: 'Catch' },
      acts: [{ label: 'Catch', next: 'waiter', load: 'umbrella',
        reply: '“Then open your spoon!” The little umbrella shuts. The punch line first, the complaint last. A knife keeps time.' }],
    },
    waiter: twoSides(after), house: house(after),
  };
}
const stage = rehearsal(false), road = rehearsal(true);
export const audience: Work = {
  id: AUDIENCE, name: 'The Audience Behind the Wall', kind: 'side', first: 'spare',
  get turns() { return carried(stage, road); },
};

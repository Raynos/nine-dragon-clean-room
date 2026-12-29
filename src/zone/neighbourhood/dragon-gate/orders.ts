// The Gate, the first stair landing and the two people who receive things from the square.
// These marks stay in the book while the Square's people and scenery are unloaded.
import type { Lane } from '../lanes';
import type { Turn, Work } from '../work';

const at = (x: number, z: number, y = 250.03) => ({ x, y, z });
export const stops = {
  // Stand beside the poles, clear of the bearers. From the near side of the
  // west pillar the crown and the measuring screen fit in the same view.
  bundle: at(-10.8, 143.77), pole: at(-4.31, 130.46), turn: at(-.3, 130.06), hall: at(1, 135.18, 250.11),
  eaves: at(-4, 131.75), bench: at(-4.68, 137.2, 250.11),
  net: at(4.38, 118.68, 231.58), market: at(8.8, 108.65, 226.05),
  tea: at(-12.77, 90.33), fruit: at(-6, 100.15), fryer: at(-12.8, 106.5), torn: at(-12.8, 119.6),
  // Under the first lamp by the gorge, then one pace out from Kwan in the tailors' lane.
  gate: at(-9, 86), terrace: at(-39, 173, 250.15), tailor: at(-22.66, 197.4, 250.15),
  awning: at(-9.6, 94.4), roof: at(-17.2, 94.4, 259.65),
};
export const PARADE = 'secret/dragon-gate/parade';
export const TORN = 'secret/dragon-gate/torn';
export const HEAD = 'tale/dragon-gate/head';
export const CART = 'job/dragon-gate/buns';
export const FRUIT = 'job/dragon-gate/oranges';
export const HANDLE = 'job/dragon-gate/handle';
export const SILK = 'secret/dragon-gate/programme';

const timing: Turn = {
  at: 'turn', word: 'Turn together', manual: true,
  hint: 'Stand by the pillar with the screen. Sing lowers the jaw. Turn when the shadow of the crown drops below the gold band.',
  acts: [
    { label: 'Steady', tryAgain: '“He’d take the door with him! Wait for the whole crown to clear the gold.”' },
    { label: 'Turn', next: 'keep', load: 'through', who: 'Sing' },
  ],
};

export const head: Work = {
  id: HEAD, name: 'A Head Too Tall', kind: 'side', requires: PARADE, first: 'bring',
  turns: {
    bring: {
      at: 'bundle', word: 'Lift the repaired head',
      hint: '“I put his old crown back. Now he’s taller than the door.” Sing points to the new gold stitches.',
      acts: [{ label: 'Walk with the two bearers', next: 'pole', who: 'Sing', load: 'head' }],
    },
    pole: {
      at: 'pole', word: 'Take the short pole', manual: true,
      hint: 'Round the west end of the temple. Take the short pole by the two trestles, left of the bronze bowl.',
      acts: [
        { label: 'Turn with the performers', next: 'turn', load: 'jaw', who: 'Sing' },
        { label: 'Rehearse slowly in the quiet', next: 'slow', load: 'jaw', who: 'Sing' },
      ],
    },
    turn: timing, slow: timing,
    keep: {
      at: 'hall', word: 'Set the head down',
      hint: 'Through the front doors. The head fits the turn, but the crown is too high for the indoor stand.',
      acts: [
        { label: 'Leave him under the eaves', note: 'Keep the old crown. Children can reach the jaw.',
          choice: 'eaves', reply: '“He eats paper oranges now. They’re making little ones in the Night Market.”' },
        { label: 'Unpin the crown for the hall', note: 'Let the old dancer use the head to teach.',
          choice: 'hall', reply: '“Try the turn with me at the bench. They’ll light his crown on Lantern Terrace.”' },
      ],
    },
  },
};

const oranges: Work = {
  id: FRUIT, name: 'Fruit by the net', kind: 'job', again: 420, first: 'take',
  turns: {
    take: {
      at: 'net', word: 'Catch the loose fruit', waits: -1,
      hint: '“A whole tray with one soft side. Go down one flight and ask what they’ll give me for it.”',
      acts: [{ label: 'Carry the bruised oranges', next: 'supper', load: 'oranges', who: 'Lai' }],
    },
    supper: {
      at: 'market', word: 'Trade the tray', waits: -1,
      hint: 'Cross the striped canvas to the iron stair. Go down to the Night Market counter at its foot.',
      acts: [{ label: 'A hot supper for Lai', choice: 'supper', reply: '“Warm peel for the broth. The good halves go in the buns.”' }],
    },
  },
};

export const buns: Work = {
  id: CART, name: 'Six buns to the gate', kind: 'job', again: 600, requires: PARADE, first: 'cart',
  turns: {
    cart: {
      at: 'fryer', word: 'Take the breakfast cart',
      hint: '“People are waiting for the car. Cut across after the tail or wait at Lai’s stall.”',
      acts: [{ label: 'Wheel six buns north', next: 'cross', load: 'six', who: 'Seven' }],
    },
    cross: {
      at: 'fruit', word: 'Cross with the cart', manual: true,
      hint: 'Take the west lane north to the oranges. Watch the gap between the tail and the queue.',
      acts: [{ label: 'Take the gap', next: 'serve', load: 'six' },
        { label: 'Squeeze through', next: 'serve', load: 'five', reply: '“Five for the queue, one for the dragon!”' }],
    },
    serve: {
      at: 'gate', word: 'Lift the steamer lid', direct: true, hold: .6,
      hint: 'Head for the waiting passengers inside the red gate. Lift the lid.',
      acts: [{ label: 'Serve breakfast', choice: 'served', reply: 'The line closes round the steamer. Someone sends a cup of tea back.' }],
    },
  },
};

const handle: Work = {
  id: HANDLE, name: 'The part he left', kind: 'job', requires: TORN, first: 'handle',
  turns: {
    handle: {
      at: 'torn', word: 'Pick up the torn handle',
      hint: 'There’s a strip of red leather under the west fruit stand. Someone has stitched a seven into it twice.',
      acts: [{ label: 'Keep the handle safe', next: 'back', load: 'handle' }],
    },
    back: {
      at: 'tea', word: 'Return the handle', direct: true,
      hint: 'Take the strip to Auntie Seven’s tea house, just east of the noodle shop. The purse can wait.',
      acts: [{ label: 'Give it back', choice: 'sewn', reply: '“My sister made those stitches. I can always make another purse.”' }],
    },
  },
};

const stitching: Work = {
  id: SILK, name: 'The missing sleeve', kind: 'secret', first: 'lining',
  turns: {
    lining: {
      at: 'tailor', word: 'Hold up the sleeve',
      hint: 'Light leaks through two rows of red stitching. The tailor points across the square towards the tea house.',
      acts: [{ label: 'Remember the double stitch', next: 'tab', load: 'lining' }],
    },
    tab: {
      at: 'awning', word: 'Pull the stitched tab', direct: true,
      hint: 'The thread runs up the eastern edge of the tea house.',
      acts: [{ label: 'Pull', next: 'programme', reply: 'A slit under the iron ring. Half a bill flutters on the far edge of the roof.' }],
    },
    programme: {
      at: 'roof', word: 'Unfold the torn programme', direct: true,
      hint: 'Use your line over the tea awning. Cross the tiles to the parcel.',
      acts: [{ label: 'Read', choice: 'read', reply: 'Nine names on the bill. A tenth, in pencil, for the one inside the head.' }],
    },
  },
};

export default {
  name: 'Dragon Gate Square', stops, work: [head, oranges, buns, handle, stitching],
  clues: [
    { at: 'eaves', word: 'Offer a paper orange', read: life => life.read(HEAD)?.choice === 'eaves'
      ? 'One child slips in a second orange. The other keeps count on the dragon’s teeth.' : undefined },
    { at: 'market', word: 'Look at the small heads', read: life => life.read(HEAD)?.choice === 'eaves'
      ? 'Each little crown has the same patch of green silk and a paper orange wedged in the jaw.' : undefined },
    { at: 'bench', word: 'Copy the old dancer', read: life => life.read(HEAD)?.choice === 'hall'
      ? '“Let the back heel go first. Now do it with your eyes on my shadow.”' : undefined },
    { at: 'terrace', word: 'Look up at the crown', read: (life, hour) => life.read(HEAD)?.choice === 'hall'
      ? hour >= 18 || hour < 6 ? 'Under the lit crown, two shadows turn on the flags.' : 'Green silk on the crown, warm wax on the stones.' : undefined },
    { at: 'tea', word: 'Ask after the purse', read: life => life.read(HANDLE)?.choice === 'sewn'
      ? 'A new canvas purse hangs from the old red strip.' : undefined },
  ],
} satisfies Lane;

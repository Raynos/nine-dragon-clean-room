import { nameOf } from '../../finds';
import type { Visit } from '../../visit';
import type { Work } from '../work';

export const hasBag = (visit: Visit) => visit.won.finds.includes(nameOf('four-towers', 'find', 'last-glass'));

export const ECHO = 'secret/four-towers/whisper', GLASS = 'secret/four-towers/nod';

export const whisper: Work = {
  id: ECHO, name: 'What the Wind Said', kind: 'secret', first: 'ask',
  turns: {
    ask: {
      at: 'whisper', word: 'Whisper into the brass horn',
      hint: 'A steward holds one finger to his mouth. “I can tell the far end which one of us has eaten. Say it into the rail.”',
      acts: [{ label: '“Keep a bowl for me.”', next: 'wind', load: 'keep', who: 'steward' },
        { label: '“I’ve eaten.”', next: 'full', load: 'fed', who: 'steward' }],
    },
    wind: {
      at: 'eaves', word: 'Listen beneath the roof', direct: true,
      hint: 'In the covered middle of the bridge the wind takes the last word.',
      acts: [{ label: 'Listen', next: 'hungry', reply: '“…for me.” A white ribbon snaps towards the clinic. At the far gate somebody draws breath.' }],
    },
    full: {
      at: 'eaves', word: 'Listen beneath the roof', direct: true,
      hint: 'In the covered middle of the bridge the wind takes the last word.',
      acts: [{ label: 'Listen', next: 'extra', reply: '“…eaten.” The wind has carried it to the clinic. A man at the far gate puts down a spoon.' }],
    },
    hungry: {
      at: 'reply', word: 'Hear the steward’s answer',
      hint: 'A steward takes down the other horn at the clinic end. “KEEP A BOWL FOR ME!” The whole bridge hears.',
      acts: [{ label: 'Take the waiting bowl', choice: 'kept', reply: 'Three people stand up. Each one thought the bowl was theirs. He brings three more.' }],
    },
    extra: {
      at: 'reply', word: 'Hear the steward’s answer',
      hint: 'The steward repeats “I’VE EATEN!” into the wind. Everyone on the bridge turns to look.',
      acts: [{ label: 'Let him have the extra', choice: 'shared', reply: 'He drinks with his back to the wind. A little rice sticks to the horn.' }],
    },
  },
};

export const glass: Work = {
  id: GLASS, name: 'Three Clipped Corners', kind: 'secret', first: 'snag',
  turns: {
    snag: {
      at: 'reel', word: 'A sheet in a film reel',
      hint: 'A clipped corner of ballroom linen is caught in the market reel. Three shadows like it move on the canopy over the green doors far below.',
      acts: [{ label: 'Wind in the laundry', next: 'one', load: 'three-clips', reply: 'The reel winds the linen off the awning. Go down by the water carriers’ hoist. Hook up from the trees by the third tower.' }],
    },
    one: {
      at: 'cord', word: 'Catch the first clip', direct: true, hold: .35,
      hint: 'The first shadow hangs at the north end of the canopy above Tower Road.',
      acts: [{ label: 'Lift', next: 'two', reply: 'A left-hand clip. Its shadow points south along the canopy.' }],
    },
    two: {
      at: 'hem', word: 'Match the second shadow', direct: true,
      hint: 'Two corners missing here. Match the second shadow when the cloth draws tight.',
      tool: { kind: 'bell', stops: ['loose', 'turning', 'taut'], aim: 2, do: 'Pin the hem' },
      acts: [{ label: 'Pin', next: 'three', reply: 'A white seam runs towards the last clip, at the southern edge.' }],
    },
    three: {
      at: 'tag', word: 'Read the third clip', direct: true,
      hint: 'The third shadow crosses an address in tiny letters.',
      acts: [{ label: 'Read', next: 'nod', load: 'last-glass', reply: '“Last glass, by the dancers.” Slip behind the laundry carts, ride the goods lift. Look for a bag by the far curved pane.' }],
    },
    nod: {
      at: 'pane', word: 'Return the silent nod', manual: true,
      hint: 'Open the bag by the last window. Look back across the floor. Someone in the staff gallery is waiting.',
      acts: [{ label: 'Nod', choice: 'nod', reply: 'The glass catches a row of heads dipping behind you. Even with the wind up, the greeting makes no sound.' }],
    },
  },
};

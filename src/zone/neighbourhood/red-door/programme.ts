import type { Work } from '../work';
import { carried } from './conditions';

export const PROGRAMME = 'secret/red-door/programme';
const before: Work['turns'] = {
  look: {
    at: 'slit', manual: true, word: 'Sight through the flats',
    hint: 'Look through both saw cuts at the great name.',
    acts: [{ label: 'Sight', next: 'paper',
      reply: 'Two cuts, one eye. A cage in the margin. On the stair below Red Door, stop at the barred landing two long flights down.' }],
  },
  paper: {
    at: 'ledge', direct: true, word: 'Open the folded paper', hold: .51,
    hint: 'At the barred landing down the stair below Red Door, find the fold in the wire.',
    acts: [{ label: 'Read', choice: 'backwards',
      reply: 'A programme printed back to front. Face it into the tin. “For the neighbours outside. Doors open at the end.”' }],
  },
};
const after: Work['turns'] = {
  look: {
    at: 'scar', manual: true, word: 'Sight through the flats',
    hint: 'Look through both saw cuts at the gap.',
    acts: [{ label: 'Sight', next: 'paper',
      reply: 'The cuts still meet. Open sky beyond them. Someone has scratched a trunk in the margin. Look beside the grove in the low paint yard.' }],
  },
  paper: {
    at: 'trunk', direct: true, word: 'Open the prop trunk', hold: .51,
    hint: 'In the low paint yard, find the folded programme under the lid by the grove.',
    acts: [{ label: 'Read', choice: 'backwards',
      reply: 'The old programme reads backwards, even here. In the polished tin the letters turn. “For the neighbours outside. Doors open at the end.”' }],
  },
};
export const programme: Work = {
  id: PROGRAMME, name: 'Doors Open at the End', kind: 'secret', first: 'look',
  get turns() { return carried(before, after); },
};

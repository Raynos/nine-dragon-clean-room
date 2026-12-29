import { DAY } from '../../clock';
import type { Act, Turn, Work } from '../work';
import { carried } from './conditions';

export const LINES = 'job/red-door/understudy', FIT = 'job/red-door/mask';
export const understudy: Work = {
  id: LINES, kind: 'job', name: 'Three Clear Lines', first: 'late',
  turns: {
    late: {
      at: 'dye', word: 'A late understudy',
      hint: 'Po has the colour pots out. “New boy can’t read our chalk marks. If he can see me from the wings I can give him his way in.”',
      acts: [{ label: 'Take the three cue cords', who: 'po', load: 'cords', next: 'knot',
        reply: '“Start here. Unroll my apron. From that slit you’ll see the way under the palace.”' }],
    },
    knot: {
      at: 'dye', word: 'Tie the apron back', direct: true, hold: .59,
      hint: 'Unroll the apron at the colour pots in the low paint yard. Hold its first cord in place.',
      acts: [{ label: 'Unroll', next: 'boat', load: 'two',
        reply: 'A white boat shows through the gap. Cross to the sea flat on the left of the little stage.' }],
    },
    boat: {
      at: 'sea', word: 'Lead the boat home', direct: true,
      hint: 'At the sea flat by the low stage, take in the line until the prow points at the paper moon.',
      tool: { kind: 'dial', stops: ['reef', 'foam', 'moon', 'cloud'], aim: 2, do: 'Pin the prow' },
      acts: [{ label: 'Pin', next: 'hatch', load: 'last',
        reply: 'The prow points through the moon to a painted grove. Across the yard, the last cord runs over the trees.' }],
    },
    hatch: {
      at: 'trees', word: 'Open the last sight line', direct: true,
      hint: 'At the grove in the low yard, hold for a gap between the painted branches. Give the new boy a clear way in.',
      tool: { kind: 'bell', stops: ['pine', 'path', 'bamboo', 'gate'], aim: 1, pace: 1.03, do: 'Tie back' },
      acts: [{ label: 'Tie back', choice: 'open',
        reply: 'One hand at the slit. A head at the moon. A foot comes through the grove on time, still in its bedroom slipper.' }],
    },
  },
};

export const players = ['the ferryman', 'the owl', 'the crab'] as const;
export const measures = ['long chin', 'round brow', 'wide cheeks'] as const;
export const cast = (occurrence: number) => (occurrence - 1) % players.length;
export const handLamp = (occurrence: number, cut: boolean) => cut || occurrence % 2 === 0;

function sizing(later: boolean): Work['turns'] {
  const at = later ? 'newBench' : 'bench';
  const request = (n: number): Turn => ({
    at, word: 'Fit a prop mask',
    hint: 'A brush turns towards the eye holes. “Tonight you’re fitting ' + players[n] +
      '. Watch the outline. A cut? Take the hand lamp. It throws the shadow the other way.”',
    acts: [{ label: 'Hang the blank', next: 'match', who: 'po', load: measures[n],
      reply: 'Lo slips a blank onto the pin. “The right shape has to hide the whole shadow.”' }],
  });
  const match = (n: number): Turn => {
    const acts: Act[] = measures.map((shape, i) => i === n ?
      { label: 'Use the ' + shape, next: 'fit', load: shape, reply: 'A clean edge. Draw the tape just tight enough to keep both eyes clear.' } :
      { label: 'Use the ' + shape, tryAgain: 'Light leaks around the ' + ['chin', 'brow', 'cheeks'][n] + '. Try the next blank.' });
    return { at, word: 'Read the silhouette', acts,
      hint: 'In the mask yard, look at ' + players[n] + ' in profile. Which edge of the blank must reach a little further?' };
  };
  const fit = (n: number): Turn => ({
    at, word: 'Adjust the eye band', direct: true,
    hint: 'At the mask yard lamp, ease the band until both eyes sit in the painted rings.',
    tool: { kind: 'dial', stops: ['small', 'medium', 'wide', 'loose'], aim: [1, 0, 2][n], start: 3, do: 'Knot the band' },
    acts: [{ label: 'Knot', next: 'dry', reply: later ?
      'The drying string now runs along the sea flat by the little stage in the low paint yard.' :
      'Take it towards Wen. The drying pin is on the case near the southern gate of the mask yard.' }],
  });
  const dry = (n: number): Turn => ({
    at: later ? 'lowPin' : 'case', word: 'Pin the mask to dry', direct: true, hold: .49,
    hint: later ? 'Pin the mask by the sea flat in the low paint yard. The fitting still holds.' :
      'Hang it on the case beside Wen at the southern end of the mask yard.',
    acts: [{ label: 'Hang', choice: ['boat', 'owl', 'crab'][n],
      reply: 'The shape on the wall turns its head. “I can see the front row!” A name is crossed off the list.' }],
  });
  function cycle(make: (n: number) => Turn): Turn {
    return { ...make(0), later: [make(1), make(2)] };
  }
  return { request: cycle(request), match: cycle(match), fit: cycle(fit), dry: cycle(dry) };
}
const oldPin = sizing(false), newPin = sizing(true);
export const fitting: Work = {
  id: FIT, name: 'By the Cut of a Shadow', kind: 'job', first: 'request', again: DAY / 4,
  get turns() { return carried(oldPin, newPin); },
};

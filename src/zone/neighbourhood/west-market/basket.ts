import type { Work } from '../work';
import { dials } from './stops';

export const BASKET = 'tale/west-market/basket';

/** The long needle and brass traveller have the same seven stops in the world
 * and under the thumb. The two handles are two positions of the SAME basket. */
export const marks = ['heel', 'one cut', 'short zero', 'centre', 'four cuts', 'long zero', 'tip'];

export const basket: Work = {
  id: BASKET, kind: 'side', name: 'The Weight of the Basket', first: 'pebble',
  turns: {
    pebble: { at: 'beam', word: 'Why the pebble?',
      hint: 'Chai drops a stone in his pan. “I carry ten bowls. I sell ten. They pay me for nine and a spoonful.”',
      acts: [{ label: 'Try the empty rice basket', who: 'chai', load: 'basket', next: 'left',
        reply: '“Use the pale handle first. See if the needle rests where the scratch is.”' }] },
    left: { at: 'beam', word: 'Lift by the pale reed', direct: true, hold: .68,
      hint: 'At the foot of the hoist, lift the empty basket by its pale handle.',
      acts: [{ label: 'Lift', next: 'short', load: 'pale', reply: 'The needle drifts left. Slide the brass weight to the short zero.' }] },
    short: { at: 'beam', word: 'Slide the brass weight', direct: true,
      hint: 'Slide the weight left to the short zero. Let go and use the scale again.',
      tool: { kind: 'dial', stops: marks, start: 4, aim: 2, do: 'Read the mark', face:dials.beam },
      acts: [{ label: 'Read', next: 'right', reply: 'Two cuts. Chai holds the stone still. “Now the dark handle.”' }] },
    right: { at: 'beam', word: 'Turn the basket round', direct: true, hold: .63,
      hint: 'Turn the same basket round. Hang it by the handle bound in dark reed.',
      acts: [{ label: 'Change hands', next: 'long', load: 'dark', reply: 'It pulls hard the other way. Find the second zero with the same weight.' }] },
    long: { at: 'beam', word: 'Balance the dark handle', direct: true,
      hint: 'The dark handle pulls right. Slide the weight to the long zero, then read it.',
      tool: { kind: 'dial', stops: marks, start: 2, aim: 5, do: 'Read the mark', face:dials.beam },
      acts: [{ label: 'Read', next: 'wrap', reply: 'Five cuts. A grey shaving shines in the dark binding. Take it to Pak’s steaming bench just past the hoist.' }] },
    wrap: { at: 'bench', word: 'Steam the binding open', direct: true, hold: .93,
      hint: 'Work the dark binding loose in the steam on Pak’s bench beside the bamboo tower.',
      acts: [{ label: 'Unwind it', next: 'spoon', who: 'pak', load: 'lead',
        reply: 'A spoon of lead drops on the bench. “They charge Chai for that spoon every trip. What shall I do with it?”' }] },
    spoon: { at: 'bench', word: 'Who sees the spoon?',
      hint: '“The bridge gang collects on every bowl. Show the street and they’ll come for the next load. Uncle Fook downstairs could weigh twice, quietly.”',
      acts: [
        { label: 'Hand it back in public', note: 'Post the tare in brass. Guard Chai’s next load.', next: 'brass',
          reply: 'Pak’s stamp leaves both figures on brass. “Nail them up beside the public beam.”' },
        { label: 'Ask for a second weighing', note: 'Carry the handles to the low house. Anyone can check a price there.', next: 'gate', load: 'handles',
          reply: '“Keep both handles in sight. Stay between the two reed lines by the tea stalls. The thieves let the porters through there.”' },
      ] },
    brass: { at: 'beam', word: 'Nail up the tare table', direct: true, hold: .81,
      hint: 'Fix the two marks to the public scale. The brass gives the true weight of an empty basket.',
      acts: [{ label: 'Nail it up', next: 'threat', load: 'brass',
        reply: 'Chai runs for the witness bell. “The toll men have their hook in my next basket!” Look south of the bridge by the two crates.' }] },
    threat: { at: 'gong', word: 'Keep the toll off the rice',
      hint: 'A hook pulls at the cord. “Ring the witnesses in, or send the bridge gang packing and unhook the rice yourself.”',
      acts: [
        { label: 'Call the witnesses', next: 'bell', reply: '“One full swing. Even the roof hands will hear.”' },
        { label: 'Clear the bridge landing', next: 'clear', reply: 'Clear the bridge toll, then return to the crates. The witness bell stays within reach.' },
      ] },
    clear: { at: 'gong', word: 'Free the rice', manual: true,
      hint: 'Clear the toll gang where the bridge meets the road, then unhook Chai’s rice beside the crates. Or use the bell.',
      acts: [
        { label: 'Unhook the rice', choice: 'public', reply: 'The empty hook swings back. Chai checks the brass and takes his full pay, in sight of the whole bridge.' },
        { label: 'Use the witness bell', next: 'bell', reply: 'Give the bell one long swing.' },
      ] },
    bell: { at: 'gong', direct: true, word: 'Swing the witness bell',
      hint: 'Hold the bell rope at the bridge crates until the clapper reaches the lip.',
      tool: { kind: 'bell', stops: ['slack', 'taut', 'swing', 'rim'], aim: 3, pace: .42, do: 'Ring', face:dials.bell },
      acts: [{ label: 'Ring', choice: 'public', reply: 'Heads at every window. The hook falls empty. “Ten bowls sold. Ten paid.” Chai runs a finger over his new brass figures.' }] },
    gate: { at: 'gate', direct: true, hold: .53, word: 'Show the two handles',
      hint: 'South by the tea stalls. Walk between the reed lines with both handles. No fighting. Turn left at the freight hall to the wide stair gate.',
      acts: [{ label: 'Show both', next: 'quiet', load: 'handles',
        reply: '“Down six short flights. Come out by the kettle. The low house is on the left, opposite the gorge.”' }] },
    quiet: { at: 'porch', word: 'Weigh at the low house', direct: true,
      hint: 'Six flights below the road. At the counter outside Uncle Fook’s, centre the needle with the lead removed.',
      tool: { kind: 'dial', stops: marks, start: 5, aim: 3, do: 'Test both handles', face:dials.low },
      acts: [{ label: 'Weigh', next: 'match', reply: 'Both stop on the centre cut. Fook slips a test token under each handle. “Let anybody try it.”' }] },
    match: { at: 'porch', word: 'Set out the second scale', direct: true, hold: .86,
      hint: 'Unfold the second counter on the landing outside Fook’s noodle house.',
      acts: [{ label: 'Open', choice: 'low', reply: 'The first porter brings his pay back for a second count. At Kitchen Line the baskets will wear paired test tokens like his.' }] },
  },
};

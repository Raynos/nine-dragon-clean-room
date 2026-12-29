import type { Work } from '../work';

export const MINUTE = 'tale/four-towers/minute';
export const minute: Work = {
  id: MINUTE, name: 'The Missing Minute', kind: 'side', first: 'soup',
  turns: {
    soup: {
      at: 'hatch', word: 'Where did the cooks go?',
      hint: '“To eat. Upstairs can’t hear us chew over the lift,” Yau says. “Walk this tray to the ballroom stair. Rest at both split flags. Give the lids a second to settle.”',
      acts: [{ label: 'Take Yau’s turn', next: 'door', who: 'yau', load: 'soup' }],
    },
    door: {
      at: 'hatch', word: 'Lift the soup tray', manual: true,
      hint: 'Lift the tray at the hatch. Walk straight out the green door to the first split flag. Stop to quiet the lids.',
      acts: [{ label: 'Rest by the door', next: 'basin' }],
    },
    basin: {
      at: 'gate', word: 'Take the tray to the basin', manual: true,
      hint: 'Pick up by the green door. Follow the clipped trees towards the basin. The second flag sits at the water’s edge.',
      acts: [{ label: 'Rest by the water', next: 'up' }],
    },
    up: {
      at: 'water', word: 'Lift it for the last flight', manual: true,
      hint: 'Take the tray from the basin across the white road. Set it on the brass slide at the top of the steps between two doormen.',
      acts: [{ label: 'Set down the soup', next: 'catch', load: 'empty-slide' }],
    },
    catch: {
      at: 'hall', word: 'Release the empty tray', direct: true,
      hint: 'At the ballroom steps, release the empty tray. Hold to catch it on the leather tongue before the brass stop rattles. It comes round again.',
      tool: { kind: 'bell', stops: ['top', 'rollers', 'leather', 'brass stop'], aim: 2, do: 'Catch it', pace: 1.14 },
      acts: [{ label: 'Catch', next: 'down', load: 'empty', reply: 'Two times scratched underneath. Soup at 6.00. Linen at 6.01. “Walk that back to the green door.”' }],
    },
    down: {
      at: 'hall', word: 'Carry the empty one back', manual: true,
      hint: 'From the brass slide on the ballroom steps, bring the empty tray back to the split flag outside the green door.',
      acts: [{ label: 'Set down the empty tray', next: 'ledger', load: 'tally' }],
    },
    ledger: {
      at: 'book', word: 'Open the service ledger',
      hint: 'Inside the green door Yeung has signed for deliveries at 6.00 and 6.02. A spoon print lies between. When is the crew’s break?',
      acts: [{ label: 'Six sharp', tryAgain: 'The soup leaves then. Check the time scratched under the empty tray.' },
        { label: 'One minute past six', next: 'road', load: 'spoon-print', reply: 'Yeung has left them one minute. They lose it to the laundry run. Two brass tickets could change that.' },
        { label: 'Two past', tryAgain: 'At two past the pressed sheets must already be upstairs. Try the space between the lines.' }],
    },
    road: {
      at: 'turn', word: 'Ask for a kitchen pass',
      hint: 'North from the little door, by the high bridge. The doorman checks the spoon print. “The brass strip leads to the first stair. Leave it or strike and the guards will stop you.”',
      acts: [{ label: 'Clip on the kitchen pass', note: 'Yours to keep. Both ways, every shift. It won’t stop a fight in progress.', next: 'ticket', load: 'kitchen-pass',
        reply: 'Keep the pass for future shifts. Stay between the brass lines, weapons still. North up the first stair, then left to the pantry.' }],
    },
    ticket: {
      at: 'pantry', word: 'Lift the soup ticket', direct: true, hold: .48,
      hint: 'Walk between the brass lines at the rail and up the stair. Turn left for the red flag at the open pantry on Linen Walk. The pass works only on that strip, with weapons still.',
      acts: [{ label: 'Unclip', next: 'kitchen', load: 'soup-ticket', reply: 'A warm slip of brass. Under it, a diagram of the drying court. Go north along this floor to the next through room.' }],
    },
    kitchen: {
      at: 'cut', word: 'Turn the kitchen shutter', direct: true,
      hint: 'Stay on this floor. Pass the wide floor mats. Turn into the open passage with three brass stripes and a view through to the far rail.',
      tool: { kind: 'dial', stops: ['cold', 'wash', 'supper', 'heat'], aim: 2, do: 'Trace the steam' },
      acts: [{ label: 'Turn', next: 'bench', reply: 'The steam points down the back lane. See the row of bowls behind the shutters?' }],
    },
    bench: {
      at: 'supper', word: 'Count the waiting bowls',
      hint: 'Behind the kitchens, count the bowls. The lift swallows every sound. When it stops, a line of cooks stands up in the middle of a mouthful.',
      acts: [{ label: 'Ask for a place at the end', next: 'line', who: 'sister-pui',
        reply: '“There’s always room for another. See if Pui can spare that laundry ticket. Take the far bridge, then the striped passage.”' }],
    },
    line: {
      at: 'north', word: 'Turn the hanging aprons', direct: true, hold: .38,
      hint: 'Cross the drying court at the bridge just north of the bowls. The red-edged apron has today’s delivery order.',
      acts: [{ label: 'Look', next: 'peg', reply: 'A brass corner left a dent in the red hem. The ticket is still on its peg. Across the bridge, turn right for the running line.' }],
    },
    peg: {
      at: 'sills', word: 'Catch the laundry peg', direct: true,
      hint: 'The laundry line runs along the far rail, north of the apron bridge. Hold for the double notch where the red hem hung.',
      tool: { kind: 'bell', stops: ['knot', 'single notch', 'double notch', 'bare line'], aim: 2, do: 'Take the ticket', pace: 1.08 },
      acts: [{ label: 'Unclip', next: 'press', load: 'linen-ticket',
        reply: 'A second brass ticket. Go on north, through the open doors to the other face. Pui’s press is just to the right.' }],
    },
    press: {
      at: 'linen', word: 'Match the two tickets',
      hint: 'At the first-floor press beyond the striped passage, Pui lays out both tickets and a strip of wool. “One long supper or a breath at every turn?”',
      acts: [
        { label: 'Swap the two deliveries', note: 'A shared table behind the kitchens. Soup reaches White Wards late.', next: 'swap', load: 'paired-tickets' },
        { label: 'Pad the wheels', note: 'Short stops apart. A perch on each landing and a lesson in taking the stairs.', next: 'brake', load: 'felt' },
      ],
    },
    swap: {
      at: 'linen', word: 'Move linen ahead of soup', direct: true,
      hint: 'At the press, slide the linen ticket past the spoon mark until the two delivery slots trade places.',
      tool: { kind: 'dial', stops: ['soup first', 'spoon', 'linen first'], aim: 2, do: 'Exchange slots' },
      acts: [{ label: 'Exchange', choice: 'table', reply: 'Two clicks. A long table drops open behind the kitchens. Six bowls leave the shelf. The last pot goes to White Wards after supper.' }],
    },
    brake: {
      at: 'linen', word: 'Bind the trolley wheels', direct: true,
      hint: 'Feed the wool under the brake at the press. Stop just as the edge disappears.',
      tool: { kind: 'dial', stops: ['wheel jammed', 'edge tucked', 'loose', 'bare rim'], aim: 1, start: 3, do: 'Tie the pad' },
      acts: [{ label: 'Tie', choice: 'pad', reply: 'A wheel turns without a sound. Yau unfolds a seat by the stair. “Sit. Then I’ll show you how to come down without a rattle.”' }],
    },
  },
};

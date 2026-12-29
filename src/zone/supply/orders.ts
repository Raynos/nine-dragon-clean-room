// The stamped order is readable from either end. The wage is for local work on the delayed
// load. Its receiver has an independent life, so reading the docket again never starts a job.
import type { Turn, Work } from '../neighbourhood/work';
import type { Goods } from './timetable';
import type { Site } from './sites';

export interface Order extends Work {
  kind: 'job';
  first: 'offer';
  stops: Partial<Record<Site, string>>;
  turns: Readonly<Record<string, Turn & { at: Site }>>;
}
const send = (at: Site, word: string, hint: string, next: string, load: string, hold = .58): Turn & { at: Site } =>
  ({ at, word, hint, hold, direct: true, acts: [{ label: word, next, load }] });
const finish = (at: Site, word: string, hint: string, choice: string, reply: string, hold = .6): Turn & { at: Site } =>
  ({ at, word, hint, hold, direct: true, acts: [{ label: word, choice, reply }] });

const breakfast: Order = {
  id: 'job/supply/breakfast', name: 'Three through the window', kind: 'job', first: 'offer', again: 780,
  stops: {
    kitchen: 'The third bowl has two blue lines. Kitchen Line wants the empty one back. The train is held at East Cliff on Station Road.',
    east: '“Three hot bowls from Kitchen Line. The train won’t move, and the people at the Well can’t leave their posts.”',
    well: 'The punched slip says Station Road. The cook at 211 m wants the rack sent back to Kitchen Line.',
    stool: '“The last stool is for the cook on the night shift. The bowls come through the Well from East Cliff.”',
  },
  turns: {
    offer: { at: 'east', word: 'Punched meal slip', hint: 'The train is held at East Cliff on Station Road.',
      acts: [{ label: 'Take the punched slip', next: 'decide', load: 'slip', who: 'Kiu' }] },
    decide: { at: 'east', word: 'Mind the bowls', hint: 'At East Cliff, step west from the post to the stack of three. Kiu holds up a red ticket.',
      acts: [{ label: 'Pass them through the windows', next: 'one', load: 'three' },
        { label: 'Take the covered walk', next: 'carry', load: 'covered' }] },
    one: send('sash', 'Pass the first bowl', 'Turn back to the station window north of the East Cliff post.', 'two', 'two', .35),
    two: send('sash', 'Pass the second bowl', 'Keep the stack level and pass the second bowl.', 'three', 'one', .35),
    three: finish('sash', 'Pass the marked bowl', 'Pass the last bowl through the open window.', 'window',
      '“Two blue lines for Kitchen Line. The next rack has the empties.”', .4),
    carry: send('walk', 'Get under cover', 'Walk northwest towards the viaduct. Let the lid cool in the shade.', 'hatch', 'covered'),
    hatch: finish('sash', 'Serve at the side hatch', 'Take the covered stack east to the side hatch by the post.', 'walk',
      '“Still hot, all three. I’ll save the cook a stool.”'),
  },
};

const bedding: Order = {
  id: 'job/supply/bedding', name: 'The blue binding', kind: 'job', first: 'offer', again: 650,
  stops: {
    scale: 'A family on Coffin Row needs a bed. Count two turns of blue tape and follow the beam beyond Porters’ Row.',
    shelf: '“West Market sent the bed down the long ropes. That stair is already full of people. Can you give us the turn?”',
    door: 'Blue cotton on the door. This family borrowed a frame from West Market. Whoever helped is still at Rope Street.',
  },
  turns: {
    offer: { at: 'shelf', word: 'A bed on the turn', hint: 'At Rope Street they are waiting below the 70 m hoist.',
      acts: [{ label: 'Take the blue end', next: 'decide', load: 'blue', who: 'Ying' }] },
    decide: { at: 'shelf', word: 'Choose a way down', hint: 'From the Rope Street post walk north under the long ropes. The carriers cannot turn and leave the stair open.',
      acts: [{ label: 'Move the bed sideways', next: 'move', load: 'frame' },
        { label: 'Hold the turning shelf', next: 'hold', load: 'shelf' },
        { label: 'Repair the rope', next: 'repair', load: 'rope' }] },
    move: finish('stair', 'Set down your end', 'Carry your half back towards the tea shop. Leave the turn free.', 'side',
      '“The blue knot held. The frame will be back when the child can stand.”'),
    hold: finish('shelf', 'Keep the shelf level', 'Hold the outer edge until both porters have rounded the shelf.', 'held',
      '“Clean round the turn. They have room to sleep tonight.”', 1.35),
    repair: send('rope', 'Splice the blue end', 'Find the ragged end to the northeast, beside the beam.', 'test', 'splice'),
    test: finish('shelf', 'Test the splice', 'Walk back to the shelf and tension the new splice.', 'spliced',
      '“Two turns and a half hitch. I’ll show the family who taught me.”'),
  },
};

const light: Order = {
  id: 'job/supply/light', name: 'One length of copper', kind: 'job', first: 'offer', again: 620,
  stops: {
    copper: 'One repair spool, one docket, one trolley. The cut at White Wards has stopped the lamp delivery to the Night Market.',
    ward: '“The queue has reached the dark end of the hall. Our trolley from Hum Street is stalled behind them.”',
    shelter: 'The lamps under the market roof need a spool from Hum Street. The White Wards crew have the docket.',
  },
  turns: {
    offer: { at: 'ward', word: 'A stalled trolley', hint: 'Carry a repair docket to White Wards.',
      acts: [{ label: 'Take the docket', next: 'decide', load: 'docket', who: 'Luen' }] },
    decide: { at: 'ward', word: 'Move the queue', hint: 'From the White Wards post climb to the rack above the tea landing.',
      acts: [{ label: 'Make a hand relay', next: 'line', load: 'relay' },
        { label: 'Repair the local branch', next: 'switch', load: 'branch' }] },
    line: send('relay', 'Take the first place', 'Step down to the tea landing. Take the spool from the trolley.', 'pass', 'copper'),
    pass: finish('ward', 'Hand it up the line', 'Climb to the rack and pass it to Luen.', 'relay',
      '“They’re queuing in pairs now. The old spool can go to the children.”'),
    switch: send('branch', 'Fit the spare link', 'Go up past the rack towards the ward bench. Fit the spare to the unlit lamp.', 'test', 'link'),
    test: finish('ward', 'Test the branch', 'Back at the rack, slide the switch past the notch.', 'link',
      '“The far wall is lit. We can move the queue under the lamps.”'),
  },
};

const materials: Order = {
  id: 'job/supply/materials', name: 'The note of bad iron', kind: 'job', first: 'offer', again: 710,
  stops: {
    stamp: 'A batch of brackets from this foundry has a bad note. At Sparrow Town an apprentice tests each one for Hanging Village.',
    anvil: '“Hear that? The corner is split. We can’t send this one up to Hanging Village.”',
    span: 'Two orders from the same shelf. This landing needs a bracket and so does the table everyone uses downstairs.',
  },
  turns: {
    offer: { at: 'anvil', word: 'A cracked casting', hint: 'The apprentice in Sparrow Town needs a second pair of ears.',
      acts: [{ label: 'Check the mark underneath', next: 'ring', load: 'iron', who: 'Luk' }] },
    ring: send('anvil', 'Sound the bracket', 'At Sparrow Town, walk south from the stop to the forge and tap the marked casting.', 'stores', 'broken', .28),
    stores: send('stores', 'Collect a replacement', 'A hollow knock. Go north to the stores by the trader and collect a sound casting.', 'check', 'new'),
    check: send('anvil', 'Test the new bracket', 'Carry the replacement back to the forge. Listen to its ring.', 'decide', 'sound', .28),
    decide: { at: 'anvil', word: 'Address the case', hint: '“That one sings. Who gets the first sound bracket?”',
      acts: [{ label: 'A family landing', choice: 'landing', reply: '“Under the step, stamp facing out. They’ll see who made it.”' },
        { label: 'The public worktable', choice: 'table', reply: '“Their first lesson will be to read that mark.”' }] },
  },
};

const wind: Order = {
  id: 'job/supply/wind', name: 'The clipped corner', kind: 'job', first: 'offer', again: 850,
  stops: {
    pattern: 'Every shade in Cloud Gardens has a clipped corner. Engine Row buys the offcuts for the kites above Goodnight Bridge.',
    sail: '“Storm up the line. The engine crew grounded the runners. This patch is due at Kite Roofs.”',
    stitch: 'A loose kite waits for the cloth from Engine Row. Look for the clipped corner from Cloud Gardens.',
    bridge: 'The cloth on this bridge comes through Kite Roofs. Engine Row has the next storm parcel.',
  },
  turns: {
    offer: { at: 'sail', word: 'Storm parcel', hint: 'Find the keeper near the post at Engine Row.',
      acts: [{ label: 'Take the clipped pattern', next: 'decide', load: 'pattern', who: 'Kam' }] },
    decide: { at: 'sail', word: 'Ground the line', hint: 'From the Engine Row post walk south to the furled orange sail.',
      acts: [{ label: 'Fold it under the roofs', next: 'fold', load: 'cloth' },
        { label: 'Wait for a grounded runner', next: 'wait', load: 'runner' }] },
    fold: send('lee', 'Fold along the pattern', 'Move west into the lee of the shed. Fold on the clipped corner.', 'bring', 'folded'),
    bring: finish('runner', 'Bring it out under cover', 'Carry the fold north towards the Engine Row travel post.', 'kite',
      '“Dry enough for a sail. Look for the corner on the bridge kite.”'),
    wait: finish('runner', 'Hand it to the runner', 'Wait beside the striped pennant north of the sail for Kam’s runner.', 'awning',
      '“Wet through. We’ll stitch it into the shelter at Goodnight Bridge.”', .55),
  },
};

export const orders: Record<Goods, Order> = { breakfast, bedding, light, materials, wind };

// A chair may go up a turn. The person and her place in the old queue stay
// put. Neither the doctor's list nor the contract for sixty-one changes.
import type { Turn, Work } from '../work';
import { circuits, type Site } from './places';

export const CHAIR = 'tale/white-wards/chair', SHEET = 'job/white-wards/seam';
export const ROUND = 'job/white-wards/round', BELL = 'secret/white-wards/bell', EYE = 'secret/white-wards/eye';

const feet = (at: Site, next: string, hint: string): Turn => ({
  at, word: 'Open a pair of feet', direct: true, hold: .61, hint,
  acts: [{ label: 'Open', next, load: 'folding-feet' }],
});

export const chair: Work = {
  id: CHAIR, kind: 'side', name: 'The Number on the Chair', first: 'ask',
  turns: {
    ask: { at: 'patient', word: 'One number, two chairs',
      hint: '“Look. Sixty-two on my arm and sixty-two on the empty chair. Mine’s going uphill and I’m sitting right here.”',
      acts: [{ label: 'Take the duplicate up one door', next: 'lift', who: 'oi-yan', load: 'sixty-two',
        reply: '“Take the empty one. She stays here. The watch lets working chairs along the red line. Keep off the bridge.”' }] },
    lift: { at: 'duplicate', word: 'Lift the empty chair', manual: true,
      hint: 'Lift by the rail opposite the seated woman. Follow the red line up five steps. Stay on the inside by the arch, clear of the bridge.',
      acts: [{ label: 'Set it down', next: 'look', load: 'at-arch',
        reply: 'Something tugs at the empty seat. Turn back towards the woman through the arch.' }] },
    look: { at: 'arch', word: 'Look back along the string', manual: true,
      hint: 'Stand by the empty chair at the arch. Look downhill at the seated woman and follow the moving knots.',
      acts: [{ label: 'Follow', next: 'wind', load: 'line',
        reply: 'A hand lets go, the next catches it. Her number keeps moving. A finger at the eye sign beckons you up.' }] },
    wind: { at: 'reel', word: 'Wind on the exhale', manual: true,
      hint: 'At the rail opposite the eye. Hold through a breath or pull a little on each exhale. A catch keeps the line taut.',
      acts: [{ label: 'Wind', next: 'meter', load: 'ticket',
        reply: '“My number’s come back to me!” A service ticket follows. Show it at the meter shop on Hum Street, just past the food counter.' }] },
    meter: { at: 'meter', word: 'Trade the service ticket',
      hint: 'Chun has left two parcels inside the meter counter. One long spool for the lower clinic. Three pairs of feet that lock open on a step.',
      acts: [
        { label: 'Take the long spool', next: 'tie', load: 'spool', who: 'chun',
          reply: 'Loop this back through the ring by the eye. People at the lower clinic can send their slips both ways.' },
        { label: 'Take three pairs of feet', next: 'one', load: 'folding-feet', who: 'chun',
          reply: 'Three turns. Bone setter, tooth, foot. Open a seat by each rail.' },
      ] },
    tie: { at: 'reel', word: 'Fit the return', direct: true, hold: .7,
      hint: 'White Wards. Up one short flight from the arch to the eye. Seat the spool in the small winch on the inner rail.',
      acts: [{ label: 'Tie', choice: 'return', reply: 'A slip runs down into the lower clinic. A moment later the same slip comes back with a thumbprint.' }] },
    one: feet('turn', 'two', 'White Wards. Inside rail opposite the bone setter, one door above the eye.'),
    two: feet('red', 'three', 'Five steps. Open the second seat at the tooth.'),
    three: { at: 'white', word: 'Set the third seat', direct: true, hold: .61,
      hint: 'At the foot sign above the tooth. Snap the last pair open.',
      acts: [{ label: 'Set', choice: 'seats', reply: 'Three little clicks. The woman in the lower chair holds out her hand for the first ticket going back.' }] },
  },
};

export const sheet: Work = {
  id: SHEET, kind: 'job', name: 'The Unclaimed Sheet', first: 'wash',
  turns: {
    wash: { at: 'wash', word: 'One sheet still on the line',
      hint: 'Tip’s chalkboard at the wash house. “All the clean ones are away except this. No name. A turned corner, two short stitches and a third twice as long.”',
      acts: [{ label: 'Take a rubbing of the seam', next: 'match', load: 'hem', who: 'tip',
        reply: 'Go downhill past the pumps and the west bridge. At the two steaming doors below, find the press with the big red wheel.' }] },
    match: { at: 'mangle', word: 'Match the folded seam',
      hint: 'The mangle presses every mark backwards. Two short stitches and a long stitch on the cloth. Which plate made it?',
      acts: [
        { label: 'Two short, one long', tryAgain: 'The long stitch lands at the other end. Read the plate from the wet side.' },
        { label: 'One long, two short', next: 'press', load: 'plate',
          reply: 'The three nicks line up. Turn the wheel to press a new tag.' },
        { label: 'Three long', tryAgain: 'Only one thread goes right across the hem. Try the plate beside it.' },
      ] },
    press: { at: 'mangle', word: 'Press a new tag', direct: true, hint: 'Use the wheel. Stop when the cloth lies flat.',
      tool: { kind: 'dial', stops: ['loose', 'one fold', 'flat', 'doubled over'], aim: 2, do: 'Print' },
      acts: [{ label: 'Press', next: 'bring', load: 'clean-sheet',
        reply: 'A little steaming bowl. It belongs to the warm room below the bridge stop. Bring it all the way back up.' }] },
    bring: { at: 'steams', word: 'Fold it over the warm seat', direct: true, hold: .55,
      hint: 'One door below the White Wards travel post. The seat between two people under the amber window.',
      acts: [{ label: 'Fold', choice: 'warm', reply: '“He’s been waiting since morning. Feel that. Still hot from the iron.”' }] },
  },
};

// The receipt fixes both legs for the whole shift. A rest is a saved turn.
function passage(index: number, part: number): Turn {
  const [start, middle] = circuits[index]!, at = part === 2 ? middle : start;
  const names = [['the glass beds', 'the queue', 'the ward bench'], ['the eye', 'the bone setter', 'the tooth'],
    ['the bone setter', 'the tooth', 'the foot']][index]!;
  if (!part) return { at, word: 'Help with a waiting chair',
    hint: 'Oi-yan has a folded chair at ' + names[0] + '. “Walk with me? We can put it down whenever you like.”',
    acts: [{ label: 'Carry one door at a time', next: 'carry', load: 'chair', who: 'oi-yan',
      reply: 'First stop at ' + names[1] + '. Hold to rest on the landing.' }] };
  return { at, manual: true, word: part === 1 ? 'Lift the folding chair' : 'Carry on when ready',
    hint: 'From ' + names[part - 1] + ' up five steps to ' + names[part] + '. Set it down to rest. There is no hurry.',
    acts: [part === 1 ? { label: 'Rest', next: 'resume', load: 'resting',
      reply: 'The frame folds flat. Take a breath, then on to ' + names[2] + '.' }
      : { label: 'Deliver', choice: 'set', reply: '“I saved your place too.” Oi-yan tears off a ticket and folds it into a tiny seat.' }],
  };
}
const legs = (part: number): Turn => ({ ...passage(0, part), later: [passage(1, part), passage(2, part)] });
export const round: Work = {
  id: ROUND, kind: 'job', requires: CHAIR, again: 720, name: 'Five Steps at a Time', first: 'join',
  turns: { join: legs(0), carry: legs(1), resume: legs(2) },
};

export const bell: Work = {
  id: BELL, kind: 'secret', name: 'The Backwards Tag', first: 'towel',
  turns: {
    towel: { at: 'mangle', word: 'Turn over the wet towel',
      hint: 'Two tags on one hem. The second looks backwards. Through the cloth you can make out a bell and a disused siding.',
      acts: [{ label: 'Trace the second tag', next: 'bell', load: 'towel',
        reply: 'Up to the pump hall. Wait for the crew to clear. Follow the three stitches to the parcel, behind the pumps.' }] },
    bell: { at: 'pumps', word: 'Lift the spare hand bell', manual: true,
      hint: 'Find the original parcel at the back of the quiet pump hall. Then lift the bell by the short length of track.',
      acts: [{ label: 'Lift', choice: 'bell', reply: 'A thin ring travels up the empty siding. Two knocks come back through the pipe.' }] },
  },
};

export const eye: Work = {
  id: EYE, kind: 'secret', name: 'Behind the Eye', first: 'paper',
  turns: {
    paper: { at: 'frame', word: 'Read a wall of old slips',
      hint: 'A thumbprint on each slip. The sign changers used the boxes as a ladder. Old numbers run up all three faces.',
      acts: [{ label: 'Follow the thumbprints', next: 'high', load: 'old-slip',
        reply: '“A quick hop, another, then hold the last jump a little longer. Mind the roof. Look through the back of the eye.”' }] },
    high: { at: 'eye', word: 'Look through the back of the eye', manual: true,
      hint: 'Hold the last jump a little longer. From the highest box look down the open centre of the spiral.',
      acts: [{ label: 'Look', choice: 'looked', reply: 'The slips flutter. Down in the hollow, a little line of light goes round and round. Five steps to a door.' }] },
  },
};

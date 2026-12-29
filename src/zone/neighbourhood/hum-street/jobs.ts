import type { Act, Turn, Work } from '../work';

export const BLADES = 'job/hum-street/shadow', NET = 'job/hum-street/dead-side';
export const heads = ['one ring', 'two rings', 'three rings'];
const bent = [1, 2, 0];
export function fault(occurrence: number): number { return bent[(occurrence - 1) % bent.length]!; }

/** A stopped motor still rocks on its spindle in the draught. One tip
 * moves away from its paper silhouette. The light and the tactile
 * description give the same answer, including on a dark street. */
function read(occurrence: number) {
  const wrong = fault(occurrence);
  const detail = heads.map((_, i) => i === wrong ? 'two knocks' : 'one').join(', ');
  const acts: Act[] = heads.map((label,i) => i === wrong
    ? { label: 'Mark ' + label, next: 'true', load: label, reply: 'The tip touches the paper twice. Press it back to the single notch.' }
    : { label: 'Mark ' + label, tryAgain: 'One clean edge. Try the head whose shadow has a second tip. Feel the stops under the paper.' });
  return { hint: '“They’re unplugged. One blade bent when the crate fell. Which makes a fork on the paper?” From one ring to three you feel ' + detail + '.', acts };
}

function press(occurrence: number): Turn {
  const index = fault(occurrence);
  return { at: 'rack', word: 'True the blade', direct: true,
    hint: 'Use the small press at the rail. Draw the brass shoe to ' + heads[index] + ' and crimp the bent tip.',
    tool: { kind: 'dial', stops: heads, aim: index, start: (index + 2) % 3, do: 'Crimp' },
    acts: [{ label: 'Crimp', choice: ['single','pair','triple'][index]!,
      reply: 'Three clean shadows. The fan mender flicks the cage with one nail. It turns without a sound.' }] };
}

export const blades: Work = {
  id: BLADES, name: 'The Second Shadow', kind: 'job', again: 480, first: 'crate',
  turns: {
    crate: { at: 'crate', word: 'A crate of bent fans',
      hint: '“Give me a hand? Those three returns by the rail will tell you what broke. Watch their shadows.”',
      acts: [{ label: 'Take the paper gauge', next: 'rack', who: 'fan-mender', load: 'paper' }] },
    rack: { at: 'rack', word: 'Feel the three stops', ...read(1), later: [read(2),read(3)] },
    true: { ...press(1), later: [press(2), press(3)] },
  },
};

export const net: Work = {
  id: NET, name: 'The Dead Side', kind: 'job', again: 600, first: 'lead',
  turns: {
    lead: { at: 'lead', word: 'One more across',
      hint: '“They’ve put the net up again. My shoes have nails in them. Will you show me where it’s safe?” White soles run along the shop side, from the food stall to the cable drum.',
      acts: [{ label: 'Walk the white prints', next: 'walk', who: 'wai', load: 'out' }],
      later: [{ hint: 'Wai is back with a pair of felt shoes. “One more crossing? Their new man winds the net twice as fast.” Follow the white prints beside the shops.',
        acts: [{ label: 'Lead Wai to the cable drum', next: 'walk', who: 'wai', load: 'felt' }] }] },
    walk: { at: 'cleat', word: 'Walk with Wai', manual: true,
      hint: 'From the food stall follow the white soles beside the counters to the yellow cable drum. Keep Wai close. If she stops, walk back to her last print.',
      acts: [{ label: 'Give Wai room', next: 'rope', who: 'wai', load: 'dry',
        reply: 'Wai steps off the last print. “Empty now!” The contractor reaches for the hauling cord.' }] },
    rope: { at: 'cleat', word: 'The load frame is clear',
      hint: 'The net is hanging over an empty load frame. Stop the contractor or drop the net before he hauls again.',
      acts: [
        { label: 'Pin the winch', next: 'lock', load: 'key', reply: 'Slide the key to the deep slot by the hand wheel.' },
        { label: 'Slack the net over the empty frame', next: 'lower', load: 'cord', reply: 'Catch the slack when the white whipping meets the lower eye.' },
      ] },
    lock: { at: 'cleat', word: 'Set the pin', direct: true, hint: 'At the cable stall slide the key into the deep slot.',
      tool: { kind: 'dial', stops: ['free', 'spring', 'deep slot'], aim: 2, do: 'Pin' },
      acts: [{ label: 'Pin', choice: 'pinned', reply: 'The chain goes tight. Wai ties the key on a shoe lace. “Ask me when you want it back.”' }] },
    lower: { at: 'cleat', word: 'Ease out the cord', direct: true, hint: 'At the cable stall catch the white whipping in the lower eye.',
      tool: { kind: 'bell', stops: ['top', 'middle', 'lower eye'], aim: 2, pace: 1.02, do: 'Ease' },
      later: [{ tool: { kind: 'bell', stops: ['top', 'middle', 'lower eye'], aim: 2, pace: .62, do: 'Ease' } }],
      acts: [{ label: 'Ease', choice: 'slack', reply: 'The net folds over the frame. Wai threads a white lace through the top corner so the next person sees it.' }] },
  },
};

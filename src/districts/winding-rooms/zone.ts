import { neighbours } from '../../zone/rooms/street/neighbours';
import { houses } from './shapes';
import { street, work } from './site';
import type { Goes, People } from '../../zone/people';

// Two separate shifts on the dry side. Neither makes a turn across a
// sparring floor. The seats and thresholds in the lower rib stay free.
function round(id: string, name: string, voice: 'bun' | 'granny', hours: [number, number], a: number, b: number): Goes {
  const p = work[a]!, q = work[b]!;
  return { id, is: 'spool-' + voice, name, voice, pace: .94, hours,
    dye: { coat: voice === 'bun' ? [.22, .103, .053] : [.04, .188, .169], trim: [.5, .37, .07], legs: [.06, .065, .061] },
    along: [p.door, p.at, p.back!, q.back!, q.at, q.door], carries: voice === 'bun' ? 'crate' : 'parcel',
    stops: [{ at: 1, secs: 9, does: 'wash', facing: 0 }, { at: 3, secs: 7, does: 'watch', facing: -Math.PI / 2 },
      { at: 5, secs: 14, does: 'wave', facing: Math.PI / 2 }] };
}
const people: People = { stands: [], rounds: [
  round('winding-caps', 'Mrs Tin', 'granny', [6, 13], 0, 3),
  round('winding-cutoffs', 'Mrs Tin', 'granny', [15, 18], 5, 6),
  round('winding-coils', 'Pang', 'bun', [10, 17], 8, 10),
  round('winding-lamps', 'Pang', 'bun', [19, 23], 13, 15),
] };
export const zone = { ...neighbours(street, houses(), {}), people };

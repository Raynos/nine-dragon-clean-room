// The player and the caller read one handoff. After a story window closes an unplayed
// shift stays unplayed. The remaining work is paid as a separate visit to the equipment.
import type { StreetEntry, StreetResult } from '../street-life';
import type { Visit } from '../visit';
import { freight, garden, incidents, onFreight, over, sites, type Address, type NewCause } from './sites';

type Papers = Readonly<StreetEntry> | undefined;
type Handoff = readonly [finish: string, thanks: string];
type Work = readonly [take: string, ...Handoff];

const late: Partial<Record<NewCause, Work>> = {
  'last-boat-up': ['Collect the boat register', 'Winch the register past the flood doors', 'The register is by the noodles on Coffin Row. The flood doors can stay shut.'],
  payday: ['Unpick the seam of a discarded coat', 'Match the lining to the empty cage', 'Those stitches trace the old pay route. Look by the gate in Cloud Gardens.'],
  runaway: ['Take the retired keeper’s pennant', 'Wind the pennant into the idle winch', 'The keepers can come down. They sent the last pennant over to Kite Roofs.'],
};
const service: Partial<Record<NewCause, Work>> = {
  runaway: ['Inspect the keepers’ rope', 'Test the stopped winch', 'The brake holds. The keepers sent a brass catch to Kite Roofs.'],
  blackout: ['Collect a spare fuse', 'Check the upper contact', 'The porter left the spare fuse beside the bowls at Dragon Gate.'],
};
const mends: Record<NewCause, Record<'lost'|'left', Handoff>> = {
  'last-boat-up': {
    lost:['Match the baggage tags to the register', 'Their names are in the register. The flood doors stay shut.'],
    left:['Tie the ladder to the brake wheel', 'The ladder’s secure. They can reach the stranded boat.'],
  },
  'lamp-line': {
    lost:['Hang the search lamp at the last door', 'They can start at the last white tick tomorrow.'],
    left:['Stack the burnt lamps at the last door', 'The station crew will take those wicks back.'],
  },
  'the-knot': {
    lost:['Brace the new lodging with the beams', 'Gold Street has the rope order. They left the four old hooks in place.'],
    left:['Pull the entrance level', 'The boards sit square again, a floor below the old door.'],
  },
  payday: {
    lost:['Claim the excess from the broker', 'You got the difference back. The poster still shows the higher price.'],
    left:['Trace the route inside the lining', 'Every turn on the bridge is sewn into this lining.'],
  },
  runaway: {
    lost:['Raise the marker at the bare mast', 'They can see the marker from the next tower.'],
    left:['Wind the broken hub clear of the garden', 'The path is clear. Only the mast is left up here.'],
  },
  blackout: {
    lost:['Check the upper contact', 'The next shift has a working feed.'],
    left:['Check the upper contact', 'The hand lamps are back on their hooks.'],
  },
};

export function later(v: Visit, id: NewCause, hasRecord: boolean): boolean {
  return !hasRecord && !!late[id] && over(v,id);
}
export function follow(id: NewCause, s: Papers, how: StreetResult | undefined, after: boolean, job: Papers) {
  if (s?.repaired) return;
  const occurrence = s?.occurrence ?? 1, current = job?.occurrence === occurrence ? job : undefined;
  if (current?.result) return;
  const porters = id === 'blackout' && onFreight(s);
  let words: Work | undefined;
  if (after) words = late[id];
  else if (how === 'won') words = service[id];
  else if (how) {
    const action = porters ? (how === 'left' ? 'Gather the freight crew’s hand lamps' : 'Collect the spare brake pins') : incidents[id].repair[how];
    words = [action,...mends[id][how]];
  }
  if (!words) return;
  const stops = porters ? freight : sites[id], last = stops.at(-1)!;
  const first = id === 'runaway' && how === 'left' ? garden : stops[0]!;
  const [take, finish, thanks] = words;
  const next: Address = current ? { ...last, action:finish } : { ...first, action:take };
  const hold = !current ? 1.4 : id === 'runaway' || id === 'last-boat-up' ? 2.6 : 1.4;
  return { next, last, thanks, hold, second:!!current, occurrence };
}
export const followKey = (id: NewCause, how: StreetResult | undefined): string =>
  (how && how !== 'won' ? 'mend/' : 'visit/') + id;

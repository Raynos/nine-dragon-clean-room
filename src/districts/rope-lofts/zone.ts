import { neighbours } from '../../zone/rooms/street/neighbours';
import type { Goes } from '../../zone/people';
import { houses } from './lofts';
import { street, work } from './site';

const block = neighbours(street, houses(), {
  cradle: ['home', 'A short lullaby', 'Pluck the short cord',
    'My uncle tuned it to the bell on the ferry. Even her mother falls asleep.',
    'Try the long one tomorrow. The ferry will be going the other way.'],
  spool: ['trade', 'Rings in pairs', 'Compare the worn eyes',
    'The first eye was round when I put it in. Look what the rope has done.',
    'We turn the other one crosswise, so it wears on the fat side.'],
  darning: ['home', 'Blue darn', 'Follow the blue thread',
    'That shirt has gone down the line three times. I send it back with a new fish each time.',
    'See the little tail at the cuff? My sister sent me one back.'],
});

// Two residents cross in opposite stretches of the day. At the end of
// each circuit they turn back through a different room.
function round(id: string, north: boolean, hours: [number, number]): Goes {
  const a = work[north ? 0 : 4]!, b = work[north ? 3 : 6]!;
  return { id, is: north ? 'reed-worker' : 'costumer', name: north ? 'Tong' : 'Mrs Shum',
    voice: north ? 'bun' : 'granny', hours, pace: north ? .93 : .77,
    carries: north ? 'crate' : 'parcel',
    dye: { coat: north ? [.218, .14, .073] : [.036, .161, .209], trim: [.682, .377, .159], legs: [.057, .069, .046] },
    along: [a.door, a.at, a.back!, ...(north ? [b.door, b.at, b.back!] : [b.back!, b.at, b.door])],
    stops: [{ at: 1, secs: 9, does: north ? 'watch' : 'wash', facing: a.facing },
      { at: 4, secs: 12, does: north ? 'wave' : 'watch', facing: b.facing }] };
}
export const zone = { ...block, people: { stands: block.people?.stands ?? [],
  rounds: [round('reed-basket', true, [5, 15]), round('patch-cloth', false, [11, 21])] } };

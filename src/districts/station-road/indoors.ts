// The rooms of Station Road one can go into (src/zone/rooms/kinds.ts), each behind a door of the city's own houses that was only painted until now. More of them: ../station-road-north.
import type { Front } from '../../look/street/plan';
import { turnOf } from '../../look/street/plan';
import { roomsOf, type Line } from '../../zone/rooms/kinds';
import { PLAN } from './plan';

/** a door in a front, so many metres from its left end; without them, where the plan has its door */
export const inFront = (f: Front, along = f.doors![0]!.at): Line['door'] => { const turn = turnOf(f) * Math.PI / 180; return { at: [f.left[0] + Math.cos(turn) * along + Math.sin(turn) * .02, f.foot[0], f.left[1] - Math.sin(turn) * along + Math.cos(turn) * .02], out: turn }; };
const house = (id: string): Front => PLAN.fronts.find((f) => f.id === id)!;

export const indoors = roomsOf([
  { shut: true, kind: 'noodles', id: 'eight-minutes', name: 'Eight minutes', only: 'Every bowl is made for the next train: seven minutes to eat it, one to run.', door: inFront(house('h1692')), who: 'Uncle Shek', voice: 'skewer', says: ['“Your train is leaving. You still have half a bowl. Decide.”', '“Nobody finishes. They come back tomorrow for the other half.”'], cloth: [.42, .1, .02], light: [1, .72, .38], find: 'Behind the rack: what fell out of the pockets of those who ran.' },
  { shut: true, kind: 'gym', id: 'next-time', name: 'Next time', only: 'Whoever lost in the hall under the road trains here, until he dares to go back down.', door: inFront(house('h2052')), who: 'Coach Yim', voice: 'tiles', says: ['“Keep your left up. It is all I know, and it took me nineteen fights.”', '“They all go back down. Some of them come up on their own feet.”'], cloth: [.36, .04, .05], light: [1, .74, .44], find: 'A bottle of liniment, and behind it somebody’s prize money for third place.' },
  { shut: true, kind: 'baths', id: 'in-and-out', name: 'In and out', only: 'Porters are weighed before they get into the water and after, and the difference is what the day has cost them.', door: inFront(house('h1699'), 4.4), who: 'Auntie Yuk', voice: 'bun', says: ['“In at seventy-one, out at seventy. That was a hard day.”', '“Soap is in the price. Talking is extra.”'], taste: 'old', finish: 0, cloth: [.2, .28, .1], light: [1, .7, .42], find: 'Under the towels: a purse, quite dry, that nobody has asked for.' },
]);

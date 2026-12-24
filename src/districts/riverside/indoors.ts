// The rooms of Riverside one can go into (src/zone/rooms/kinds.ts): behind the arcade of the west quay, each by the door its house has in the quay's own plan. Everybody here lives by the water and
// keeps a bag packed: what is in the rooms is what the river brought, or what must not get wet.
import { roomsOf, type Line } from '../../zone/rooms/kinds';
import { PLAN } from './quay';

/** the door of that house on the quay */
function doorOf(id: string): Line['door'] {
  const f = PLAN.fronts.find((x) => x.id === id)!, d = f.doors[0]!, [ax, az] = f.left, [bx, bz] = f.right, long = Math.hypot(bx - ax, bz - az), [ux, uz] = [(bx - ax) / long, (bz - az) / long];
  return { at: [ax + ux * d.at - uz * .02, d.y, az + uz * d.at + ux * .02], out: Math.atan2(-uz, ux) };
}
const SILT = [.24, .2, .14] as const, WEED = [.1, .24, .2] as const, ROSE = [.5, .16, .24] as const, SAIL = [.44, .3, .16] as const, SLATE = [.14, .18, .3] as const, LAMP = [1, .66, .36] as const, PINK = [1, .52, .46] as const, FOG = [.86, .9, 1] as const;
/** shut until they are walked by keys (tools/walks/rooms-quay.mjs) */ const SHUT: boolean = true;
export const indoors = roomsOf(([
  { kind: 'radio', id: 'before-the-siren', name: 'Before the siren', only: 'The dam only sounds its siren when the water is already on its way. He hears the valves on this set, a minute earlier.', door: doorOf('quay 1'), who: 'Tide Hoi', voice: 'porter', says: ['“There. That hum. Now you have one minute, and I would use it.”', '“The whole quay moves its chairs when I open my door.”'], cloth: SLATE, light: LAMP, taste: 'old', finish: 0, find: 'Inside the reel: what the quay collects for him, once a flood.' },
  { kind: 'store', id: 'upstream', name: 'It came from upstream', only: 'Everything here has floated past. It is kept for a year and a day, and in all that time one umbrella was fetched.', door: doorOf('quay 2'), who: 'Finder Shan', voice: 'tiles', says: ['“Describe it. No, before you look.”', '“Left shoes to the left. There are more of those. Nobody knows why.”'], cloth: WEED, light: FOG, taste: 'poor', finish: 0, find: 'In the crate: a bottle with a letter to nobody, and coins for the stamp.' },
  { kind: 'flat', id: 'packed-since-spring', name: 'Packed since spring', only: 'Nothing here is ever unpacked: when the siren goes, she can be out with everything she owns in forty seconds.', door: doorOf('quay 3'), who: 'Auntie Ho', voice: 'bun', says: ['“Don’t sit on that one. That is the kitchen.”', '“Forty seconds. With the clock it is forty-four.”'], cloth: ROSE, light: PINK, taste: 'poor', finish: 1, find: 'In the smallest bag: the money, dry, in three sorts of paper.' },
  { kind: 'tailor', id: 'more-holes', name: 'More holes than net', only: 'She mends nets for the boats and curtains for the houses, and by now nobody can tell which are which.', door: doorOf('quay 5'), who: 'Netty Leung', voice: 'granny', says: ['“A net is only holes that hold on to each other.”', '“Your scarf would catch a carp. A slow one.”'], cloth: SAIL, light: LAMP, taste: 'company', find: 'Tied into a net’s corner where a sinker should be: coins.' },
  { kind: 'shrine', id: 'dry-feet', name: 'Dry feet', only: 'One thanks the river here for what it left standing. On the wall is a line for every flood, and the shelf stands over the highest.', door: doorOf('quay 6'), who: 'Boatman Kei', voice: 'skewer', says: ['“That line is from my father’s time. That one is from Tuesday.”', '“Ask for dry feet. More than that it does not do.”'], cloth: SILT, light: PINK, taste: 'neat', finish: 1, find: 'Behind the stone, over the highest line: somebody’s savings, quite dry.' },
] satisfies Line[]).map((l): Line => (SHUT ? { ...l, shut: true } : l)));

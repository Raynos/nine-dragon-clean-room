// Marks underfoot on the public side. The rail and the sample itself
// sit a little further out to leave the line of the footway open.
import { deck, on } from '../../../districts/hanging-galleries/plan';
import { at, PAPER, ROOM, TEA } from '../../../districts/letter-walk/plan';
import { Y } from '../../../districts/new-tower/plan';
import { levelOf, STACKS } from '../../../districts/tower-stair/plan';
import hours from '../../../../story/city-hours.json';

export const foot = (x: number, z: number, y = Y) => ({ x, y: y + .05, z });
// The arch stands beyond the planks of the first gallery. A single
// pair of feet carries its working chute below and its head above.
export const arch = deck(0, ROOM), hoist = -2.34;
const [x, y, z] = on(arch, hoist, 3.47, .05);
const [bx, bz, , h] = STACKS[2];
export const stops = {
  bench: foot(63.75, 145.74),
  stair: foot(61.95, 147.08),
  arc: foot(62.87, 146.16),
  load: foot(60.32, 145.34),
  pin: foot(63.17, 146.18),
  table: foot(55.3, 146.1),
  shelf: foot(67.5, 141.05),
  chute: at(ROOM, hoist, 4.43, .05),
  trace: at(PAPER + 1, -3.03, 4.28, .05),
  tea: at(TEA, 1.6, 4.5, .05),
  kite: foot(68.83, 104.42, levelOf('kites')),
  crate: foot(bx - .31, bz - .03, levelOf('yard') + h),
  wash: { x, y, z },
  brass: foot(162.75, 139.21),
};
export type Site = keyof typeof stops;
export const addresses = ['tea', 'table', 'shelf'] as const;
export type Address = typeof addresses[number];
export function district(site: Site) {
  switch (site) {
    case 'chute': case 'trace': case 'tea': return 'letter-walk';
    case 'kite': case 'crate': return 'tower-stair';
    case 'wash': return 'hanging-galleries';
    case 'brass': return 'door-room';
    default: return hours.tower;
  }
}

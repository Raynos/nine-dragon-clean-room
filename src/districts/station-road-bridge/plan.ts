// The end of the street south of Station Road: the corner before the road tunnel, and the bridge that goes from it to the New Tower's east gate. Taken from
// the city's own pieces (54ab8281): the bridge x 166 to 194.2, the turned slab to 210.8, the tunnel's gate at x 228 to 231.
import { drop } from '../station-road/drop';
import { measure } from '../station-road/along';
import { card as letters } from '../letter-walk/card';
import { card as walk } from '../tower-walk/card';
import type { StreetPlan } from '../../look/street/plan';

/** the street, and the bridge, whose deck lies lower */
export const Y = 250.12, DECK = 250.03;
const STREET = [[216.02, 139.7], [215.38, 134.93], [214.67, 131.04], [213.68, 126.17]] as const, OVER = [[166.05, 136.25], [194.2, 136.25], [210.83, 132.69]] as const;
/** the corner, from the south to the north, + to the tunnel; and the bridge, from the tower to the street, + to the south, where the sea is */
export const corner = measure(STREET.map(([x, z]) => [x, Y, z])), bridge = measure(OVER.map(([x, z]) => [x, DECK, z]));
/** metres across: the paving's edges, and how far the raised ground goes */
export const EDGE = -3.98, KERB = 3.7, BACK = 16.9, HALF = 3.95;
const south = corner.on(0, EDGE).at;
/** where the bridge's south railing begins in the west: beside the walk round the tower's foot (../tower-walk) it leaves the way free, once that is open. (Else it ends at the tower's wall, as in the north: a ledge runs round there) */
const WALK = 167.75, FROM = walk.open ? WALK : 165;
/** and the north one, beside the letter walk (../letter-walk). That opens with a mission, after this file is read: so it is asked for each time */
const LETTERS = 170.4, north = () => drop([[letters.open ? LETTERS : 164.6, 132.3, 193.39, 132.36], [193.39, 132.36, 209.99, 128.82]], [], [], DECK);
/** where it ends over the drop: on both sides of the bridge, round to the street. From left to right, as seen from where he walks */
export const EDGES = {
  street: drop([[209.99, 128.78, 209.77, 126.97]].map(([a, b, c, d]) => [a!, b!, c!, d!] as const)), corner: drop([[south[0], south[2], 211.62, 136.75]]),
  get north() { return north(); }, south: drop([[211.62, 136.7, 195.07, 140.12], [195.07, 140.12, FROM, 140.2]], [], [], DECK),
} as const;
export const PLAN: StreetPlan = { id: 'station-road-bridge', seed: 24136, bare: true, way: OVER.map(([x, z]) => ({ at: [x, DECK, z], free: 7 })), fronts: [] };
/** metres along the bridge, and across: lamps on its north side, so that the evening over the sea stays free */
export const LAMPS = [4, 16, 28, 40] as const;
/** the viewpoint, and what stands there: metres along the bridge and across, all of it looks out to the south */
export const VIEW = { along: 22, across: 3.1 } as const;
export const STANDS = [{ name: 'stone-bench', along: 17.6, across: 2.75 }, { name: 'stone-bench', along: 26.4, across: 2.75 }, { name: 'litter-bin', along: 29, across: 3.25 }] as const;

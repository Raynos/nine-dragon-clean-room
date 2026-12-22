// Irons in West Market that the rule for the whole city cannot find, because what they hang on is ours and not the city's: the low roofs round the yard,
// the houses in the north, and the hoist. The way up is one after the other: yard, hoist, its top; and in the north from house to house.
// `s` and `q` as in where.ts. Few, and each in another direction from where one stands, because his line takes the one he faces.
import type { Hook } from '../../zone/hooks';
import { HOUSES } from './stalls';
import { TOWER } from './made';
import { HOIST, SHELF, east, spot } from './where';

const RAD = Math.PI / 180, OVER = 1.35, OUT = .3;
/** on a front that looks over the road: the ring `q` metres out from the road's middle, he lands to the west of it */
function on(id: string, s: number, q: number, up: number, behind = 1.05): Hook { const [x, , z] = spot(s, q); return { id, at: [x, SHELF + up + OVER, z], turn: east(s) + 180, floor: SHELF + up, in: OUT + behind }; }
/** on the front of the hoist, `x` metres north of its middle: there half of each floor is open, but for the uppermost */
function hoist(id: string, deck: number, x: number): Hook { const t = east(HOIST.s) * RAD, [cx, , cz] = spot(HOIST.s, HOIST.q), z = TOWER.half + OUT + .1, up = TOWER.decks[deck]!; return { id, at: [cx + Math.cos(t) * x + Math.sin(t) * z, SHELF + up + OVER, cz - Math.sin(t) * x + Math.cos(t) * z], turn: east(HOIST.s) + 180, floor: SHELF + up - .055, in: z - .75 }; }
const [, lodging, scale] = HOUSES;
export const hooks: readonly Hook[] = [
  on('yard-south', -10.1, -14.6, 4.5), on('yard-north', 9.3, -14.1, 4.4), hoist('hoist-middle', 2, -.85), hoist('hoist-top', 4, .6),
  on('north-row', 34, -9.5, 4.6), on('gate-row', -31.4, -9.5, 5),
  on('lodging', 75.4, lodging.q + .3, lodging.top), on('scale-house', 84, scale.q + .3, scale.top),
];

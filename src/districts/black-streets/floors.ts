// What stands here for good on the city's floors and beside them: the drying decks, their railings and the fronts. Whoever feels the enemies' floors needs them too.
import type { Solid } from '../../core/place';
import { FLIGHTS } from './climb';
import { solidsOf } from './street';

/** The uppermost flight, to the hole in the Foundry's lid, is so steep that three of its treads can lie within the half metre between two felt places: 58 cm, more than a felt step may be.
 *  That was so once, near its head, and no arrow and no enemy found the way through the hole. So every felt place there has a thin board at the height of the slope, a hand's breadth over the tread at most;
 *  on foot nothing is changed (this file is only for the felt floor) */
const top = FLIGHTS.at(-1)!, HEAD = { z: 111.45, y: top.to[1] } as const, FOOT = { z: 114.1, y: top.from[1] + .15 } as const;
const slope = [112, 112.5, 113, 113.5, 114].map((z): Solid => ({ tone: 'floor', x: top.to[0], y: HEAD.y + (FOOT.y - HEAD.y) * (z - HEAD.z) / (FOOT.z - HEAD.z) - .02, z, hx: top.wide / 2, hy: .02, hz: .1 }));
export const floors = (): Solid[] => [...solidsOf().ground, ...slope];

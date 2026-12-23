// Who lives in the east: whoever watches the show from the edge, and a few on their way home.
import type { People, Stands } from '../../zone/people';
import { DECK, EAST, MID, SQUARE, WARD, WEST } from '../goodnight-bridge/where';
import { STEP } from './props';
import { NOOK } from './where';

const RAD = Math.PI / 180, at = (x: number, q: number, up = .02) => ({ x, y: DECK + up, z: MID + q });
const one = (id: string, x: number, q: number, turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => ({ id, at: at(x, q), facing: turn * RAD, does, ...more });
export const people: People = {
  stands: [
    one('at-the-rail', 60.7, 9.25, SQUARE, 'rail', { role: 'watcher', voice: 'granny' }), one('stands-behind', 60.85, 6.2, WEST, 'fold', { role: 'watcher' }),
    one('noodles', 37.4, 2.5, WARD, 'eat', { dry: true }), one('sews', 44.2, -2.6, SQUARE, 'fold', { role: 'vendor', dry: true, voice: 'shop' }),
    // the rehearsal: he on the step, one who knows the part, one who only has to mend the hill
    { ...one('rehearses', STEP.x + .75, STEP.q + .1, SQUARE, 'point', { voice: 'tiles', dry: true }), at: at(STEP.x + .75, STEP.q + .1, STEP.up + .01) }, one('knows-the-part', STEP.x + 1.1, -5.75, WARD, 'tells', { role: 'watcher', voice: 'granny', dry: true }),
    one('mends-the-hill', NOOK.x0 + 1.55, -3.75, WARD, 'over', { role: 'vendor', voice: 'porter', dry: true }),
    one('talks-1', 85.6, 2.3, EAST, 'talk'), one('talks-2', 86.8, 2.1, WEST, 'hears', { voice: 'granny' }),
  ],
  rounds: [{ id: 'goes-home', along: [at(36, -.8), at(52, .6), at(66, -.4), at(82, .7), at(100, -.3)], carries: 'bag', pace: 1.05, stops: [{ at: 0, secs: 9 }, { at: 4, secs: 11, does: 'phone' }] }],
};

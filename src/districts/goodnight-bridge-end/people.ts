// Who is at the eastern end: those who hang the lanterns and those who come to see them, and on the rock two halves of a court that play each other over a pipe.
import type { People, Stands } from '../../zone/people';
import { DECK, EAST, MID, SQUARE, WARD, WEST } from '../goodnight-bridge/where';
import { TABLE } from './props';
import { COURT, LOW, onStile, STILE } from './where';

const RAD = Math.PI / 180, at = (x: number, q: number) => ({ x, y: DECK + .02, z: MID + q });
const one = (id: string, x: number, q: number, turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => ({ id, at: at(x, q), facing: turn * RAD, does, ...more });
const low = (id: string, x: number, y: number, z: number, turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => ({ id, at: { x, y: y + .02, z }, facing: turn * RAD, does, ...more });
const [sx, sz] = onStile(-.45, .1);
export const people: People = {
  stands: [
    one('paints-lanterns', TABLE.x + .1, TABLE.q + .85, WARD, 'over', { role: 'vendor', voice: 'granny' }), one('knows-better', TABLE.x + 2.1, TABLE.q + 1.6, -150, 'tells', { role: 'watcher', voice: 'tiles' }),
    one('sees-the-lights', 163.4, 2.6, EAST, 'point', { voice: 'shop' }), one('sees-them-too', 164.3, 3.1, EAST, 'watch', { child: true }), one('at-the-end', 175.35, 1.2, EAST, 'rail', { role: 'watcher', voice: 'porter' }),
    one('pours-tea', 146.2, 5.5, WARD, 'pot', { role: 'vendor', voice: 'bun' }), one('door-1', 131.2, 2.3, WARD, 'fold', { role: 'vendor' }),
    // on the stile sits nobody: one stands there and calls the score; two on each side of the pipe play
    low('calls-the-score', sx, STILE.top, sz, STILE.turn + 180, 'point', { child: true, voice: 'tiles' }), low('keeps-the-south', 171.6, COURT.y, -94.6, -20, 'watch', { child: true }), low('waits-in-the-north', 165.6, COURT.y, -80.4, 150, 'watch', { child: true }),
    low('looks-on', 165.2, LOW, -92.6, 110, 'rail', { role: 'watcher', voice: 'granny' }),
  ],
  rounds: [
    { id: 'goes-home', along: [at(106, .8), at(122, -.6), at(136, .5), at(150, -.7), at(168, -.4)], carries: 'bag', pace: 1.05, stops: [{ at: 0, secs: 9 }, { at: 4, secs: 13, does: 'watch' }] },
    { id: 'to-the-towers', along: [{ x: 163.6, y: LOW + .02, z: -96.4 }, { x: 157.4, y: LOW + .02, z: -97.3 }, { x: 155.2, y: LOW + .02, z: -94.9 }, { x: 145, y: LOW + .02, z: -93.7 }, { x: 137.2, y: LOW + .02, z: -93.8 }], carries: 'crate', pace: 1, stops: [{ at: 0, secs: 12 }, { at: 4, secs: 10, does: 'phone' }] },
  ],
};

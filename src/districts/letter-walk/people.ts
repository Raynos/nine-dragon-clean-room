// Who is on the letter walk. They have come to wave: to a sister, a son, somebody who went up in one of the last weeks. Nobody waves back, and none of
// them finds that odd yet. src/zone/people.ts says how it is read.
import type { People, Stands } from '../../zone/people';
import { BENCH, LAST, ROOM, TEA, at, frame } from './plan';

const RAD = Math.PI / 180, UP = 180, OUT = 0, BACK = 90;
/** in slice n, at (x, z); `turn` as in the card: 180 looks up at the tower */
const one = (id: string, n: number, x: number, z: number, turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => ({ id, at: at(n, x, z, .03), facing: (frame(n).turn + turn) * RAD, does, role: 'watcher', ...more });
const sits = { role: 'sitter', seat: BENCH.high } as const, seat = BENCH.z[0] + .22;
export const people: People = {
  stands: [
    // the first one sees from the gate: she waves, and the child beside her waves harder
    one('waves', 17, -.8, 4.3, UP + 8, 'wave', { voice: 'granny' }), one('waves-child', 17, -1.6, 4.1, UP - 6, 'wave', { voice: 'bun', child: true }),
    one('shows', 19, -1.2, 3.5, UP + 20, 'point', { voice: 'tiles' }), one('counts', 19, -2, 3.6, UP, 'up', { voice: 'shop' }),
    // at the bun shop
    one('eats', TEA, -1.2, .75, UP, 'eat', { voice: 'porter', role: 'customer' }), one('stool', TEA, -3.35, 1.75, OUT + 50, 'cup', { voice: 'skewer', role: 'sitter', seat: .45 }),
    // on the benches: one who reads a letter to the other, one who only looks up
    one('reads', 19, 2, seat, UP, 'chats', { voice: 'granny', ...sits }), one('is-read-to', 19, 2.75, seat, UP, 'cup', { voice: 'tiles', ...sits }), one('rests', 20, -2.3, seat, UP, 'cup', { voice: 'porter', ...sits }),
    one('waves-tall', 21, -1.4, 3.2, UP - 10, 'wave', { voice: 'porter' }), one('waves-hat', 20, 1.4, 3, UP + 4, 'wave', { voice: 'shop' }), one('up', 21, .4, 3.8, UP, 'up', { voice: 'bun' }),
    // the letter room: the clerk is behind his counter, two wait
    one('clerk', ROOM, .55, -3.05, OUT, 'fold', { voice: 'shop', role: 'vendor', dry: true, hours: [7, 22] }),
    one('waits-1', ROOM, .55, -.8, UP, 'pockets', { voice: 'tiles', role: 'customer', dry: true }), one('waits-2', ROOM, .9, .5, UP - 12, 'phone', { voice: 'bun', role: 'customer' }),
    // and one who has turned his back to it all
    one('view', 23, 1.8, 5.35, OUT, 'rail', { voice: 'skewer' }), one('yard', LAST, -.9, 2.6, BACK, 'hip', { voice: 'porter', hours: [7, 21] }),
  ],
  rounds: [
    { id: 'parcels', along: [at(16, -2.4, 1.6, .03), at(18, 0, 2.7, .03), at(20, 0, 2.2, .03), at(ROOM, 1.7, 1.6, .03)], carries: 'parcel', pace: 1, voice: 'porter', stops: [{ at: 0, secs: 7 }, { at: 3, secs: 11 }] },
    { id: 'to-and-fro', along: [at(17, 1.8, 2.6, .03), at(19, 0, 1.9, .03), at(21, 0, 2, .03), at(23, 0, 2.6, .03)], carries: 'behind', pace: .7, voice: 'granny', stops: [{ at: 0, secs: 9, does: 'up', facing: (frame(17).turn + UP) * RAD }, { at: 2, secs: 14, does: 'wave', facing: (frame(21).turn + UP) * RAD }] },
  ],
};

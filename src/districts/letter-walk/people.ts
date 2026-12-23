// Who is on the letter walk. They have come to wave: to a sister, a son, somebody who went up in one of the last weeks. Nobody waves back, and none of
// them finds that odd yet. src/zone/people.ts says how it is read.
import type { People, Stands } from '../../zone/people';
import { BENCH, PAPER, ROOM, TEA, TEA_AT, at, frame } from './plan';

const RAD = Math.PI / 180, UP = 180, OUT = 0;
/** in slice n, at (x, z); `turn` as in the card: 180 looks up at the tower */
const one = (id: string, n: number, x: number, z: number, turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => ({ id, at: at(n, x, z, .03), facing: (frame(n).turn + turn) * RAD, does, role: 'watcher', ...more });
const sits = { role: 'sitter', seat: BENCH.high } as const, seat = BENCH.z[0] + .22;
/** three with a day of their own: who writes for those who cannot, who was to carry the furniture up, and who brings the buns round */
const WRITER = { name: 'Letter writer', voice: 'tiles', dye: { coat: [.12, .15, .24], trim: [.55, .5, .4], legs: [.06, .06, .075] } } satisfies Partial<Stands>, MOVER = { name: 'Furniture porter', voice: 'porter', dye: { coat: [.3, .2, .11], trim: [.12, .09, .06], legs: [.09, .08, .07] } } satisfies Partial<Stands>, BUNS = { name: 'Bun carrier', voice: 'bun', dye: { coat: [.42, .4, .34], trim: [.4, .1, .08], legs: [.07, .07, .08] } } satisfies Partial<Stands>;
export const people: People = {
  stands: [
    // the first one sees from the gate: she waves, and the child beside her waves harder
    one('waves', 17, -.8, 4.3, UP + 8, 'wave', { voice: 'granny' }), one('waves-child', 17, -1.6, 4.1, UP - 6, 'wave', { voice: 'bun', child: true }),
    one('shows', 19, -1.2, 3.5, UP + 20, 'point', { voice: 'tiles' }), one('counts', 19, -2, 3.6, UP, 'up', { voice: 'shop' }),
    // at the bun shop
    one('eats', TEA, -1.2, .75, UP, 'eat', { voice: 'porter', role: 'customer' }), one('stool', TEA, -3.35, 1.75, OUT + 50, 'cup', { voice: 'skewer', role: 'sitter', seat: .45 }),
    // on the benches: one who reads a letter to the other, one who only looks up
    one('reads', 19, 2, seat, UP, 'chats', { voice: 'granny', ...sits }), one('is-read-to', 19, 2.75, seat, UP, 'cup', { voice: 'tiles', ...sits }), one('rests', 20, -2.3, seat, UP, 'cup', { voice: 'porter', ...sits }),
    one('waves-tall', 21, -1.4, 3.2, UP - 10, 'wave', { voice: 'porter' }), one('waves-hat', 20, 3.3, 3.2, UP + 4, 'wave', { voice: 'shop' }), one('up', 21, .4, 3.8, UP, 'up', { voice: 'bun' }),
    // the letter room: the clerk is behind his counter, two wait
    one('clerk', ROOM, .55, -3.05, OUT, 'fold', { voice: 'shop', role: 'vendor', dry: true, hours: [7, 22] }),
    one('waits-1', ROOM, .55, -.8, UP, 'pockets', { voice: 'tiles', role: 'customer', dry: true }), one('waits-2', ROOM, .9, .5, UP - 12, 'phone', { voice: 'bun', role: 'customer' }),
    // who sells paper and string
    one('paper', PAPER, .4, TEA_AT - .95, OUT, 'fold', { voice: 'granny', role: 'vendor', dry: true }),
    // and one who has turned his back to it all
    one('view', 23, 1.8, 5.35, OUT, 'rail', { voice: 'skewer' }),
    // the letter writer: in the letter room by day, at noon at the buns, in the evening on the bench for whoever still wants a line, at night over the railing
    one('writer-day', ROOM, -1.75, -1.32, OUT, 'hears', { ...WRITER, ...sits, dry: true, hours: [7, 12] }), one('writer-noon', TEA, 1.5, .8, UP, 'eat', { ...WRITER, hours: [12, 14] }), one('writer-late', ROOM, -1.75, -1.32, OUT, 'hears', { ...WRITER, ...sits, dry: true, hours: [14, 18] }), one('writer-evening', 21, 2.3, seat, UP, 'hears', { ...WRITER, ...sits, hours: [18, 23] }), one('writer-night', 21, 1.1, 5.35, OUT, 'rail', { ...WRITER, hours: [23, 7] }),
    // the furniture porter: he waits for somebody to tell him where to
    one('mover-day', 22, 3.3, 1.2, OUT, 'hip', { ...MOVER, hours: [6, 12] }), one('mover-noon', 20, -2.85, seat, UP, 'bowl', { ...MOVER, ...sits, hours: [12, 14] }), one('mover-late', 21, 3.4, 1.3, OUT + 30, 'pockets', { ...MOVER, hours: [14, 20] }), one('mover-evening', TEA, 1.5, .8, UP, 'cup', { ...MOVER, hours: [20, 24] }), one('mover-night', 20, 3.2, 1.1, OUT, 'behind', { ...MOVER, hours: [0, 6] }),
    // the bun carrier, when she isn't on her round (below)
    one('buns-noon', TEA, 2.6, 1.7, OUT, 'calls', { ...BUNS, hours: [11, 17] }), one('buns-evening', 17, 1.6, 2, OUT + 60, 'calls', { ...BUNS, hours: [17, 22] }), one('buns-night', TEA, 2.6, 1.7, OUT + 40, 'cup', { ...BUNS, hours: [22, 5] }),
  ],
  rounds: [
    { id: 'buns-round', ...BUNS, along: [at(TEA, 1.5, 1.3, .03), at(19, 0, 2.9, .03), at(21, 0, 3, .03), at(ROOM, 1.2, 1.8, .03)], carries: 'bag', pace: .9, hours: [5, 11], stops: [{ at: 0, secs: 12 }, { at: 1, secs: 6 }, { at: 3, secs: 9 }] },
    { id: 'parcels', along: [at(16, -2.4, 1.6, .03), at(18, 0, 2.7, .03), at(20, 0, 2.2, .03), at(ROOM, 1.7, 1.6, .03)], carries: 'parcel', pace: 1, voice: 'porter', stops: [{ at: 0, secs: 7 }, { at: 3, secs: 11 }] },
    { id: 'to-and-fro', along: [at(17, 1.8, 2.6, .03), at(19, 0, 1.9, .03), at(21, 0, 2, .03), at(23, 0, 2.6, .03)], carries: 'behind', pace: .7, voice: 'granny', stops: [{ at: 0, secs: 9, does: 'up', facing: (frame(17).turn + UP) * RAD }, { at: 2, secs: 14, does: 'wave', facing: (frame(21).turn + UP) * RAD }] },
  ],
};

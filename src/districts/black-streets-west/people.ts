// Who is on the west bank: those who bring things over the river by night and those who buy them, and those who play in the hall. The most important first; an id never changes once it is out
// (src/zone/people.ts). Before the first deck, by the pipes, nobody of them stands: there the wharf rats are at work.
import type { Vec } from '../../core/hook';
import type { People, Stands } from '../../zone/people';
import { TABLES } from './decks';
import { Y, turnAt, west } from './where';

const at = (n: number, along: number, out: number): Vec => { const [x, z] = west(n, along, out); return { x, y: Y + .03, z }; }, face = (n: number, turn: number): number => (turnAt(n) + 180 + turn) * Math.PI / 180;
/** `turn`: 0 looks over the river, 90 upstream, 180 at the houses */
const one = (id: string, n: number, along: number, out: number, turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => ({ id, at: at(n, along, out), facing: face(n, turn), does, role: 'watcher', dry: true, ...more });
/** at a table in the hall, on one of its four stools */
const plays = (id: string, k: number, side: readonly [along: number, out: number], does: Stands['does'], more: Partial<Stands> = {}): Stands => one(id, 13, TABLES[k]![0] + side[0] * 1.02, TABLES[k]![1] + side[1] * 1.02, side[0] ? side[0] * 90 : side[1] > 0 ? 180 : 0, does, { role: 'sitter', seat: .42, ...more });
export const people: People = {
  stands: [
    // of the contracts: what came by boat, and who waits for it
    one('boatman', 8, 2, 4.6, 180, 'hip', { voice: 'porter', name: 'Boatman' }), one('bank', 13, 3.6, 3.9, 180, 'fold', { voice: 'tiles', name: 'Hall keeper' }),
    // the hall: three tables
    plays('dice-1', 0, [-1, 0], 'over', { voice: 'tiles' }), plays('dice-2', 0, [0, 1], 'cup', { voice: 'shop' }), plays('tiles-1', 1, [-1, 0], 'chats', { voice: 'granny' }), plays('tiles-2', 1, [1, 0], 'over', { voice: 'bun' }), plays('tiles-3', 1, [0, 1], 'hears', { voice: 'porter' }), plays('cards-1', 2, [1, 0], 'laughs', { voice: 'skewer', hours: [16, 4] }), plays('cards-2', 2, [0, -1], 'fold', { voice: 'shop', hours: [16, 4] }),
    // the market on the decks
    one('eels', 7, 3.4, 5.6, 180, 'calls', { role: 'vendor', voice: 'skewer' }), one('buys-eels', 7, 3.6, 3.4, 0, 'haggles', { role: 'customer', voice: 'granny' }), one('radios', 9, 6.4, 5.6, 180, 'sell', { role: 'vendor', voice: 'shop' }), one('listens', 9, 6.1, 3.4, 0, 'hears', { role: 'customer', voice: 'bun' }),
    one('rail-1', 9, -.2, 5.8, 0, 'rail', { voice: 'tiles' }), one('smokes', 11, 1.6, -.1, 0, 'phone', { voice: 'porter' }), one('counts', 10, 4.8, 3.5, 20, 'talk', { voice: 'shop' }),
  ],
  rounds: [
    { id: 'unloads', along: [at(8, 2.6, 4.2), at(8, 2.6, 3), at(9, 2, 3), at(10, 2, 3.2), at(10, 5, 1.4), at(11, 3, .3), at(12, 4, .4), at(13, 1.4, 1.6)], pace: 1, carries: 'crate', voice: 'porter', stops: [{ at: 0, secs: 7, does: 'over' }, { at: 6, secs: 5 }] },
    { id: 'strolls', along: [at(14, 4, 1.4), at(13, 2, 1.2), at(12, 2, .3), at(11, 1, .2), at(10, 3, .4), at(9, 1, 1), at(7, 6, 1.6)], pace: .85, voice: 'tiles', stops: [{ at: 0, secs: 8 }, { at: 6, secs: 9, does: 'phone' }] },
    { id: 'sack', along: [at(10, 1, 2.6), at(9, 2.4, 3.3), at(8, 3, 2.8), at(7, 4.8, 2.6)], pace: .95, voice: 'shop', carries: 'sack', stops: [{ at: 0, secs: 6 }, { at: 3, secs: 6 }] },
  ],
};

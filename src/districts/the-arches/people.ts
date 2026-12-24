// Who is on the roof over the arches and on its stair: those who sort, those who melt, the man at the scale, and who rests on the terraces. The most important first; an id never changes
// once it is out. Between z 207 and 221 nobody stands: there the copper thieves are at work.
import type { People, Stands } from '../../zone/people';
import { BENCHES } from './plan';
import { LEVELS, on, TO, Y, type Level } from './where';

const RAD = Math.PI / 180, S = 0, N = 180, E = 90, W = -90, at = (x: number, z: number) => ({ x, y: Y + .03, z }), up = (l: Level, a: number, b: number) => { const [x, z] = on(a, b); return { x, y: LEVELS[l] + .03, z }; };
const one = (id: string, x: number, z: number, turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => ({ id, at: at(x, z), facing: turn * RAD, does, role: 'watcher', ...more });
const stair = (id: string, l: Level, a: number, b: number, turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => ({ id, at: up(l, a, b), facing: turn * RAD, does, role: 'watcher', ...more });
const rests = (id: string, l: Level, b: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => stair(id, l, 9.4, b, TO.east, does, { role: 'sitter', seat: .445, ...more });
const bench = (id: string, k: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => { const [x, z, turn] = BENCHES[k]!; return one(id, x, z, turn, does, { role: 'sitter', seat: .46, ...more }); };
export const people: People = {
  stands: [
    one('buys-copper', -194.6, 200.7, E, 'hip', { voice: 'tiles', name: 'Copper Sam' }), stair('has-coil', 0, 7.4, -3.4, TO.south, 'behind', { voice: 'granny', name: 'Auntie Fong' }), one('melts', -193.5, 202.6, S, 'over', { voice: 'porter', name: 'Melter Yiu' }), one('sorts-1', -192.1, 201.6, E, 'over', { voice: 'granny' }),
    one('sorts-2', -190.6, 203.6, S, 'over', { voice: 'bun' }), one('sells', -196, 205.6, N, 'calls', { role: 'vendor', voice: 'skewer' }), one('looks', -196.4, 202.7, S, 'haggles', { role: 'customer', voice: 'tiles', hours: [8, 22] }), one('smith', -203.9, 204, E, 'fold', { voice: 'porter' }),
    bench('eats', 0, 'eat', { voice: 'porter', hours: [10, 23] }), bench('talks', 2, 'tells', { voice: 'tiles' }), bench('waits', 3, 'phone', { voice: 'bun' }), one('listens', -196, 201.9, N, 'laughs', { voice: 'shop', hours: [9, 23] }), one('rail', -190.5, 188.6, E, 'rail', { voice: 'tiles' }),
    rests('rests-1', 0, -1.2, 'old', { voice: 'granny' }), rests('rests-2', 1, -1.8, 'cup', { voice: 'porter' }), stair('rests-3', 1, 8.1, -.6, TO.east, 'chats', { voice: 'bun' }), rests('rests-4', 2, -1.4, 'phone', { voice: 'skewer' }), stair('sweeps', 2, 6.6, -3.6, TO.south, 'behind', { voice: 'shop' }),
  ],
  rounds: [
    { id: 'sacks', along: [at(-195.6, 183.6), at(-196, 191), at(-198, 197), at(-199, 204.4)], pace: .95, carries: 'bag', stops: [{ at: 0, secs: 6 }, { at: 3, secs: 7, does: 'hip' }] },
    { id: 'boy', along: [at(-193, 192.2), at(-192.6, 186), at(-192.6, 181.8)], pace: 1.15, stops: [{ at: 0, secs: 5 }, { at: 2, secs: 5, does: 'phone' }] },
  ],
};

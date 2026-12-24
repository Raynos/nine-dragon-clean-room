// Who is on Rope Street and on its stair: the weigher on the lowest terrace, the men at the hoists, sellers at the rail, and those who rest on the way up. The most important first; an id never
// changes once it is out. In the yard (from z 220 on) nobody stands: there the rope cutters are at work.
import type { People, Stands } from '../../zone/people';
import { BENCHES } from './plan';
import { LEVELS, on, rimAt, TO, Y, type Level } from './where';

const RAD = Math.PI / 180, S = 0, N = 180, E = 90, W = -90, at = (x: number, z: number) => ({ x, y: Y + .03, z }), up = (l: Level, a: number, b: number) => { const [x, z] = on(a, b); return { x, y: LEVELS[l] + .03, z }; };
const one = (id: string, x: number, z: number, turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => ({ id, at: at(x, z), facing: turn * RAD, does, role: 'watcher', ...more });
const stair = (id: string, l: Level, a: number, b: number, turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => ({ id, at: up(l, a, b), facing: turn * RAD, does, role: 'watcher', ...more });
const rests = (id: string, l: Level, b: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => stair(id, l, 1.9, b, TO.east, does, { role: 'sitter', seat: .445, ...more });
const bench = (id: string, k: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => { const [x, z, turn] = BENCHES[k]!; return one(id, x, z, turn, does, { role: 'sitter', seat: .46, ...more }); };
export const people: People = {
  stands: [
    one('weighs', -196.2, 184.6, E, 'over', { voice: 'tiles', name: 'Weigher Ko' }), stair('waits-sack', 2, -.9, 4.8, TO.north, 'behind', { voice: 'porter', name: 'Porter Ngan' }), one('hoist-1', rimAt(202.7) - 1.1, 202.7, E, 'points', { voice: 'porter', name: 'Hoist Bo' }), one('counts', -201.9, 191, W, 'fold', { voice: 'shop' }),
    one('fish', -199.85, 206.6, W, 'calls', { role: 'vendor', voice: 'skewer' }), one('buys', -202.5, 206.9, E, 'haggles', { role: 'customer', voice: 'bun', hours: [8, 22] }), one('fruit', -199.4, 213.2, W, 'over', { role: 'vendor', voice: 'granny' }), one('rope-maker', -205.8, 203, E, 'behind', { voice: 'tiles' }),
    bench('eats', 0, 'eat', { voice: 'porter', hours: [10, 23] }), bench('old', 1, 'old', { voice: 'granny', hours: [6, 22] }), one('cage', rimAt(216) - .8, 214.9, E, 'cage', { voice: 'tiles', hours: [5, 21] }), one('chats', rimAt(216) - 1.7, 215.4, E, 'chats', { voice: 'bun', hours: [7, 21] }), one('lodger', -206.1, 215, E, 'phone', { voice: 'skewer' }),
    rests('rests-1', 1, -1.5, 'cup', { voice: 'porter' }), rests('rests-2', 1, -2.1, 'tells', { voice: 'tiles' }), rests('rests-3', 2, -1.2, 'old', { voice: 'granny' }), rests('rests-4', 3, -1.6, 'phone', { voice: 'bun' }), stair('looks-up', 3, 1.7, 1.2, TO.east, 'rail', { voice: 'shop' }), stair('top', 0, 1.7, 3, TO.east, 'rail', { voice: 'porter' }),
  ],
  rounds: [
    { id: 'porter', along: [at(-203.6, 194.4), at(-203.8, 204), at(-203.8, 217)], pace: 1.05, carries: 'bag', stops: [{ at: 0, secs: 5 }, { at: 2, secs: 8, does: 'hip' }] },
    { id: 'porter-2', along: [at(-198, 191.4), at(-198.4, 186), at(-198.8, 181.6)], pace: .95, carries: 'bag', stops: [{ at: 0, secs: 7 }, { at: 2, secs: 6, does: 'hip' }] },
    { id: 'housewife', along: [at(-202.6, 218), at(-202.4, 209.4), at(-202.8, 204.4), at(-203, 198.4)], pace: .85, stops: [{ at: 0, secs: 8 }, { at: 3, secs: 9, does: 'phone' }] },
  ],
};

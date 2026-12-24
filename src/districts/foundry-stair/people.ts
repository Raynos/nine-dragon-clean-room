// Who is on the last of the porters' stair and in the lane at its foot: porters who rest, those who sell, and whoever carries bars. The most important first; an id never changes once it is out.
import type { People, Stands } from '../../zone/people';
import { BENCHES } from './plan';
import { LEVELS, on, TO, westAt, Y, type Level } from './where';

const RAD = Math.PI / 180, S = 0, E = 90, W = -90, at = (x: number, z: number) => ({ x, y: Y + .03, z }), up = (l: Level, a: number, b: number) => { const [x, z] = on(a, b); return { x, y: LEVELS[l] + .03, z }; };
const one = (id: string, x: number, z: number, turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => ({ id, at: at(x, z), facing: turn * RAD, does, role: 'watcher', ...more });
const rests = (id: string, l: Level, b: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => ({ id, at: up(l, 12.9, b), facing: TO.east * RAD, does, role: 'sitter', seat: .445, ...more });
const bench = (id: string, k: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => { const [x, z, turn] = BENCHES[k]!; return one(id, x, z, turn, does, { role: 'sitter', seat: .46, ...more }); };
const sells = (id: string, z: number, more: Partial<Stands> = {}): Stands => one(id, westAt(z) + .7, z, E, 'calls', { role: 'vendor', ...more });
export const people: People = {
  stands: [
    sells('sells-tin', 203.6, { voice: 'shop' }), sells('sells-iron', 216.2, { voice: 'porter', name: 'Iron Bo' }), sells('sells-soup', 212.4, { voice: 'bun' }), one('buys', westAt(203.6) + 2.95, 203.4, W, 'haggles', { role: 'customer', voice: 'tiles', hours: [8, 23] }),
    bench('eats', 0, 'eat', { voice: 'porter' }), one('warms-1', -184.9, 195, 130, 'over', { voice: 'granny' }), one('warms-2', -184.9, 193.4, 45, 'chats', { voice: 'porter' }), rests('rests-1', 0, 1.4, 'old', { voice: 'granny' }), rests('rests-2', 1, -1.8, 'cup', { voice: 'porter' }), one('waits', -187.6, 183.2, S, 'phone', { voice: 'skewer', hours: [7, 23] }),
  ],
  rounds: [{ id: 'bars', along: [at(-187.6, 188), at(-186.8, 197), at(-186.4, 206)], pace: .95, carries: 'bag', stops: [{ at: 0, secs: 6 }, { at: 2, secs: 7, does: 'hip' }] }],
};

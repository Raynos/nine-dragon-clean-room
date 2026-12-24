// Who is in the dam gardens: the old people at the two card tables, those who weed, water and cut, who feeds the hens, and who has only come to sit. The most important first; an id never changes
// once it is out. Nobody fights here.
import type { People, Stands } from '../../zone/people';
import { stool } from './plan';
import { Y } from './where';

const RAD = Math.PI / 180, N = 180, S = 0, E = 90, W = -90, at = (x: number, z: number) => ({ x, y: Y + .03, z });
const one = (id: string, x: number, z: number, turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => ({ id, at: at(x, z), facing: turn * RAD, does, role: 'watcher', ...more });
const plays = (id: string, t: number, k: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => { const [x, z, turn] = stool(t, k); return one(id, x, z, turn, does, { role: 'sitter', seat: .43, ...more }); };
const bench = (id: string, x: number, z: number, turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => one(id, x, z, turn, does, { role: 'sitter', seat: .46, ...more });
export const people: People = {
  stands: [
    one('tap', 96.75, -181.2, W, 'over', { voice: 'porter', name: 'Uncle Bing' }), one('melons', 100.05, -193.5, E, 'hip', { voice: 'granny', name: 'Mrs Lo' }), one('feeds', 113.2, -240.4, N, 'over', { voice: 'granny', name: 'Auntie Fei' }), one('lends', 110.2, -243.9, W, 'fold', { voice: 'shop', name: 'Old Tam' }),
    plays('cards-1', 0, 0, 'tells', { voice: 'tiles' }), plays('cards-2', 0, 1, 'cup', { voice: 'granny' }), plays('cards-3', 0, 2, 'old', { voice: 'porter' }), plays('cards-4', 0, 3, 'chats', { voice: 'shop' }), plays('tiles-1', 1, 1, 'cup', { voice: 'granny' }), plays('tiles-2', 1, 2, 'chats', { voice: 'tiles' }), plays('tiles-3', 1, 3, 'fan', { voice: 'bun' }),
    bench('dam-1', 88.9, -232.9, -98, 'old', { voice: 'tiles' }), bench('dam-2', 90.3, -238.4, -110, 'cup', { voice: 'granny', hours: [7, 23] }), bench('gate-1', 96.4, -183.4, E, 'chats', { voice: 'bun' }), one('rail', 91.6, -240.6, W, 'rail', { voice: 'bun' }),
    one('weeds-1', 103.4, -186.25, N, 'over', { voice: 'porter' }), one('weeds-2', 102.3, -206.75, N, 'over', { voice: 'granny' }), one('cuts', 108.6, -233, S, 'over', { voice: 'shop' }), one('looks', 113.6, -233.6, N, 'behind', { voice: 'tiles' }), one('hangs', 119.1, -236.4, W, 'up', { voice: 'granny' }), one('hens', 97.4, -199.4, W, 'hip', { voice: 'bun', hours: [6, 24] }),
  ],
  rounds: [
    { id: 'water', along: [at(97.9, -182.6), at(98, -198), at(98, -214), at(98, -229), at(98.2, -233.3), at(106, -233.3)], pace: .9, carries: 'pole', voice: 'porter', stops: [{ at: 0, secs: 7, does: 'over' }, { at: 5, secs: 8, does: 'hip' }] },
    { id: 'basket', along: [at(99.6, -238.6), at(99.7, -222), at(99.7, -203.4), at(106.9, -202.8), at(107, -190)], pace: .8, carries: 'bag', voice: 'granny', stops: [{ at: 0, secs: 6 }, { at: 4, secs: 9, does: 'over' }] },
  ],
};

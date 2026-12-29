// Who is under the Night Market: those who wash up, he who loads the endless rope, she who counts, the cooks on their break, and who only comes through. The most important first; an id never changes once it is out.
import type { Vec } from '../../core/hook';
import type { People, Stands } from '../../zone/people';
import { BENCHES, WAY, Y } from './where';

const RAD = Math.PI / 180, N = 180, S = 0, E = 90, W = -90, at = (x: number, z: number): Vec => ({ x, y: Y + .03, z });
const one = (id: string, x: number, z: number, turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => ({ id, at: at(x, z), facing: turn * RAD, does, role: 'watcher', ...more });
const sits = (id: string, n: number, side: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => { const [x, z, turn] = BENCHES[n]!, t = turn * RAD; return one(id, x + side * Math.cos(t), z - side * Math.sin(t), turn, does, { role: 'sitter', seat: .46, ...more }); };
const way = WAY.map(([x, z]) => at(x, z)), back = [...way].reverse();
export const people: People = {
  stands: [
    one('loads', -10.05, 118.3, E, 'up', { voice: 'porter', name: 'Twice Lau' }), one('counts', -5, 86.5, W, 'behind', { voice: 'granny', name: 'Tally Moon' }), one('washes-1', -17.95, 116.25, W, 'fold', { voice: 'tiles', name: 'Packer Lok' }), one('washes-2', -17.95, 120.2, W, 'over', { voice: 'bun' }), one('washes-3', -20.05, 119.2, E, 'over', { voice: 'granny' }), one('washes-4', -16.05, 116, E, 'over', { voice: 'shop' }), one('washes-5', -16.05, 119.47, E, 'over', { voice: 'skewer' }), one('dries', -13.95, 117.4, W, 'fold', { voice: 'bun' }),
    one('tea', 9.75, 85.2, W, 'sell', { role: 'vendor', voice: 'granny' }), one('child', -21.7, 110.9, 50, 'points', { child: true }), sits('cook-1', 0, -.35, 'cup', { voice: 'porter' }), sits('cook-2', 0, .35, 'chats', { voice: 'tiles' }), sits('cook-3', 1, -.3, 'fan', { voice: 'shop' }), sits('cook-4', 1, .4, 'old', { voice: 'skewer' }), one('cook-5', 5.8, 86.3, N, 'hip', { voice: 'bun' }), sits('waits', 2, .3, 'chats', { voice: 'granny' }), one('shelves', -23.35, 114.6, W, 'up', { voice: 'porter' }), one('steamers', -14.4, 94.7, S, 'up', { voice: 'shop' }),
  ],
  rounds: [
    { id: 'brings', along: way, pace: .9, carries: 'crate', voice: 'porter', stops: [{ at: 0, secs: 6 }, { at: 16, secs: 9, does: 'over' }] }, { id: 'goes', along: back, pace: .85, carries: 'bag', voice: 'shop', stops: [{ at: 0, secs: 7 }, { at: 13, secs: 8, does: 'watch', facing: 0 }] },
    { id: 'bowls', along: [at(-13.4, 120.9), at(-11.7, 119.7), at(-11.2, 118.9)], pace: .7, carries: 'crate', voice: 'tiles', stops: [{ at: 0, secs: 8, does: 'over' }, { at: 2, secs: 6 }] },
  ],
  crowd: { most: 6, phone: 3, places: [{ does: 'walks', along: [at(10.6, 89.2), at(6, 90.4), at(-1, 90.4), at(-7, 90)], many: 3 }, { does: 'walks', along: [at(-11.4, 90.4), at(-22, 91.6), at(-23, 98)], many: 2 }] },
};

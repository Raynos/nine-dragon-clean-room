// Who is in the chess yard: the two who play, high up behind their generals, the one who calls their moves, those who know better on the steps and at the stone tables, and the mender of the lanterns. The
// most important first; an id never changes once it is out.
import type { Vec } from '../../core/hook';
import type { People, Stands } from '../../zone/people';
import { SEATS, STEPS, TABLES, UP, Y } from './where';

const RAD = Math.PI / 180, N = 180, S = 0, E = 90, W = -90, at = (x: number, z: number): Vec => ({ x, y: Y + .03, z });
const one = (id: string, x: number, z: number, turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => ({ id, at: at(x, z), facing: turn * RAD, does, role: 'watcher', ...more });
const plays = (id: string, k: number, does: Stands['does'], more: Partial<Stands>): Stands => { const [x, z, turn] = SEATS[k]!; return { ...one(id, x, z, turn, does, { role: 'sitter', seat: .46, ...more }), at: { x, y: Y + UP + .05 - .46, z } }; };
/** on the nth step from below, at z */ const looks = (id: string, k: number, z: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => ({ ...one(id, STEPS.x + (k + .42) * STEPS.deep, z, W, does, { role: 'sitter', seat: .46, ...more }), at: { x: STEPS.x + (k + .42) * STEPS.deep, y: Y + k * STEPS.high, z } });
/** at a stone table, on one of its two stools */ const table = (id: string, k: number, side: -1 | 1, does: Stands['does'], more: Partial<Stands> = {}): Stands => { const [x, z, turn] = TABLES[k]!, t = turn * RAD; return one(id, x + Math.sin(t) * side * .92, z + Math.cos(t) * side * .92, turn + (side > 0 ? 180 : 0), does, { role: 'sitter', seat: .45, ...more }); };
export const people: People = {
  stands: [
    plays('south', 0, 'old', { voice: 'tiles', name: 'Old Gao' }), plays('north', 1, 'old', { voice: 'granny', name: 'Widow Shen' }), one('caller', 89.3, -9.6, W, 'calls', { voice: 'porter', name: 'Caller Bing' }), one('mender', 69.6, -13.4, S, 'over', { voice: 'granny', name: 'Mender Hui' }),
    looks('steps-1', 0, -16.9, 'cup', { voice: 'shop' }), looks('steps-2', 1, -15.4, 'chats', { voice: 'skewer' }), looks('steps-3', 1, -17.2, 'laughs', { voice: 'porter' }), looks('steps-4', 2, -14.8, 'old', { voice: 'tiles' }),
    table('table-1', 0, -1, 'old', { voice: 'tiles' }), table('table-2', 0, 1, 'over', { voice: 'shop' }), table('table-3', 1, -1, 'cup', { voice: 'porter' }), table('table-4', 1, 1, 'old', { voice: 'granny' }), table('table-5', 3, -1, 'over', { voice: 'shop' }), table('table-6', 3, 1, 'old', { voice: 'tiles' }), one('pours', 73.6, -28.9, N, 'sell', { role: 'vendor', voice: 'granny' }), one('knows-better', 57, -14.6, W, 'points', { voice: 'skewer' }),
    one('noodles', 53.4, -25.15, S, 'sell', { role: 'vendor', voice: 'skewer' }), one('cakes', 56.8, -25.15, S, 'sell', { role: 'vendor', voice: 'granny' }), one('wicks', 64.6, -11.15, N, 'sell', { role: 'vendor', voice: 'shop' }), one('eats', 53.2, -22.4, N, 'bowl', { role: 'customer' }),
    one('child-1', 79.6, -10.6, 40, 'points', { child: true }), one('child-2', 80.6, -9.6, 220, 'laughs', { child: true }), one('watches-1', 74.3, -9.4, E, 'watch', { voice: 'bun' }), one('watches-2', 88.9, -19 + 1.6, N + 120, 'watch', { voice: 'shop' }),
  ],
  rounds: [
    { id: 'pulls', along: [at(88.6, -2.4), at(88.6, -9), at(88.4, -16.2), at(79, -16.9), at(75.2, -16)], pace: 1, carries: 'bag', voice: 'porter', stops: [{ at: 0, secs: 9, does: 'watch', facing: N * RAD }, { at: 2, secs: 8, does: 'hip' }, { at: 4, secs: 10, does: 'watch', facing: E * RAD }] },
    { id: 'home', along: [at(63, -29), at(62.4, -22), at(64, -16.6), at(71.4, -15.8), at(76, -15.6), at(77.2, -12.2)], pace: .85, carries: 'crate', voice: 'shop', stops: [{ at: 0, secs: 6 }, { at: 5, secs: 16, does: 'watch', facing: E * RAD }] },
  ],
  crowd: { most: 8, phone: 4, places: [{ does: 'walks', along: [at(86.6, -2.4), at(85.6, -10), at(78, -14.6), at(64, -17)], many: 5 }, { does: 'walks', along: [at(62.8, -28), at(61.8, -18), at(60.6, -13.6)], many: 3 }] },
};

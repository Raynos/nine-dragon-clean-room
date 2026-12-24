// Who is in the painters' yard: two who rehearse before the painted sea, those who watch them, the painters, and three who sell to all of them. The most important first; an id never changes once it is out.
import type { Vec } from '../../core/hook';
import type { People, Stands } from '../../zone/people';
import { BENCHES, STAGE, Y, stage } from './where';

const RAD = Math.PI / 180, N = 180, S = 0, W = -90, at = (x: number, z: number): Vec => ({ x, y: Y + .03, z });
const one = (id: string, x: number, z: number, turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => ({ id, at: at(x, z), facing: turn * RAD, does, role: 'watcher', ...more });
/** on the stage, `side` to the right as the benches see it */ const plays = (id: string, side: number, out: number, turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => { const [x, z] = stage(side, out); return { ...one(id, x, z, turn, does, more), at: { x, y: Y + STAGE.high + .01, z } }; };
/** on the nth bench, `side` metres from its middle */ const sits = (id: string, n: number, side: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => { const [x, z, turn] = BENCHES[n]!, t = turn * RAD; return one(id, x + side * Math.cos(t), z - side * Math.sin(t), turn, does, { role: 'sitter', seat: .46, ...more }); };
export const people: People = {
  stands: [
    plays('general', 1.1, 2.6, 60, 'calls', { voice: 'porter', name: 'The General', dry: true }), plays('lady', -1.2, 2.5, 110, 'points', { voice: 'bun', name: 'The Lady', dry: true }), one('paints-sea', 80.5, 20.9, -70, 'hip', { voice: 'granny', name: 'Auntie Primer' }), one('paints-grove', 94.6, 24.1, 57, 'over', { voice: 'tiles', name: 'Two-Coats Yim' }),
    one('drums', 80.4, 12, 60, 'drum', { voice: 'skewer' }), one('noodles', 92.8, 11.75, S, 'sell', { role: 'vendor', voice: 'skewer' }), one('colours', 97.2, 11.75, S, 'sell', { role: 'vendor', voice: 'shop', name: 'Pigment Lau' }), one('tea', 78.15, 29.8, 90, 'sell', { role: 'vendor', voice: 'granny' }),
    sits('looks-1', 0, -.3, 'cup', { voice: 'granny' }), sits('looks-2', 0, .35, 'chats', { voice: 'shop' }), sits('looks-3', 3, .3, 'laughs', { voice: 'porter' }), sits('looks-4', 2, -.35, 'old', { voice: 'tiles' }), one('child-1', 80.9, 17.9, W, 'points', { child: true }), one('child-2', 80.8, 15.6, W, 'laughs', { child: true }),
    one('eats', 92.5, 14.5, N, 'bowl', { role: 'customer' }), one('chooses', 97.5, 14.5, N, 'over', { role: 'customer' }), one('drinks', 80.3, 30, W, 'cup', { role: 'customer' }), one('mends', 80, 25.2, 160, 'fold', { voice: 'granny' }),
  ],
  rounds: [
    { id: 'carries', along: [at(87.4, .6), at(87.2, 9.6), at(88.8, 15), at(89.4, 22), at(86.2, 27.6), at(83.8, 33), at(84.4, 37)], pace: .95, carries: 'crate', voice: 'porter', stops: [{ at: 0, secs: 6 }, { at: 3, secs: 7, does: 'hip' }, { at: 6, secs: 6 }] },
    { id: 'home', along: [at(108.6, 32), at(107.4, 27.6), at(105, 25.2), at(100.6, 20.6), at(92, 17.4), at(88.6, 19.6)], pace: .85, carries: 'bag', voice: 'shop', stops: [{ at: 0, secs: 7 }, { at: 5, secs: 14, does: 'watch', facing: W * RAD }] },
  ],
  crowd: { most: 6, phone: 3, places: [{ does: 'walks', along: [at(87.6, 2), at(88.8, 15), at(86.4, 27)], many: 3 }, { does: 'walks', along: [at(107, 30), at(100, 20), at(90.4, 23.6)], many: 3 }] },
};

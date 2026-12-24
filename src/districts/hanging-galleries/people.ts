// Who works on the galleries: those who wash the windows, those who sew the curtains, porters with other people's furniture. The most important first; an id never changes once it is out
// (src/zone/people.ts). On the third storey from slice 25 to 27, and on the fourth from 25 to 27, nobody stands: there the men are who want money for every cupboard.
import type { Vec } from '../../core/hook';
import type { People, Stands } from '../../zone/people';
import { FLIGHTS, UP, deck, on, walk } from './plan';

const at = (k: number, n: number, x: number, z: number): Vec => { const [X, Y, Z] = on(deck(k, n), x, z, .03); return { x: X, y: Y, z: Z }; }, S = 0, N = 180, E = 90, W = -90;
const one = (id: string, k: number, n: number, x: number, z: number, turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => ({ id, at: at(k, n, x, z), facing: (deck(k, n).turn + turn) * Math.PI / 180, does, role: 'watcher', ...more });
const stair = (i: number, end: 0 | 1): Vec => { const f = FLIGHTS[i]!, [x, y, z] = on(walk(f.n), f.x[end], f.z, f.y[end] - UP + .03); return { x, y, z }; };
export const people: People = {
  stands: [
    one('cloth', 1, 28, 3.4, 1.5, N, 'fold', { voice: 'granny', name: 'Mrs Lau' }), one('hooks', 3, 23, 2.6, 2, W, 'hip', { voice: 'porter', name: 'Curtain hanger' }), /* (not on the lowest storey: that one lies in the letter walk's ground, and what he sells for a contract is only there in this one) */ one('soap', 1, 24, -1.4, 1.4, N, 'sack', { voice: 'shop', name: 'Soap seller' }), one('washes', 2, 24, .2, 1.3, N, 'up', { voice: 'tiles', name: 'Window washer' }),
    one('stall-1', 0, 24, 1.2, 4.7, N, 'calls', { role: 'vendor', voice: 'bun' }), one('stall-2', 0, 24, -2.2, 4.7, N, 'over', { role: 'vendor', voice: 'skewer' }), one('stall-3', 0, 28, .4, 4.7, N, 'calls', { role: 'vendor', voice: 'shop' }), one('stall-4', 1, 26, 1.8, 4.7, N, 'fold', { role: 'vendor', voice: 'granny' }), one('stall-5', 1, 27, .6, 4.7, N, 'over', { role: 'vendor', voice: 'tiles' }),
    one('eats', 0, 22, .3, 3.4, E, 'eat', { voice: 'porter', hours: [10, 24] }), one('sips', 0, 30, -.3, 3.2, W, 'cup', { voice: 'granny' }), one('wash-1', 0, 27, 3.7, 1, N, 'wash', { voice: 'bun' }), one('wash-2', 0, 23, -.4, 1, N, 'up', { voice: 'tiles' }), one('buys-1', 0, 24, .8, 2.7, S, 'haggles', { role: 'customer', voice: 'shop', hours: [8, 23] }), one('buys-2', 1, 26, 1.4, 2.6, S, 'haggles', { role: 'customer', voice: 'porter', hours: [8, 23] }),
    one('sews-1', 1, 25, -.8, 1.1, N, 'over', { voice: 'granny' }), one('sews-2', 1, 24, 2.8, 1.3, S, 'fold', { voice: 'bun' }), one('talk-1', 1, 23, -4, 2, E, 'chats', { voice: 'tiles' }), one('talk-2', 1, 23, -3.1, 2, W, 'talk', { voice: 'skewer' }), one('rests', 0, 26, -2.4, 1.2, S, 'pockets', { voice: 'porter' }), one('looks', 1, 29, 3.9, 4.6, S, 'rail', { voice: 'bun' }),
    one('sorts', 2, 29, 1.8, 1.5, N, 'crate', { voice: 'porter' }), one('view', 3, 22, -.6, 4.6, S, 'rail', { voice: 'granny' }), one('tops', 3, 24, 3.6, 1.8, W, 'chats', { voice: 'shop' }),
  ],
  rounds: [
    { id: 'porter-1', along: [at(0, 24, 3.6, 2.6), at(0, 27, 0, 2.2), at(0, 29, 3.6, 3), stair(2, 0), stair(2, 1), at(1, 29, -3.8, 2.4), at(1, 27, 0, 2.3), at(1, 24, 0, 2.4)], pace: .85, carries: 'pole', stops: [{ at: 0, secs: 8 }, { at: 7, secs: 9 }] },
    { id: 'tailor-walk', along: [at(1, 23, -3.6, 3), at(1, 26, 0, 2), at(1, 28, 2, 3), at(1, 30, 1.6, 2.2)], pace: .8, carries: 'bag', stops: [{ at: 0, secs: 7 }, { at: 3, secs: 9 }] },
    { id: 'washer-walk', along: [at(0, 22, -1.4, 2.4), at(0, 25, 0, 3.4), at(0, 28, 2, 2.4), at(0, 30, 2, 2.4)], pace: .9, carries: 'pole', stops: [{ at: 0, secs: 6 }, { at: 3, secs: 8 }] },
  ],
};

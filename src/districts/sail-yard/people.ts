// Who is in the sailmakers' yard: those who sew, those who dye, the one with the winch, and children under the sails. The most important first; an id never changes once it is out (src/zone/people.ts).
// In the eastern lane nobody stands: there the gang is.
import type { Vec } from '../../core/hook';
import type { People, Stands } from '../../zone/people';
import { BENCHES } from './plan';
import { Y } from './where';

const at = (x: number, z: number): Vec => ({ x, y: Y + .02, z }), S = 0, N = 180, E = 90, W = -90;
const one = (id: string, x: number, z: number, turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => ({ id, at: at(x, z), facing: turn * Math.PI / 180, does, role: 'watcher', ...more });
const bench = (id: string, k: number, along: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => { const [x, z, turn] = BENCHES[k]!, t = turn * Math.PI / 180; return one(id, x + Math.cos(t) * along, z - Math.sin(t) * along, turn, does, { role: 'sitter', seat: .46, ...more }); };
export const people: People = {
  stands: [
    one('maker', -8, -177.2, W, 'fold', { voice: 'porter', name: 'Sailmaker' }), bench('sews-1', 0, -.35, 'over', { voice: 'granny' }), bench('sews-2', 0, .4, 'over', { voice: 'tiles' }), bench('sews-3', 1, -.35, 'over', { voice: 'shop' }), bench('sews-4', 1, .4, 'chats', { voice: 'granny' }),
    one('dyes', -20.1, -171.6, 0, 'rakes', { voice: 'skewer' }), one('dyes-2', -17.4, -170.2, -40, 'hip', { voice: 'tiles' }), one('sells', -2.4, -185.5, S, 'calls', { role: 'vendor', voice: 'shop' }), one('buys', -2.6, -183.2, N, 'haggles', { role: 'customer', voice: 'bun' }),
    one('child-1', -3, -179.8, -60, 'up', { child: true, voice: 'bun' }), one('child-2', -1.6, -179, -70, 'point', { child: true, voice: 'bun' }), bench('rests-1', 2, -.3, 'eat', { voice: 'porter' }), bench('rests-2', 2, .35, 'up', { voice: 'skewer' }), one('planes', 13.4, -173.4, 20, 'over', { voice: 'porter' }),
    one('looks', 9.6, -177.8, N, 'pockets', { voice: 'tiles' }), one('nook', -16, -188.6, W, 'phone', { voice: 'skewer' }),
  ],
  rounds: [
    { id: 'carries', along: [at(-23.6, -174), at(-18, -177.6), at(-13.8, -179.9), at(-11.6, -184.4)], pace: .9, carries: 'bag', stops: [{ at: 0, secs: 6, does: 'hip' }, { at: 3, secs: 7, does: 'over' }] },
    { id: 'strolls', along: [at(11.6, -177), at(6.6, -175.6), at(1, -176.8), at(-5, -177)], pace: .8, stops: [{ at: 0, secs: 5 }, { at: 3, secs: 8, does: 'up' }] },
  ],
};

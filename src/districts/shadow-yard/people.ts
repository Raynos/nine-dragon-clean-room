// Who is in the shadow players' yards: those who watch the play, those who cut the puppets, and children before the lamp. The most important first; an id never changes once it is out
// (src/zone/people.ts). In the plaza's eastern end nobody stands: there the gang is.
import type { Vec } from '../../core/hook';
import type { People, Stands } from '../../zone/people';
import { BENCHES } from './plan';
import { Y } from './where';

const at = (x: number, z: number): Vec => ({ x, y: Y + .02, z }), S = 0, N = 180, E = 90, W = -90;
const one = (id: string, x: number, z: number, turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => ({ id, at: at(x, z), facing: turn * Math.PI / 180, does, role: 'watcher', ...more });
const bench = (id: string, k: number, along: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => { const [x, z, turn] = BENCHES[k]!, t = turn * Math.PI / 180; return one(id, x + Math.cos(t) * along, z - Math.sin(t) * along, turn, does, { role: 'sitter', seat: .46, ...more }); };
export const people: People = {
  stands: [
    one('keeper', 14.6, -86.2, 120, 'fold', { voice: 'granny', name: 'Shadow player' }), bench('sees-1', 0, -.3, 'up', { voice: 'tiles' }), bench('sees-2', 0, .35, 'cup', { voice: 'shop' }), bench('sees-3', 1, -.3, 'up', { voice: 'bun' }), bench('sees-4', 1, .35, 'eat', { voice: 'skewer' }), bench('sees-5', 2, 0, 'old', { voice: 'granny' }), bench('sees-6', 3, .1, 'fan', { voice: 'porter' }), bench('sees-7', 4, -.3, 'chats', { voice: 'shop' }), bench('sees-8', 4, .35, 'up', { voice: 'tiles' }),
    one('sees-9', 24.4, -86.4, -30, 'fold', { voice: 'porter' }), one('child-1', 18.4, -84.6, S, 'up', { child: true, voice: 'bun' }), one('child-2', 20.6, -84.5, S, 'points', { child: true, voice: 'bun' }),
    one('cuts', 30.4, -69.9, N, 'over', { voice: 'tiles' }), one('sells', 16.9, -92.0, S, 'calls', { role: 'vendor', voice: 'shop' }), one('buys', 17, -90.4, N, 'haggles', { role: 'customer', voice: 'skewer' }),
    one('hands-1', 21.6, -66.2, N, 'up', { child: true, voice: 'bun' }), one('hands-2', 17.9, -66.1, N, 'points', { child: true, voice: 'bun' }), one('lamp-man', 21, -64.6, N, 'hip', { voice: 'porter' }), bench('rests', 5, 0, 'cup', { voice: 'granny' }), bench('mends', 6, 0, 'over', { voice: 'tiles' }),
    one('looks', 10.9, -92.4, N, 'hip', { voice: 'bun' }), one('talks-1', 14.4, -66.2, E, 'talk', { voice: 'skewer' }), one('talks-2', 15.6, -66.3, W, 'laughs', { voice: 'shop' }),
  ],
  rounds: [
    { id: 'strolls', along: [at(4.8, -83.8), at(11, -84.8), at(12.8, -81.6), at(12.9, -75.4), at(12.6, -69)], pace: .8, stops: [{ at: 1, secs: 8, does: 'up' }, { at: 4, secs: 6, does: 'hip' }] },
    { id: 'oil', along: [at(33.6, -69), at(26.6, -70), at(26.5, -78), at(25.8, -83.6)], pace: .9, carries: 'bag', stops: [{ at: 0, secs: 7, does: 'over' }, { at: 3, secs: 6 }] },
  ],
};

// Who is in the noodle makers' yard: those who knead and pull, those who hang the noodles up and take them down, and whoever eats them. The most important first; an id never changes once it is out
// (src/zone/people.ts). In the southern yard nobody stands: there the gang is.
import type { Vec } from '../../core/hook';
import type { People, Stands } from '../../zone/people';
import { BENCHES } from './plan';
import { PULL, Y } from './where';

const at = (x: number, z: number): Vec => ({ x, y: Y + .02, z }), S = 0, N = 180, E = 90, W = -90;
const one = (id: string, x: number, z: number, turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => ({ id, at: at(x, z), facing: turn * Math.PI / 180, does, role: 'watcher', ...more });
const bench = (id: string, k: number, along: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => { const [x, z, turn] = BENCHES[k]!, t = turn * Math.PI / 180; return one(id, x + Math.cos(t) * along, z - Math.sin(t) * along, turn, does, { role: 'sitter', seat: .46, ...more }); };
/** the two with the rope of dough: they look at each other */
const [ax, az] = PULL.a, [bx, bz] = PULL.b, over = Math.atan2(bx - ax, bz - az) * 180 / Math.PI;
export const people: People = {
  stands: [
    one('maker', 50.2, -98.1, S, 'over', { voice: 'granny', name: 'Noodle maker' }), one('pulls-1', ax, az, over, 'cook', { voice: 'porter' }), one('pulls-2', bx, bz, over + 180, 'cook', { voice: 'skewer' }), one('stirs', 53.7, -96.2, N, 'cook', { voice: 'shop' }),
    one('flour', 49.2, -92.3, N, 'over', { voice: 'tiles' }), one('hangs-1', 47, -105.4, S, 'up', { voice: 'bun' }), one('hangs-2', 51.6, -105.5, N, 'up', { voice: 'tiles' }), one('coils', 54.75, -94.5, W, 'over', { voice: 'granny' }),
    bench('eats-1', 0, -.3, 'eat', { voice: 'porter' }), bench('eats-2', 0, .35, 'bowl', { voice: 'shop' }), bench('eats-3', 1, 0, 'eat', { voice: 'skewer' }), bench('eats-4', 2, -.3, 'chats', { voice: 'tiles' }), bench('eats-5', 2, .35, 'eat', { voice: 'bun' }),
    one('sells', 14.3, -102.3, N, 'calls', { role: 'vendor', voice: 'shop' }), one('buys', 14.1, -104.6, S, 'haggles', { role: 'customer', voice: 'bun' }),
    one('takes-1', 27.1, -113.4, N, 'up', { voice: 'tiles' }), one('packs', 29.4, -106.6, E, 'over', { voice: 'granny' }), one('child-1', 48.6, -101.2, N, 'point', { child: true, voice: 'bun' }), one('child-2', 47.7, -101.4, N, 'up', { child: true, voice: 'bun' }),
    one('herbs', 44.2, -70, W, 'hip', { voice: 'skewer' }), one('arch', 58.7, -87.4, W, 'fold', { voice: 'porter' }),
  ],
  rounds: [
    { id: 'carries', along: [at(48.6, -101.4), at(41, -101.6), at(33, -102), at(26, -106.4), at(18, -106.4), at(13.2, -106.2), at(10.4, -102.4)], pace: .95, carries: 'bag', stops: [{ at: 0, secs: 7, does: 'over' }, { at: 6, secs: 6 }] },
    { id: 'looks', along: [at(44.8, -78.6), at(44.9, -85), at(46.9, -88.9), at(50.8, -91.4), at(51.6, -93.7)], pace: .8, stops: [{ at: 0, secs: 6, does: 'hip' }, { at: 4, secs: 9, does: 'up' }] },
  ],
};

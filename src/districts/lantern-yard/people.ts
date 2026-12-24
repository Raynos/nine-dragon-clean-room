// Who is in the lantern makers' yards: those who bend the hoops, paste, dye and hang up, and those who carry them to the boats. The most important first; an id never changes once it is out
// (src/zone/people.ts). Under the tower, where the sheets hang, nobody stands: there the gang is.
import type { Vec } from '../../core/hook';
import type { People, Stands } from '../../zone/people';
import { BENCHES } from './plan';
import { GREAT, TABLES, Y } from './where';

const at = (x: number, z: number): Vec => ({ x, y: Y + .02, z }), S = 0, N = 180, E = 90, W = -90;
const one = (id: string, x: number, z: number, turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => ({ id, at: at(x, z), facing: turn * Math.PI / 180, does, role: 'watcher', ...more });
const bench = (id: string, k: number, along: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => { const [x, z, turn] = BENCHES[k]!, t = turn * Math.PI / 180; return one(id, x + Math.cos(t) * along, z - Math.sin(t) * along, turn, does, { role: 'sitter', seat: .46, ...more }); };
/** at the k-th table, on its far side, with the work before them */
const makes = (id: string, k: number, u: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => { const [x, z, turn] = TABLES[k]!, t = turn * Math.PI / 180, v = -.72; return one(id, x + u * Math.cos(t) + v * Math.sin(t), z - u * Math.sin(t) + v * Math.cos(t), turn, does, more); };
export const people: People = {
  stands: [
    makes('paster', 0, .2, 'over', { voice: 'granny', name: 'Lantern maker' }), one('dyer', 3.4, -70.75, S, 'over', { voice: 'tiles' }), one('great-1', GREAT.x - 2.95, GREAT.z + 1.5, E, 'pastes', { voice: 'porter' }), makes('bends', 1, -.4, 'over', { voice: 'tiles' }), makes('rings', 2, 0, 'fold', { voice: 'shop' }),
    one('stirs', 6.65, -67.6, N, 'rakes', { voice: 'skewer' }), one('great-2', GREAT.x + 2.95, GREAT.z + .4, W, 'pastes', { voice: 'bun' }), one('great-3', GREAT.x + 1.2, GREAT.z + 5.6, N, 'up', { voice: 'granny' }), one('loads', -5.9, -73.3, N, 'crate', { voice: 'porter' }),
    one('sells', -19.6, -59.6, N, 'calls', { role: 'vendor', voice: 'shop' }), one('buys', -19.3, -61.4, S, 'haggles', { role: 'customer', voice: 'bun' }), bench('rests-1', 0, -.3, 'cup', { voice: 'tiles' }), bench('rests-2', 0, .35, 'chats', { voice: 'granny' }), bench('old', 1, 0, 'old', { voice: 'porter' }), bench('watches', 2, .1, 'up', { voice: 'granny' }),
    one('child-1', -14.6, -58.3, S, 'points', { child: true, voice: 'bun' }), one('child-2', -10.9, -58.6, S, 'up', { child: true, voice: 'bun' }), one('hangs', -17.9, -62.8, W, 'up', { voice: 'skewer' }), one('talks-1', -1.6, -73.6, E, 'talk', { voice: 'shop' }), one('talks-2', -.4, -73.7, W, 'talk', { voice: 'porter' }),
    one('dries', 6.4, -60.2, E, 'fold', { voice: 'granny' }), one('looks', 4.4, -63.7, N, 'hip', { voice: 'bun' }),
  ],
  rounds: [
    { id: 'carries', along: [at(-3.6, -75.6), at(-3.4, -68), at(-7.6, -66), at(-10.2, -65.8), at(-17.6, -65.2)], pace: .95, carries: 'bag', stops: [{ at: 0, secs: 6 }, { at: 4, secs: 8, does: 'hip', facing: -Math.PI / 2 }] },
    { id: 'strolls', along: [at(-1.8, -75.4), at(-2.4, -70.5), at(-1, -67), at(2.6, -65.4), at(4.6, -60)], pace: .75, stops: [{ at: 0, secs: 5 }, { at: 4, secs: 9, does: 'up' }] },
  ],
};

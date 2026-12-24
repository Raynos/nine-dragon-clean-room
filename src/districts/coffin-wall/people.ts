// Who is in the coffin makers' street: joiners in the hall, stone cutters, those who paint lanterns and paper horses, mourners at the tea counter and at the altar. The most important first; an id
// never changes once it is out (src/zone/people.ts). Between z -106 and -84 nobody stands: there the plot sellers are at work.
import type { Vec } from '../../core/hook';
import type { People, Stands } from '../../zone/people';
import { BENCHES } from './plan';
import { Y, rim } from './where';

const at = (x: number, z: number): Vec => ({ x, y: Y + .03, z }), S = 0, N = 180, E = 90, W = -90;
const one = (id: string, x: number, z: number, turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => ({ id, at: at(x, z), facing: turn * Math.PI / 180, does, role: 'watcher', ...more });
const rail = (id: string, z: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => one(id, rim(z) - .8, z, E, does, more);
const bench = (id: string, k: number, along: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => { const [x, z, turn] = BENCHES[k]!, t = turn * Math.PI / 180; return one(id, x + Math.cos(t) * along, z - Math.sin(t) * along, turn, does, { role: 'sitter', seat: .46, ...more }); };
export const people: People = {
  stands: [
    // of the contracts: the master joiner wants his brass handles, the painter sends two white lanterns, and an old woman waits for them at the altar
    one('master', -94.2, -157.9, E, 'fold', { voice: 'tiles', name: 'Master joiner' }), one('smith', -90.9, -127, S, 'hip', { voice: 'porter', name: 'Handle smith' }), one('painter', -90.3, -113.4, E, 'hip', { voice: 'bun', name: 'Lantern painter' }), one('widow', -82.6, -173.9, N, 'old', { voice: 'granny', name: 'Old Mrs. Ng' }),
    one('planes', -95.6, -157.3, N, 'over', { voice: 'shop', hours: [6, 23] }), one('saws', -95.6, -161, N, 'over', { voice: 'skewer', hours: [5, 22] }), one('paints-lantern', -90.4, -116.4, W, 'over', { voice: 'bun', hours: [9, 2] }), one('paints-horse', -90.3, -108.2, W, 'over', { voice: 'shop', hours: [9, 2] }),
    one('mourner-1', -84.7, -173.9, N, 'fold', { voice: 'porter' }), one('mourner-2', -83.5, -173.7, N, 'listen', { voice: 'shop' }), bench('mourner-old', 4, .3, 'old', { voice: 'tiles' }), one('burns', -86.9, -167.4, E, 'over', { voice: 'granny', hours: [16, 3] }),
    one('buys-tea', -87.1, -173.6, N, 'cup', { role: 'customer', voice: 'skewer', hours: [6, 24] }), bench('eats', 3, .3, 'eat', { voice: 'porter', hours: [11, 1] }), bench('carver', 2, 0, 'cup', { voice: 'tiles', hours: [8, 24] }), one('haggles', -90, -151.5, W, 'haggles', { role: 'customer', voice: 'bun', hours: [8, 23] }), one('sells-box', -91, -151.7, E, 'chats', { role: 'vendor', voice: 'shop', hours: [8, 23] }),
    rail('looks-1', -133, 'rail', { voice: 'bun' }), rail('looks-2', -143.4, 'point', { voice: 'porter', hours: [15, 2] }), one('wreaths', -91, -147.4, E, 'calls', { role: 'vendor', voice: 'granny' }), one('sweeps', -90.8, -135.6, S, 'over', { voice: 'tiles', hours: [4, 12] }),
  ],
  rounds: [
    { id: 'boards', along: [at(-89.4, -119.6), at(-89.4, -125), at(-90.3, -128), at(-90.3, -146), at(-88.2, -150.5), at(-87.8, -158.4), at(-90.6, -160)], pace: .95, carries: 'sack', stops: [{ at: 0, secs: 6 }, { at: 6, secs: 9, does: 'watch', facing: W * Math.PI / 180 }] },
    { id: 'tea-round', along: [at(-87.2, -173), at(-90, -169), at(-88.4, -164), at(-87.8, -158), at(-86.9, -146), at(-87, -129.4)], pace: .85, carries: 'bag', stops: [{ at: 0, secs: 8 }, { at: 5, secs: 7, does: 'rail', facing: E * Math.PI / 180 }] },
    { id: 'flowers', along: [at(-80.4, -173.4), at(-85.6, -173), at(-88.9, -166), at(-87.8, -157.6)], pace: .8, stops: [{ at: 0, secs: 9 }, { at: 3, secs: 8, does: 'watch', facing: W * Math.PI / 180 }] },
  ],
};

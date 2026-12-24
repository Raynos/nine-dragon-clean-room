// Who is on the floating market: those who sell off the boats, those who buy, and who sits by the water. The most important first; an id never changes once it is out (src/zone/people.ts).
import type { Vec } from '../../core/hook';
import type { People, Stands } from '../../zone/people';
import { BENCHES } from './plan';
import { DECK, FLATS, ROOF, Y, onFlat } from './where';

const at = (x: number, z: number, y = Y): Vec => ({ x, y, z }), S = 0, N = 180, E = 90, W = -90;
const one = (id: string, x: number, z: number, turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => ({ id, at: at(x, z), facing: turn * Math.PI / 180, does, role: 'watcher', ...more });
/** on a deck */ const boat = (id: string, x: number, z: number, turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => one(id, x, z, turn, does, { at: at(x, z, DECK), ...more });
const bench = (id: string, k: number, along: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => { const [x, z, turn] = BENCHES[k]!, t = turn * Math.PI / 180; return one(id, x + Math.cos(t) * along, z - Math.sin(t) * along, turn, does, { role: 'sitter', seat: .46, ...more }); };
/** whoever sells on the k-th boat sits in the mouth of its roof and looks along it to where one steps on */
const sells = (id: string, k: number, does: Stands['does'], voice: Stands['voice']): Stands => { const f = FLATS[k]!, [x, z] = onFlat(f, .22, f[7] * (f[3] / 2 - ROOF.long - .1)); return boat(id, x, z, f[5] + (f[7] > 0 ? 180 : 0), does, { role: 'sitter', seat: .4, voice }); };
/** and who buys there stands on the free end, a step before the wares */
const buys = (id: string, k: number, does: Stands['does'], voice: Stands['voice'], more: Partial<Stands> = {}): Stands => { const f = FLATS[k]!, [x, z] = onFlat(f, .3, -f[7] * (f[3] / 2 - 1)); return boat(id, x, z, f[5] + (f[7] > 0 ? 0 : 180), does, { role: 'customer', voice, ...more }); };
export const people: People = {
  stands: [
    one('ferryman', -28.4, -78.5, N, 'hip', { voice: 'tiles', name: 'Ferryman' }), boat('fish-wife', -4.9, -86.4, E, 'over', { voice: 'granny' }), boat('cook', -17.2, -101.6, E, 'over', { voice: 'shop' }), boat('ice-man', -4.7, -82, N, 'fold', { voice: 'porter' }),
    boat('buys-fish', -5.1, -90.2, E, 'haggles', { role: 'customer', voice: 'bun' }), boat('net-mender', -1.3, -101, E, 'fold', { voice: 'tiles' }), boat('eats', -16.6, -98.2, W, 'cup', { voice: 'skewer' }), one('buys', -33.4, -76, S, 'haggles', { role: 'customer', voice: 'bun' }),
    one('chooses', -28.4, -73.2, S, 'haggles', { role: 'customer', voice: 'granny' }), one('landing', -29.4, -87.4, N, 'haggles', { role: 'customer', voice: 'porter' }), bench('waits', 0, .2, 'old', { voice: 'tiles' }), bench('smokes', 1, -.2, 'cup', { voice: 'porter' }),
    sells('sells-1', 0, 'over', 'granny'), sells('sells-2', 1, 'calls', 'shop'), sells('sells-3', 2, 'over', 'skewer'), sells('sells-4', 3, 'old', 'tiles'), sells('sells-5', 5, 'over', 'porter'), sells('sells-6', 6, 'calls', 'bun'), sells('sells-7', 10, 'over', 'skewer'), sells('sells-8', 9, 'over', 'granny'), sells('sells-9', 8, 'fold', 'shop'), sells('sells-10', 11, 'old', 'tiles'), sells('sells-11', 7, 'over', 'bun'), sells('sells-12', 12, 'over', 'porter'), sells('sells-13', 4, 'over', 'skewer'),
    buys('buys-1', 0, 'haggles', 'bun'), buys('buys-3', 2, 'cup', 'porter'), buys('buys-4', 5, 'haggles', 'granny'), buys('buys-5', 10, 'cup', 'shop'), buys('buys-6', 9, 'haggles', 'tiles'), buys('buys-7', 1, 'hip', 'bun', { child: true }),
    one('fishes', -10.75, -86.6, E, 'hip', { at: at(-10.75, -86.6, 67.4), voice: 'tiles' }), one('shouts', -15.4, -83.75, S, 'calls', { at: at(-15.4, -83.75, 67.4), voice: 'granny' }), one('answers', -8.6, -95.45, S, 'flings', { at: at(-8.6, -95.45, 67.4), voice: 'shop' }),
    one('steps-1', -21.6, -85.75, S, 'hip', { child: true, voice: 'bun' }), one('steps-2', -11.4, -106, S, 'fold', { child: true, voice: 'bun' }),
    one('talks-1', -24.4, -75.4, E, 'talk', { voice: 'shop' }), one('talks-2', -23, -75.4, W, 'talk', { voice: 'granny' }), one('looks', -17.6, -106.2, S, 'hip', { voice: 'bun' }),
  ],
  rounds: [
    { id: 'carries-fish', along: [at(-24, -87.1), at(-21, -87.6), at(-20, -91), at(-20, -103), at(-19.7, -106.7), at(-15.6, -106.8)], pace: .95, carries: 'bag', stops: [{ at: 0, secs: 6 }, { at: 5, secs: 6, does: 'hip', facing: 0 }] },
    { id: 'strolls', along: [at(-36.4, -76.9), at(-27, -76.4), at(-18, -78.4), at(-10.4, -78.4)], pace: .8, stops: [{ at: 0, secs: 5 }, { at: 3, secs: 8, does: 'phone' }] },
  ],
};

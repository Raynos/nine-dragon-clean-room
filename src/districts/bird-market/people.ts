// Who is in the bird market: old men who walk their birds along the rail, those whose birds sing at the bars and the judges before them, sellers of seed, cages and tea. The most important first;
// an id never changes once it is out (src/zone/people.ts). South of z 236 nobody stands: there the lime twig men are at work.
import type { Vec } from '../../core/hook';
import type { People, Stands } from '../../zone/people';
import { BENCHES, LEDGE, over, rim, Y } from './where';

const at = (x: number, z: number, y = Y): Vec => ({ x, y: y + .03, z }), S = 0, N = 180, E = 90, W = -90, RAD = Math.PI / 180;
const one = (id: string, x: number, z: number, turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => ({ id, at: at(x, z), facing: turn * RAD, does, role: 'watcher', ...more });
const rail = (id: string, z: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => one(id, rim(z) + .75, z, W, does, more);
const bench = (id: string, k: number, along: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => { const [x, z, turn] = BENCHES[k]!, t = turn * RAD; return one(id, x + Math.cos(t) * along, z - Math.sin(t) * along, turn, does, { role: 'sitter', seat: .46, ...more }); };
const up = (id: string, off: number, z: number, turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => one(id, over(z) + off, z, turn, does, { at: at(over(z) + off, z, LEDGE.y), ...more });
export const people: People = {
  stands: [
    // of the contracts
    one('sells-seed', 200.9, 198, W, 'calls', { role: 'vendor', voice: 'shop', name: 'Seed Lau' }), one('champion', 195.1, 209.8, E, 'behind', { voice: 'tiles', name: 'Uncle Bo' }), rail('cage-1', 196.6, 'cage', { voice: 'tiles' }), rail('cage-2', 214, 'cage', { voice: 'granny' }), rail('cage-3', 226, 'cage', { voice: 'porter' }), one('mends-cages', 201.2, 206.4, W, 'fold', { voice: 'skewer', name: 'Cage maker Yiu' }),
    // at the bars: two judges behind their table, those whose birds they are, and who listens
    one('judge-1', 194.9, 219.6, N, 'hears', { voice: 'granny' }), one('judge-2', 195.7, 219.6, N, 'points', { voice: 'shop' }), one('owner-1', 195.2, 213.8, W, 'fold', { voice: 'porter' }), one('owner-2', 197.4, 211, W, 'hip', { voice: 'tiles' }), one('owner-3', 192.9, 215.4, E, 'chats', { voice: 'bun' }), one('listens-1', 192.8, 209, E, 'hears', { voice: 'skewer' }), one('listens-2', 197.5, 215.2, W, 'points', { voice: 'bun' }), one('child-1', 192.9, 212.8, E, 'points', { child: true }), one('child-2', 193, 211.6, E, 'laughs', { child: true }),
    // the stalls, from the north, and who buys
    one('stall-1', 197.95, 193, W, 'sell', { role: 'vendor', voice: 'granny' }), one('stall-2', 198.05, 196.6, W, 'calls', { role: 'vendor', voice: 'porter' }), one('stall-3', 198.15, 200.2, W, 'sell', { role: 'vendor', voice: 'bun' }), one('buys-1', 195.7, 193.3, E, 'haggles', { role: 'customer' }), one('buys-2', 195.8, 196.2, E, 'over', { role: 'customer' }), one('buys-3', 195.9, 200.5, E, 'bag', { role: 'customer' }),
    // over the gorge
    bench('bench-1', 0, .3, 'old', { voice: 'tiles' }), bench('bench-2', 1, -.3, 'cup', { voice: 'granny' }), bench('bench-3', 3, 0, 'phone', { voice: 'bun' }), rail('rail-1', 205, 'rail'), rail('rail-2', 230.4, 'behind', { voice: 'shop' }), bench('tea-1', 5, .25, 'cup', { voice: 'porter' }), one('tea-2', 200, 202.2, N, 'tells', { voice: 'tiles' }),
    // on the ledge
    up('ledge-1', .85, 214.6, W, 'rail', { voice: 'granny' }), up('ledge-2', .8, 199, W, 'cage', { voice: 'porter' }), up('ledge-3', 1.6, 206, S, 'phone', { voice: 'bun' }),
  ],
  rounds: [
    { id: 'walks-his-bird', along: [at(191.9, 191.6), at(191.8, 203.4), at(191.9, 218), at(193, 230)], pace: .75, carries: 'cage', stops: [{ at: 0, secs: 7 }, { at: 3, secs: 9 }] },
    { id: 'seed', along: [at(199.6, 191.4), at(199.4, 198), at(200.2, 212.6), at(200.8, 230)], pace: 1, carries: 'sack', stops: [{ at: 0, secs: 8 }, { at: 3, secs: 6 }] },
    { id: 'pole', along: [at(193.4, 185), at(194, 191), at(193.8, 203), at(192, 208.6), at(192, 217), at(193.6, 224), at(194, 232)], pace: 1.05, carries: 'pole', stops: [{ at: 0, secs: 5 }, { at: 6, secs: 8 }] },
  ],
  crowd: { most: 14, phone: 5, places: [
    { does: 'walks', along: [at(193.6, 190.6), at(193.9, 204)], many: 5 }, { does: 'walks', along: [at(194.6, 222.6), at(194.6, 234)], many: 3 }, { does: 'walks', along: [at(200.3, 204.6), at(200.8, 224.6)], many: 3 }, { does: 'stands', along: [at(197.6, 208.4), at(197.7, 216.2)], facing: W * RAD, many: 3 },
  ] },
};

// Who is in the kite makers' street: they split cane, paste paper, sell what has dried, and fly it at the cliff's corner. The most important first; an id never changes once it is out
// (src/zone/people.ts). In the yard's north, from z -207 on, nobody stands: there the string men are.
import type { Vec } from '../../core/hook';
import type { People, Stands } from '../../zone/people';
import { BENCHES, LINES, Y, rim } from './plan';

const at = (x: number, z: number): Vec => ({ x, y: Y + .03, z }), S = 0, N = 180, E = 90, W = -90, PI = Math.PI;
const one = (id: string, x: number, z: number, turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => ({ id, at: at(x, z), facing: turn * PI / 180, does, role: 'watcher', ...more });
const bench = (id: string, k: number, along: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => { const [x, z, turn] = BENCHES[k]!, t = turn * PI / 180; return one(id, x + Math.cos(t) * along, z - Math.sin(t) * along, turn, does, { role: 'sitter', seat: .46, ...more }); };
export const people: People = {
  stands: [
    // the makers at their benches: one of the four knows whose knot it is
    one('maker-1', 179.4, -198.5, E, 'fold', { voice: 'granny', name: 'Old Fan' }), one('maker-2', 182.5, -198.7, W, 'over', { voice: 'tiles' }), one('maker-3', 179.9, -204.5, E, 'fold', { voice: 'shop' }), one('maker-4', 183.3, -210, W, 'over', { voice: 'bun' }),
    // the flying ground: one who flies against anybody, and those who have come to see it
    one('rival', LINES.other[0], LINES.other[1], LINES.facing, 'kite', { voice: 'porter', name: 'Ah Kit' }), one('flies', 192.6, -239.7, N, 'kite', { voice: 'skewer' }), one('judge', 184, -230.8, W, 'up', { voice: 'tiles' }), one('cheers', 185.4, -239.5, W, 'point', { voice: 'bun' }),
    bench('sees-1', 4, -.3, 'up', { voice: 'granny', hours: [9, 24] }), bench('sees-2', 4, .35, 'eat', { voice: 'skewer', hours: [10, 24] }), bench('sees-3', 5, 0, 'cup', { voice: 'porter' }),
    // the street
    one('sells', 175.1 - 2.6, -181.4, W, 'sell', { role: 'vendor', voice: 'shop' }), one('buys', 171.3, -181.2, E, 'haggles', { role: 'customer', voice: 'bun', hours: [8, 22] }), bench('rests', 1, 0, 'cup', { voice: 'porter' }), one('looks', rim(-191) + .75, -191, W, 'rail', { voice: 'tiles' }), one('phones', rim(-216) + 1.2, -216, W, 'phone', { voice: 'shop' }),
    // the yard
    one('eats', 195.9, -196, E, 'bowl', { voice: 'tiles' }), bench('yard-old', 2, 0, 'old', { voice: 'granny', hours: [6, 23] }), one('washes', 194.8, -189.4, W, 'wash', { voice: 'bun', hours: [6, 19] }), one('dries', 191.2, -199.7, W, 'fold', { voice: 'skewer' }),
  ],
  rounds: [
    { id: 'paper', along: [at(179.8, -196), at(188, -196.2), at(191, -197), at(191.4, -200.2), at(191.5, -203.6)], pace: 1, carries: 'bag', stops: [{ at: 0, secs: 6 }, { at: 4, secs: 8, does: 'hip' }] },
    { id: 'lip', along: [at(170.6, -180), at(170.8, -194), at(171.4, -203), at(172.8, -211), at(176.4, -221)], pace: .95, stops: [{ at: 0, secs: 5 }, { at: 4, secs: 9, does: 'up', facing: -PI * .75 }] },
    { id: 'cane', along: [at(178.6, -224), at(184, -228.6), at(194, -231.6), at(200.6, -232)], pace: 1.05, carries: 'pole', voice: 'porter', stops: [{ at: 0, secs: 7 }, { at: 3, secs: 8 }] },
  ],
};

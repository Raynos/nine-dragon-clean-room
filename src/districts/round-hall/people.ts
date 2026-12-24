// Who is in the round hall: they queue at offices that sell no tickets any more, eat, mend and carry. The most important first; an id never changes once it is out (src/zone/people.ts). Nobody of the
// street stands between 38 and 75 degrees: there the seat sellers are.
import type { Vec } from '../../core/hook';
import type { People, Stands } from '../../zone/people';
import { BENCHES } from './plan';
import { RAD, at as on } from './where';

const at = (deg: number, r: number): Vec => on(deg, r, .03), IN = 180, OUT = 0;
const one = (id: string, deg: number, r: number, turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => ({ id, at: at(deg, r), facing: (deg + turn) * RAD, does, role: 'watcher', ...more });
const bench = (id: string, k: number, along: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => { const [x, z, turn] = BENCHES[k]!, t = turn * RAD; return { id, at: { ...at(0, 0), x: x + Math.cos(t) * along, z: z - Math.sin(t) * along }, facing: t, does, role: 'sitter', seat: .46, ...more }; };
export const people: People = {
  stands: [
    // before the ticket offices: they ask for trains
    one('clerk', 4, 4.9, IN, 'point', { voice: 'tiles', name: 'Old Ming' }), one('asks', -7, 5.4, IN, 'haggles', { role: 'customer', voice: 'bun' }), one('waits', 96, 5.2, IN, 'phone', { voice: 'shop' }),
    // the stalls: who sells stands behind them, who buys before them
    one('sells-1', 22.5, 15.7, OUT, 'sell', { role: 'vendor', voice: 'granny' }), one('buys-1', 24, 18.3, IN, 'haggles', { role: 'customer', voice: 'porter' }), one('sells-2', -22.5, 15.7, OUT, 'sell', { role: 'vendor', voice: 'shop' }), one('buys-2', -20.6, 18.4, IN, 'over', { role: 'customer', voice: 'granny' }),
    one('sells-3', 180, 15.7, OUT, 'sell', { role: 'vendor', voice: 'skewer' }), one('sells-4', -112.5, 15.7, OUT, 'sell', { role: 'vendor', voice: 'bun' }), one('buys-4', -110.4, 18.4, IN, 'haggles', { role: 'customer', voice: 'tiles' }),
    // on the benches
    bench('eats', 0, -.3, 'eat', { voice: 'skewer' }), bench('old', 1, .3, 'old', { voice: 'granny' }), bench('drinks', 2, .3, 'cup', { voice: 'porter' }), bench('rests', 6, 0, 'cup', { voice: 'tiles' }), bench('sees', 7, .3, 'up', { voice: 'bun' }),
    // along the houses
    one('mends', -24, 27.7, IN, 'fold', { voice: 'shop' }), one('washes', 170, 27.4, OUT, 'wash', { voice: 'bun' }), one('looks-up', -33.75, 12.6, IN, 'up', { voice: 'porter' }), one('bowl', -84, 18.8, IN, 'bowl', { voice: 'skewer' }),
  ],
  rounds: [
    { id: 'ring', along: [-118, -96, -74, -52, -30, -8, 14, 30].map((d) => at(d, 23.6)), pace: 1, carries: 'bag', stops: [{ at: 0, secs: 6 }, { at: 7, secs: 8, does: 'hip' }] },
    { id: 'pole', along: [84, 104, 124, 144, 164, 184, 204].map((d) => at(d, 25.4)), pace: 1.05, carries: 'pole', voice: 'porter', stops: [{ at: 0, secs: 7 }, { at: 6, secs: 6 }] },
    { id: 'across', along: [at(0, 22.6), at(0, 12), at(-24, 8), at(-90, 9.5), at(-101, 13)], pace: .95, stops: [{ at: 0, secs: 5 }, { at: 4, secs: 9, does: 'up' }] },
  ],
};

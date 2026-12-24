// Who lives by the Foundry: who washes, who cooks, who comes off the shift and who is on their way to it. The most important first; an id never changes once it is out (src/zone/people.ts).
import type { Vec } from '../../core/hook';
import type { People, Stands } from '../../zone/people';
import { BENCHES } from './plan';
import { CARDS, LONG, RANGE, TABLES, TUBS, Y } from './where';

const RAD = Math.PI / 180, N = 180, S = 0, E = 90, W = -90, at = (x: number, z: number): Vec => ({ x, y: Y + .03, z });
const one = (id: string, x: number, z: number, turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => ({ id, at: at(x, z), facing: turn * RAD, does, role: 'watcher', ...more });
const tub = (id: string, k: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => one(id, TUBS.x + TUBS.wide + .75, TUBS.at[k]!, W, does, more);
/** at a long table, on its north or its south bench, looking over it */ const table = (id: string, k: number, side: -1 | 1, along: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => one(id, TABLES[k]![0] + along * LONG, TABLES[k]![1] + side * .82, side > 0 ? N : S, does, { role: 'sitter', seat: .47, ...more });
const bench = (id: string, k: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => { const [x, z, turn] = BENCHES[k]!; return one(id, x, z, turn, does, { role: 'sitter', seat: .46, ...more }); };
/** round the card table, looking at its middle */ const cards = (id: string, a: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => one(id, CARDS.at[0] + Math.sin(a * RAD) * CARDS.sits, CARDS.at[1] + Math.cos(a * RAD) * CARDS.sits, a + 180, does, { role: 'sitter', seat: .42, ...more });
export const people: People = {
  work: true,
  stands: [
    one('cooks', RANGE.x1 + .55, 125.4, W, 'over', { voice: 'bun', name: 'Big Pan Yim' }), tub('washes', 1, 'fold', { voice: 'granny', name: 'Hot-Water Ngan' }), table('eats-1', 0, -1, -.5, 'cup', { voice: 'tiles' }), table('eats-2', 0, 1, .4, 'tells', { voice: 'porter' }), table('eats-3', 1, -1, .5, 'cup', { voice: 'shop' }), table('eats-4', 1, 1, -.4, 'old', { voice: 'granny' }), cards('cards-1', 0, 'tells', { voice: 'tiles' }), cards('cards-2', 120, 'cup', { voice: 'granny' }), cards('cards-3', 240, 'old', { voice: 'porter' }),
    table('eats-5', 3, 1, .3, 'phone', { voice: 'skewer' }), table('eats-6', 4, -1, -.3, 'cup', { voice: 'bun' }), table('eats-7', 5, 1, .5, 'tells', { voice: 'shop' }), one('fires', -175, 110.8, E, 'hip', { voice: 'porter', name: 'Potman Sze' }), one('guards', -127.8, 163.4, W, 'behind', { voice: 'porter', name: 'Gateman Pok' }), one('child-1', -137.4, 168.4, 90, 'points', { child: true }), one('child-2', -136.2, 168.6, -90, 'laughs', { child: true }),
    tub('washes-3', 2, 'fold', { voice: 'shop' }), one('warms-1', -164.5, 157.6, W, 'tells', { voice: 'tiles' }), one('warms-2', -166.7, 158.2, E, 'laughs', { voice: 'skewer' }), bench('sits-1', 0, 'phone', { voice: 'shop' }), bench('sits-2', 2, 'old', { voice: 'granny' }),
    // (the row at the kitchen, black from the shift before)
    ...[-173.7, -173, -172.2, -171.5, -170.7].map((x, i) => one(`row-${i + 1}`, x, 124.55 + (i % 2) * .16, W, (['behind', 'phone', 'hip', 'tells', 'old'] as const)[i]!, { voice: (['tiles', 'porter', 'skewer', 'shop', 'granny'] as const)[i]!, crowd: true })),
  ],
  rounds: [
    { id: 'shift', along: [at(-129.6, 165), at(-130.8, 161), at(-138, 158.4), at(-143, 156.9), at(-156, 157.2), at(-169.6, 156.8), at(-170, 147.6), at(-165, 142), at(-165.2, 136)], pace: 1, carries: 'sack', stops: [{ at: 0, secs: 6 }, { at: 8, secs: 9, does: 'hip' }] },
    { id: 'slag', along: [at(-129.4, 166.4), at(-130.4, 161.4), at(-138, 157.8), at(-150, 156.8), at(-163, 157), at(-169.8, 156.2), at(-170.4, 147.4), at(-164.2, 141), at(-164, 118), at(-167.6, 112.6)], pace: 1, carries: 'pole', stops: [{ at: 0, secs: 8 }, { at: 9, secs: 9 }] },
  ],
  crowd: { most: 12, phone: 5, places: [{ does: 'walks', along: [at(-164, 106), at(-164.2, 144)], many: 5 }, { does: 'walks', along: [at(-162, 157.2), at(-141.6, 156.9)], many: 4 }, { does: 'walks', along: [at(-163, 170), at(-143, 170.3)], many: 3 }] },
};

// Who is on the low bridge and round the ring: who sells the wind wheels, who carries over the bridge, who only stands in the draught. The most important first; an id never changes once it is out
// (src/zone/people.ts). Between -176 and -212 degrees nobody stands: there the wheel breakers are.
import type { Vec } from '../../core/hook';
import type { People, Stands } from '../../zone/people';
import { ARCADE, BENCHES, BRIDGE, by, DECK, inn, LANE, ring, STALLS, Y, type XZ } from './where';

const RAD = Math.PI / 180, at = ([x, z]: XZ): Vec => ({ x, y: Y + .03, z });
const one = (id: string, where: XZ, turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => ({ id, at: at(where), facing: turn * RAD, does, role: 'watcher', ...more });
const rail = (id: string, x: number, south: boolean, does: Stands['does'], more: Partial<Stands> = {}): Stands => one(id, [x, BRIDGE.z + (south ? 1 : -1) * (BRIDGE.half - .75)], south ? 0 : 180, does, more);
const bench = (id: string, k: number, along: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => { const [x, z, turn] = BENCHES[k]!, t = turn * RAD; return one(id, [x + Math.cos(t) * along, z - Math.sin(t) * along], turn, does, { role: 'sitter', seat: .46, ...more }); };
export const people: People = {
  stands: [
    one('folds', by(ARCADE, -3.1, 11.6), ARCADE.turn + 90, 'fold', { voice: 'granny', name: 'Paper Yuen' }), rail('waits-wheels', -57.4, false, 'behind', { voice: 'porter', name: 'Lucky Pang' }), one('wind-1', by(ARCADE, 1.5, 4.8), ARCADE.turn + 90, 'rail', { voice: 'tiles' }), rail('wind-2', -77.6, true, 'rail', { voice: 'bun' }), one('wind-3', ring(-110.6, 42.6), inn(-110.6), 'tells', { voice: 'shop' }), one('wind-4', ring(-151.6, 34.2), inn(-151.6), 'rail', { voice: 'skewer' }),
    ...STALLS.map(([d, r], i) => one(`stall-${i + 1}`, ring(d, r + .5), inn(d), (['sell', 'calls', 'sell'] as const)[i]!, { role: 'vendor', voice: (['bun', 'porter', 'granny'] as const)[i]! })), ...STALLS.map(([d, r], i) => one(`buys-${i + 1}`, ring(d + (i - 1) * .8, r - 1.75), d, (['haggles', 'over', 'bag'] as const)[i]!, { role: 'customer' })),
    bench('bench-1', 0, .3, 'cup', { voice: 'tiles' }), bench('bench-2', 1, -.3, 'phone', { voice: 'shop' }), bench('bench-3', 2, .3, 'old', { voice: 'granny' }), bench('bench-4', 3, 0, 'tells', { voice: 'porter' }), rail('rail-1', -62.4, true, 'rail', { voice: 'skewer' }), one('child-1', [-85.6, 1], 200, 'points', { child: true }), one('child-2', [-84.6, .3], 260, 'laughs', { child: true }),
  ],
  rounds: [
    { id: 'baskets', along: [at(by(ARCADE, -.6, 5.6)), at(by(ARCADE, -.6, 15.6)), at(by(DECK, 6.4, -.8)), at([-95, -1.2]), at([-72, -1.6]), at([-52, -1.6])], pace: .95, carries: 'sack', stops: [{ at: 0, secs: 7 }, { at: 5, secs: 8, does: 'hip' }] },
    { id: 'pole', along: LANE.slice(0, 13).map(at), pace: 1, carries: 'pole', stops: [{ at: 0, secs: 6 }, { at: 12, secs: 7 }] },
  ],
  crowd: { most: 12, phone: 5, places: [{ does: 'walks', along: [at([-93, .2]), at([-53, .2])], many: 6 }, { does: 'walks', along: LANE.slice(0, 6).map(at), many: 4 }, { does: 'walks', along: LANE.slice(6, 13).map(at), many: 3 }] },
};

// Who is on the boat builders' bank: those who build round the hull, who wait by the river, and who sell fish under the dam. The most important first; an id never changes once it is out
// (src/zone/people.ts). Between z -171 and -153 nobody stands west of x -66: there the timber men are at work.
import type { Vec } from '../../core/hook';
import type { People, Stands } from '../../zone/people';
import { BENCHES, NORTH, bank } from './plan';
import { BRIDGE, CRANE, DECK, GRINDS, TOP, Y } from './where';

const at = (x: number, z: number, y = Y): Vec => ({ x, y, z }), S = 0, N = 180, E = 90, W = -90;
const one = (id: string, x: number, z: number, turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => ({ id, at: at(x, z), facing: turn * Math.PI / 180, does, role: 'watcher', ...more });
const rail = (id: string, z: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => one(id, bank(z) - .8, z, E, does, more);
const bench = (id: string, k: number, along: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => { const [x, z, turn] = BENCHES[k]!, t = turn * Math.PI / 180; return one(id, x + Math.cos(t) * along, z - Math.sin(t) * along, turn, does, { role: 'sitter', seat: .46, ...more }); };
export const people: People = {
  stands: [
    // of the contracts: she builds, he keeps the tar warm, he waits for his supper on the crane's foot
    one('builder', -57.8, -154.3, S, 'over', { voice: 'granny', name: 'Shipwright Ho' }), one('tar', -67.6, -153.6, E, 'over', { voice: 'porter', name: 'Tar boy' }), one('crane-hand', -64.6, -198.4, W, 'cup', { voice: 'tiles', name: 'Crane hand' }),
    one('fish-1', -78.4, NORTH + .3, S, 'calls', { role: 'vendor', voice: 'granny', name: 'Fishwife' }), one('fish-2', -74.6, NORTH + .3, S, 'over', { role: 'vendor', voice: 'skewer' }), one('buys', -78, -204.4, N, 'haggles', { role: 'customer', voice: 'bun', hours: [5, 21] }), one('cooks', -70.8, NORTH + .3, S, 'over', { role: 'vendor', voice: 'shop' }), one('eats', -70.4, -204.4, N, 'eat', { role: 'customer', voice: 'porter', hours: [10, 24] }),
    one('caulks', -62.6, -154.3, S, 'over', { voice: 'porter' }), one('grinds', GRINDS[0], GRINDS[2] - .62, S, 'over', { at: at(GRINDS[0], GRINDS[2] - .62, Y + DECK.up), voice: 'tiles', hours: [6, 24] }), bench('waits', 0, .2, 'old', { voice: 'tiles' }), bench('mends', 2, 0, 'fold', { voice: 'granny' }), bench('smokes', 1, -.2, 'cup', { voice: 'shop', hours: [12, 24] }), rail('looks', -183.4, 'rail', { voice: 'bun' }), rail('talks', -135.8, 'talk', { voice: 'porter', hours: [8, 23] }),
    one('on-the-bridge', -49.4, BRIDGE.z + 1.3, S, 'rail', { at: at(-49.4, BRIDGE.z + 1.3, BRIDGE.deck + .03), voice: 'bun', hours: [15, 24] }), one('up-there', CRANE.x + .5, CRANE.z + .75, S, 'rail', { at: at(CRANE.x + .5, CRANE.z + .75, TOP), voice: 'tiles', hours: [6, 19] }),
  ],
  rounds: [
    { id: 'carries', along: [at(-58, -131), at(-57.6, -141), at(-60.6, -146.2)], pace: 1, carries: 'bag', stops: [{ at: 0, secs: 6 }, { at: 2, secs: 9, does: 'hip', facing: Math.PI } ] },
    { id: 'fish-walk', along: [at(-70.6, -181), at(-70.6, -193), at(-74.4, -204.3)], pace: .95, carries: 'bag', stops: [{ at: 0, secs: 5 }, { at: 2, secs: 8, does: 'haggles', facing: Math.PI }] },
    { id: 'river-walk', along: [at(-56.3, -169), at(-56.3, -178), at(-56.2, -190)], pace: .85, stops: [{ at: 0, secs: 8 }, { at: 2, secs: 7, does: 'phone' }] },
  ],
};

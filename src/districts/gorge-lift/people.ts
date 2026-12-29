// Who is on the dyers' quay: who weighs the bales, who sells to those who wait, who carries. The most important first; an id never changes once it is out (src/zone/people.ts). South of z 116 nobody
// stands: there the bale thieves wait.
import { BOATMAN } from '../../zone/neighbourhood/night-market/workers';
import type { Vec } from '../../core/hook';
import type { People, Stands } from '../../zone/people';
import { BENCHES } from './plan';
import { Y } from './where';

const at = (x: number, z: number): Vec => ({ x, y: Y + .03, z }), S = 0, N = 180, E = 90, W = -90, RAD = Math.PI / 180;
const one = (id: string, x: number, z: number, turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => ({ id, at: at(x, z), facing: turn * RAD, does, role: 'watcher', ...more });
export const people: People = {
  stands: [
    // The boat takes freight through the night, even while Kin-on is up at market.
    one('boat-relief', -38.6, 93.6, S, 'point', { voice: 'porter', name: 'Relief boatman', hours: [17, 11] }),
    one('weighs', -37.4, 111.7, S, 'over', { voice: 'porter', name: 'Bale weigher' }), one('boatman', -38.6, 93.6, S, 'sell', { ...BOATMAN, hours: [11, 17] }), one('lift-man', -36.12, 105.28, -54, 'point', { voice: 'tiles', name: 'Lift keeper' }),
    one('sells-1', -40.4, 97.9, E, 'calls', { role: 'vendor', voice: 'bun' }), one('sells-2', -39.3, 111, E, 'fold', { role: 'vendor', voice: 'tiles' }), one('sells-3', -33, 97.5, W, 'haggles', { role: 'vendor', voice: 'granny' }),
    one('buys-1', -39.2, 95.5, W, 'hip', { role: 'customer', voice: 'shop', hours: [7, 1] }), one('buys-3', -34, 95.2, E, 'fold', { role: 'customer', voice: 'porter', hours: [8, 23] }), one('eats-1', -35.1, 103.4, E, 'bowl', { role: 'customer', voice: 'skewer', hours: [6, 24] }),
    { ...one('waits', BENCHES[0]![0], BENCHES[0]![1], E, 'cup', { voice: 'granny' }), role: 'sitter', seat: .46 }, { ...one('rests', BENCHES[1]![0], BENCHES[1]![1], N, 'chats', { voice: 'porter', hours: [9, 2] }), role: 'sitter', seat: .46 },
  ],
  rounds: [{ ...BOATMAN, hours: [5, 11], id: 'bales', along: [at(-37, 110), at(-38.2, 107.6), at(-38.3, 102), at(-37.2, 97.6), at(-37, 93.8)], pace: .9, carries: 'sack', stops: [{ at: 0, secs: 8 }, { at: 4, secs: 7, does: 'hip', facing: N * RAD }] }],
};

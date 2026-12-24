// Who is in the yard where the cut kites come down: two who mend, one who sells them once more, those who look up, and one who lets them go again from the bridge's end. The most important first; an id
// never changes once it is out (src/zone/people.ts). South of z 24 nobody stands: there the toll takers are.
import type { Vec } from '../../core/hook';
import type { People, Stands } from '../../zone/people';
import { BENCHES } from './plan';
import { BRIDGE, PLATFORM, Y } from './where';

const at = (x: number, z: number): Vec => ({ x, y: Y + .03, z }), S = 0, E = 90, W = -90, RAD = Math.PI / 180;
const one = (id: string, x: number, z: number, turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => ({ id, at: at(x, z), facing: turn * RAD, does, role: 'watcher', ...more });
const bench = (id: string, k: number, along: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => { const [x, z, turn] = BENCHES[k]!, t = turn * RAD; return one(id, x + Math.cos(t) * along, z - Math.sin(t) * along, turn, does, { role: 'sitter', seat: .46, ...more }); };
export const people: People = {
  stands: [
    one('mends', 199.5, -39.6, W, 'fold', { voice: 'granny', name: 'Kite mender' }), one('pastes', 199.7, -34.8, W, 'over', { voice: 'tiles' }), { ...one('lets-go', 170.4, 69.4, PLATFORM.turn, 'kite', { voice: 'porter', name: 'Mr Tso' }), at: { x: 170.4, y: BRIDGE + .03, z: 69.4 } },
    one('sells', 216.2, -29.2, W, 'sell', { role: 'vendor', voice: 'shop' }), one('buys', 214.8, -29.4, E, 'haggles', { role: 'customer', voice: 'bun', hours: [8, 23] }),
    one('counts', 201.9, -16.6, W, 'up', { voice: 'skewer' }), one('shouts', 207.8, -5.8, W, 'point', { voice: 'bun' }), one('leans', 193.9, -52.6, W, 'rail', { voice: 'tiles' }), one('phones', 187.4, -60, S, 'phone', { voice: 'shop' }),
    bench('waits', 0, 0, 'cup', { voice: 'porter' }), bench('looks', 1, -.35, 'up', { voice: 'granny', hours: [8, 24] }), bench('tells', 1, .4, 'tells', { voice: 'skewer', hours: [8, 24] }), bench('eats', 2, 0, 'eat', { voice: 'bun' }),
  ],
  rounds: [
    { id: 'child', along: [at(203.6, -30.6), at(202.8, -24.6), at(203, -19), at(204.6, -14), at(206.4, -11), at(209.2, -4)], pace: 1.3, child: true, stops: [{ at: 0, secs: 5 }, { at: 5, secs: 6 }] },
    { id: 'gathers', along: [at(212.4, 4.6), at(208.6, -3.4), at(204.6, -14.4), at(203, -19), at(202.4, -27), at(201, -38)], pace: 1, carries: 'bag', voice: 'porter', stops: [{ at: 0, secs: 7, does: 'up', facing: W * RAD }, { at: 5, secs: 8, does: 'hip', facing: W * RAD }] },
    { id: 'passes', along: [at(182, -68), at(184.4, -62), at(190, -55.6), at(196.6, -48.6), at(200.2, -44)], pace: .95, stops: [{ at: 0, secs: 4 }, { at: 4, secs: 9, does: 'up', facing: S * RAD }] },
  ],
};

// Who is at the ring road's end: porters who eat before they go down the stair, who sells, who waits at the rail. The most important first; an id never changes once it is out.
import type { Vec } from '../../core/hook';
import type { People, Stands } from '../../zone/people';
import { BENCHES, rim, Y } from './where';

const at = (x: number, z: number): Vec => ({ x, y: Y + .03, z }), E = 84, W = -96, RAD = Math.PI / 180;
const one = (id: string, x: number, z: number, turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => ({ id, at: at(x, z), facing: turn * RAD, does, role: 'watcher', ...more });
const rail = (id: string, z: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => one(id, rim(z) + .75, z, W, does, more);
const bench = (id: string, k: number, along: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => { const [x, z, turn] = BENCHES[k]!, t = turn * RAD; return one(id, x + Math.cos(t) * along, z - Math.sin(t) * along, turn, does, { role: 'sitter', seat: .46, ...more }); };
export const people: People = {
  stands: [
    one('makes-moons', 220.6, 161.6, W, 'fold', { voice: 'granny', name: 'Moon maker Ho' }), rail('waits-moon', 148.6, 'behind', { voice: 'porter', name: 'Porter Ming' }), rail('knows-1', 157.2, 'rail', { voice: 'tiles' }), one('knows-2', 218.6, 176.7, 0, 'hears', { voice: 'bun' }), one('knows-3', 219.4, 159.4, W, 'tells', { voice: 'shop' }),
    one('stall-1', 219.9, 143.4, W, 'calls', { role: 'vendor', voice: 'porter' }), one('buys-1', 217.6, 143.6, E, 'haggles', { role: 'customer' }), one('eats-1', 218, 154.7, E, 'cup', { voice: 'tiles' }), bench('bench-1', 0, .3, 'phone', { voice: 'bun' }), bench('bench-2', 1, -.3, 'cup', { voice: 'porter' }), bench('bench-3', 2, 0, 'old', { voice: 'granny' }), one('child-1', 216.9, 147.6, 180, 'points', { child: true }), one('child-2', 217.6, 146.2, 0, 'laughs', { child: true }),
  ],
  rounds: [{ id: 'sack', along: [at(218.4, 161.6), at(217.6, 155), at(216.9, 150), at(215.8, 141)], pace: 1, carries: 'sack', stops: [{ at: 0, secs: 8, does: 'hip' }, { at: 3, secs: 6 }] }, { id: 'pole', along: [at(217, 141.4), at(218, 150), at(219, 160.6)], pace: 1, carries: 'pole', stops: [{ at: 0, secs: 7 }, { at: 2, secs: 8 }] }],
  crowd: { most: 9, phone: 4, places: [{ does: 'walks', along: [at(217, 142), at(219.2, 161)], many: 7 }] },
};

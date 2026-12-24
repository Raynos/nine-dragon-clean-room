// Who is on the swallow walk: who folds the swallows, who sells and buys, who looks over the rail. The most important first; an id never changes once it is out (src/zone/people.ts).
// From z 92 to 78 nobody stands: there the lamp breakers are at work.
import type { Vec } from '../../core/hook';
import type { People, Stands } from '../../zone/people';
import { BENCHES, middle, OVER, rim, Y } from './where';

const at = (x: number, z: number, y: number = Y): Vec => ({ x, y: y + .03, z }), E = 90, W = -90, RAD = Math.PI / 180;
const one = (id: string, x: number, z: number, turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => ({ id, at: at(x, z), facing: turn * RAD, does, role: 'watcher', ...more });
const rail = (id: string, z: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => one(id, rim(z) + .8, z, W, does, more);
const bench = (id: string, k: number, along: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => { const [x, z, turn] = BENCHES[k]!, t = turn * RAD; return one(id, x + Math.cos(t) * along, z - Math.sin(t) * along, turn, does, { role: 'sitter', seat: .46, ...more }); };
export const people: People = {
  stands: [
    one('folds', 199.4, 162.8, W, 'fold', { voice: 'granny', name: 'Folder Mak' }), rail('waits-paper', 107.4, 'behind', { voice: 'porter', name: 'Threader Sun' }), one('counts-1', 197.4, 151, W, 'tells', { voice: 'tiles' }), rail('counts-2', 114, 'rail', { voice: 'bun' }), one('counts-3', 186.2, 102.4, -64, 'hears', { voice: 'shop' }), one('hangs-1', 190.4, 134.4, E, 'points', { at: at(190.4, 134.4, OVER.y), voice: 'skewer', name: 'Ladder Fong' }),
    one('stall-1', 199.9, 158.4, W, 'sell', { role: 'vendor', voice: 'bun' }), one('stall-2', 199.7, 154.6, W, 'calls', { role: 'vendor', voice: 'porter' }), one('stall-3', 193.7, 118.8, -83, 'sell', { role: 'vendor', voice: 'granny' }), one('buys-1', 197.6, 158.2, E, 'haggles', { role: 'customer' }), one('buys-2', 197.3, 154.8, E, 'over', { role: 'customer' }), one('buys-3', 191.4, 118.4, 97, 'bag', { role: 'customer' }),
    bench('bench-1', 0, .3, 'cup', { voice: 'tiles' }), bench('bench-2', 1, -.3, 'phone', { voice: 'shop' }), bench('bench-3', 2, .3, 'old', { voice: 'granny' }), bench('bench-4', 3, 0, 'tells', { voice: 'porter' }), rail('rail-1', 166.4, 'rail', { voice: 'skewer' }), one('child-1', 196, 148.8, 180, 'points', { child: true }), one('child-2', 195, 147.8, 0, 'laughs', { child: true }),
  ],
  rounds: [
    { id: 'threads', along: [at(197.4, 167.6), at(197.2, 158), at(195.8, 150), at(194, 146)], pace: .95, carries: 'sack', stops: [{ at: 0, secs: 7 }, { at: 3, secs: 8, does: 'hip' }] },
    { id: 'pole', along: [at(191.4, 121.6), at(190.4, 115), at(187.9, 108), at(184.6, 101.4), at(182.4, 98)], pace: 1, carries: 'pole', stops: [{ at: 0, secs: 6 }, { at: 4, secs: 7 }] },
  ],
  crowd: { most: 12, phone: 5, places: [{ does: 'walks', along: [at(middle(167), 167), at(middle(150) - .4, 150)], many: 5 }, { does: 'walks', along: [at(middle(121), 121), at(middle(110) - .5, 110)], many: 4 }, { does: 'walks', along: [at(middle(108) - .5, 108), at(middle(98.4), 98.4)], many: 3 }] },
};

// Who is on the low road's eastern half: four who sell what fell, those who look for what they lost, and those who only walk through. The most important first; an id never changes once it is out.
// Between x 47 and 65 nobody stands: there the net men take their toll.
import type { Vec } from '../../core/hook';
import type { People, Stands } from '../../zone/people';
import { Y } from './where';

const at = (x: number, z: number): Vec => ({ x, y: Y + .03, z }), RAD = Math.PI / 180, S = 0, N = 180;
const one = (id: string, x: number, z: number, turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => ({ id, at: at(x, z), facing: turn * RAD, does, role: 'watcher', ...more });
export const people: People = {
  stands: [
    one('shoes', -32.8, 80.9, S, 'sell', { voice: 'granny', name: 'Auntie Single' }), one('one-shoe', 83.2, 79.9, S, 'old', { role: 'sitter', seat: .46, voice: 'porter', name: 'Lucky Pang' }), one('umbrellas', -39.6, 79.35, S, 'calls', { role: 'vendor', voice: 'skewer', name: 'Umbrella Kwan' }), one('hats', 36, 79.35, S, 'sell', { role: 'vendor', voice: 'tiles' }), one('soup', 40.4, 79.35, S, 'sell', { role: 'vendor', voice: 'bun' }),
    one('buys-1', -39.2, 82.1, N, 'haggles', { role: 'customer' }), one('buys-2', -35, 82.1, N, 'over', { role: 'customer' }), one('buys-3', 40.8, 82.1, N, 'cup', { role: 'customer' }), one('lost', 36.3, 82.1, N, 'points', { role: 'customer', voice: 'shop' }), one('waits', -32.7, 86.2, S, 'phone', { role: 'sitter', seat: .46, voice: 'shop' }),
    one('tea', 89.8, 79.7, S, 'sell', { role: 'vendor', voice: 'granny' }), one('tells', 90.2, 81.7, N, 'tells', { voice: 'porter' }), one('fishwife', 93.95, 84.8, -48, 'calls', { role: 'vendor', voice: 'bun' }), one('buys-fish', 92.2, 86.4, 132, 'haggles', { role: 'customer' }), one('squid', 105.85, 95.5, -163, 'sell', { role: 'vendor', voice: 'skewer' }), one('looks-up', 44.6, 83.4, 60, 'points', { child: true }), one('looks-up-too', 45.4, 84, -120, 'laughs', { child: true }),
    // among what was found: who sorts it, and who looks for a hat, an umbrella, a case
    one('sorts', 6.2, 94.3, N, 'over', { role: 'vendor', voice: 'tiles' }), one('seeks-hat', -19, 90.3, S, 'points', { role: 'customer', voice: 'porter' }), one('seeks-case', -14.6, 92.6, S, 'hip', { role: 'customer', voice: 'shop' }), one('asks', 6.6, 92.4, S, 'haggles', { role: 'customer', voice: 'granny' }),
  ],
  rounds: [
    { id: 'gathers', along: [at(-38, 88.8), at(-26, 89.4), at(-12, 89.2), at(2, 89.4), at(11.6, 88.8)], pace: .95, carries: 'sack', stops: [{ at: 0, secs: 7 }, { at: 4, secs: 8, does: 'hip' }] },
    { id: 'pole', along: [at(113.4, 88.2), at(100, 90.2), at(91.4, 89), at(84.6, 83.4), at(80, 81.2), at(70, 81.4)], pace: 1, carries: 'pole', stops: [{ at: 0, secs: 6 }, { at: 5, secs: 7 }] },
  ],
  crowd: { most: 9, phone: 4, places: [{ does: 'walks', along: [at(-39, 88.4), at(10, 88.6)], many: 5 }, { does: 'walks', along: [at(68, 81.4), at(80.4, 81.2)], many: 2 }, { does: 'walks', along: [at(18, 80.9), at(31, 82.6), at(44, 82.8)], many: 2 }] },
};

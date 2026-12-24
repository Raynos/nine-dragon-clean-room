// Who is on the terrace over the gorge and in the tailors' lane: old men with their birds at the rail, tailors before their doors, sellers in the hall. The most important first; an id never
// changes once it is out (src/zone/people.ts). Between z 210 and 236 nobody stands in the lane: there the coat men are at work.
import type { Vec } from '../../core/hook';
import type { People, Stands } from '../../zone/people';
import { HALL } from './hall';
import { BENCHES, SEA, Y, rim } from './plan';

const at = (x: number, z: number): Vec => ({ x, y: Y + .03, z }), S = 0, N = 180, E = 90, W = -90;
const one = (id: string, x: number, z: number, turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => ({ id, at: at(x, z), facing: turn * Math.PI / 180, does, role: 'watcher', ...more });
const rail = (id: string, z: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => one(id, rim(z) + .8, z, W, does, more);
const bench = (id: string, k: number, along: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => { const [x, z, turn] = BENCHES[k]!, t = turn * Math.PI / 180; return one(id, x + Math.cos(t) * along, z - Math.sin(t) * along, turn, does, { role: 'sitter', seat: .46, ...more }); };
export const people: People = {
  stands: [
    // of the contracts: she has two cups to send, and he sits where he has sat for thirty years
    one('sends-tea', -30.4, 169.2, W, 'hip', { voice: 'bun', name: 'Tea girl' }), bench('old-friend', 1, 0, 'old', { voice: 'tiles', name: 'Uncle Fai' }),
    one('tailor', -23.6, 197.4, E, 'fold', { voice: 'shop', name: 'Tailor Kwan' }), rail('bird-1', 188.4, 'cage', { voice: 'tiles', hours: [5, 20] }), rail('bird-2', 190.2, 'chats', { voice: 'porter', hours: [5, 20] }),
    one('fruit', HALL.x - 1.6, 159.4, S, 'calls', { role: 'vendor', voice: 'granny' }), one('buys', HALL.x - 1.4, 161.6, N, 'haggles', { role: 'customer', voice: 'bun', hours: [8, 22] }), one('fish', HALL.x + 1.6, 159.4, S, 'over', { role: 'vendor', voice: 'skewer' }),
    rail('looks-down', 206.2, 'rail', { voice: 'bun' }), bench('eats', 2, .3, 'eat', { voice: 'porter', hours: [10, 23] }), bench('reads', 0, 0, 'cup', { voice: 'shop' }), one('sea-couple-1', -27.2, SEA - .85, S, 'rail', { voice: 'bun', hours: [15, 24] }), one('sea-couple-2', -26.4, SEA - .85, S - 25, 'talk', { voice: 'tiles', hours: [15, 24] }),
    one('irons', -23.6, 179.9, E, 'over', { voice: 'granny' }), one('waits-coat', -17.2, 196.6, W, 'fold', { voice: 'porter' }), bench('sea-old', 5, 0, 'old', { voice: 'granny', hours: [6, 21] }),
  ],
  rounds: [
    { id: 'porter', along: [at(-32, 155), at(-34.6, 159.6), at(-36.8, 172.4), at(-37.4, 184.6), at(-37.4, 205)], pace: 1.05, carries: 'bag', stops: [{ at: 0, secs: 5 }, { at: 4, secs: 9, does: 'rail', facing: W * Math.PI / 180 }] },
    { id: 'lane', along: [at(-19.8, 172), at(-19.4, 184), at(-20.2, 196), at(-19.6, 203)], pace: .95, stops: [{ at: 0, secs: 6 }, { at: 3, secs: 7, does: 'phone' }] },
    { id: 'sea-walk', along: [at(-11, 248), at(-24, 247), at(-37.4, 246.6), at(-38.6, 236)], pace: .85, stops: [{ at: 0, secs: 8 }, { at: 3, secs: 10, does: 'rail', facing: W * Math.PI / 180 }] },
  ],
};

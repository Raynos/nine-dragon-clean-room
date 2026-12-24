// Who is in the lane of the radio repairers, in its yard and on the terrace. The most important first; an id never changes once it is out (src/zone/people.ts). Between z 207 and 227 nobody
// stands on the terrace: there the wire men are at work.
import type { Vec } from '../../core/hook';
import type { People, Stands } from '../../zone/people';
import { BENCHES, SEA, Y, rim } from './plan';

const at = (x: number, z: number): Vec => ({ x, y: Y + .03, z }), S = 0, N = 180, E = 90, W = -90, PI = Math.PI;
const one = (id: string, x: number, z: number, turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => ({ id, at: at(x, z), facing: turn * PI / 180, does, role: 'watcher', ...more });
const bench = (id: string, k: number, along: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => { const [x, z, turn] = BENCHES[k]!, t = turn * PI / 180; return one(id, x + Math.cos(t) * along, z - Math.sin(t) * along, turn, does, { role: 'sitter', seat: .46, ...more }); };
export const people: People = {
  stands: [
    // of the contract: each has a set in his hands, and one of the four has the station she is looking for
    one('asks', 24.9, 178.6, W, 'hip', { voice: 'bun', name: 'Sister Yuk' }), one('set-1', 18.6, 183.2, E, 'over', { voice: 'shop' }), one('set-2', 25.4, 191.2, W, 'fold', { voice: 'porter' }), one('set-3', 29.2, 201.6, S, 'listen', { voice: 'tiles' }), one('set-4', 18.7, 219.4, E, 'over', { voice: 'granny' }),
    one('buys', 12.6, 163.2, N, 'haggles', { role: 'customer', voice: 'bun', hours: [8, 22] }), one('looks-tower', rim(181) - .85, 180.6, E, 'rail', { voice: 'tiles' }), bench('rests', 1, 0, 'cup', { voice: 'porter' }),
    bench('yard-old', 3, -.3, 'old', { voice: 'tiles', hours: [6, 23] }), bench('yard-friend', 3, .35, 'talk', { voice: 'granny', hours: [6, 23] }), one('washes', 33.2, 200.2, S, 'wash', { voice: 'bun', hours: [6, 19] }),
    one('sea-1', 24, SEA - .5, S, 'rail', { voice: 'shop', hours: [15, 24] }), bench('sea-2', 5, 0, 'eat', { voice: 'skewer', hours: [10, 23] }), one('phones', 23.4, 230.6, W, 'phone', { voice: 'porter' }),
  ],
  rounds: [
    { id: 'parts', along: [at(21.6, 168), at(21.2, 182), at(22.4, 196), at(24.6, 203.8), at(30.4, 204)], pace: 1, carries: 'bag', stops: [{ at: 0, secs: 6 }, { at: 4, secs: 9, does: 'listen', facing: S }] },
    { id: 'terrace', along: [at(36.6, 163), at(38.6, 172), at(39.2, 190), at(39.2, 203)], pace: .9, stops: [{ at: 0, secs: 5 }, { at: 3, secs: 8, does: 'watch', facing: E * PI / 180 }] },
    { id: 'sea-walk', along: [at(12, 248), at(26, 248), at(39, 247.6), at(40.6, 236)], pace: .85, stops: [{ at: 0, secs: 8 }, { at: 3, secs: 10, does: 'pockets', facing: E * PI / 180 }] },
  ],
};

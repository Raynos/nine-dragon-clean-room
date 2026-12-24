// Who lives and works on the towers' roofs: water carriers with their poles, sellers, those who mend the mills, pigeon keepers, and a full house before the screen. The most important first; an id
// never changes once it is out (src/zone/people.ts). At the lofts, 6 m round the middle, nobody stands: there the rope men are at work.
import type { Vec } from '../../core/hook';
import type { People, Stands } from '../../zone/people';
import { BENCHES, FILM, HANGS, HUTS, LOFTS, MARKET, PLANKS, SEATS, benchAt, on, type Deck } from './plan';

const at = (d: Deck, x: number, z: number): Vec => { const [X, Y, Z] = on(d, x, z, .03); return { x: X, y: Y, z: Z }; }, there = ([x, y, z]: readonly [number, number, number]): Vec => ({ x, y: y + .03, z }), S = 0, N = 180, E = 90, W = -90;
const one = (id: string, d: Deck, x: number, z: number, turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => ({ id, at: at(d, x, z), facing: (turn + d.turn) * Math.PI / 180, does, role: 'watcher', ...more });
const seat = (id: string, k: number, side: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => { const [x, z] = BENCHES[k]!, [X, Y, Z] = benchAt([x + side * .36, z], .03); return { ...one(id, SEATS, x, z, N, does, { role: 'sitter', seat: .46, ...more }), at: { x: X, y: Y, z: Z } }; };
export const people: People = {
  stands: [
    one('reel', MARKET, 1.2, 7.1, N, 'crate', { voice: 'porter', name: 'Water carrier' }), one('shows', FILM, 3.4, 7, S, 'hip', { voice: 'shop', name: 'Projectionist' }),
    one('corn', MARKET, -8, -3, E, 'sack', { voice: 'granny', name: 'Mrs Pang' }), one('birds', LOFTS, -1.2, 10.2, N, 'cage', { voice: 'tiles', name: 'Pigeon keeper' }),
    one('fruit', MARKET, -9.4, -4.6, E, 'calls', { role: 'vendor', voice: 'bun' }), one('greens', MARKET, -9.4, 2.2, E, 'over', { role: 'vendor', voice: 'granny' }), one('fish', MARKET, 9.4, -3.8, W, 'calls', { role: 'vendor', voice: 'skewer' }), one('cloth', MARKET, 9.4, 3.2, W, 'fold', { role: 'vendor', voice: 'shop' }), one('sweets', MARKET, 6.2, 7.9, N, 'over', { role: 'vendor', voice: 'bun' }),
    one('buys-1', MARKET, -7.4, 2.4, W, 'haggles', { role: 'customer', voice: 'porter', hours: [7, 23] }), one('buys-2', MARKET, 7.5, -3.5, E, 'haggles', { role: 'customer', voice: 'tiles', hours: [8, 23] }), one('looks', MARKET, 9.5, -7, 135, 'rail', { voice: 'bun' }), one('smokes', MARKET, -9.4, 7.8, W, 'chats', { voice: 'porter' }),
    one('eats', HUTS, 1.1, 10.1, E, 'eat', { voice: 'porter', hours: [10, 24] }), one('mends', HUTS, -4.7, -4.4, W, 'over', { voice: 'shop' }), one('street-1', HUTS, -1.3, -12, 45, 'talk', { voice: 'granny' }), one('street-2', HUTS, -.6, -11.2, 225, 'chats', { voice: 'tiles' }),
    seat('film-1', 0, -1, 'cup', { voice: 'tiles' }), seat('film-2', 1, 1, 'fan', { voice: 'granny' }), seat('film-3', 2, 1, 'eat', { voice: 'porter' }), seat('film-4', 3, -1, 'old', { voice: 'shop' }), seat('film-5', 4, -1, 'cup', { voice: 'bun' }), seat('film-6', 6, 1, 'phone', { voice: 'bun', hours: [16, 24] }), seat('film-7', 9, 0, 'old', { voice: 'granny' }), seat('film-8', 11, 0, 'cup', { voice: 'skewer', hours: [15, 24] }),
    one('hangs', FILM, -6.4, 7.4, S, 'over', { voice: 'granny' }), one('wait', LOFTS, 3.8, 11.6, N, 'rail', { voice: 'porter' }),
  ],
  rounds: [
    { id: 'water-1', along: [at(MARKET, -6.6, 5.4), at(MARKET, -7.1, -7), at(MARKET, 3.8, -7.4), there(PLANKS.to), at(HUTS, 0, 12)], pace: .9, carries: 'pole', stops: [{ at: 0, secs: 7 }, { at: 4, secs: 9 }] },
    { id: 'water-2', along: [at(FILM, 5.2, 7.6), there(HANGS.to), there(HANGS.from), at(HUTS, .2, -11.4)], pace: .85, carries: 'pole', stops: [{ at: 0, secs: 8 }, { at: 3, secs: 6 }] },
    { id: 'market-walk', along: [at(MARKET, 7, 6.2), at(MARKET, 7.2, 1), at(MARKET, 7.1, -6.4)], pace: .8, carries: 'bag', stops: [{ at: 0, secs: 6 }, { at: 2, secs: 8, does: 'rail' }] },
  ],
};

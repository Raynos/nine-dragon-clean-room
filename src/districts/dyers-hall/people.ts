// Who works in the Dyers' Hall: at the vats, at the wash tables, under the cloths; and who comes down to buy. An id never changes once it is out (src/zone/people.ts).
import { DYER, MENDER } from '../../zone/neighbourhood/night-market/workers';
import type { Vec } from '../../core/hook';
import type { People, Stands } from '../../zone/people';
import { GREAT, TABLES, VATS, Y } from './plan';

const at = (x: number, z: number): Vec => ({ x, y: Y + 0.03, z }), RAD = Math.PI / 180, S = 0, N = 180, E = 90, W = -90;
const one = (id: string, x: number, z: number, turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => ({ id, at: at(x, z), facing: turn * RAD, does, role: 'watcher', ...more });
/** beside vat `k`, on the side of `from` degrees, looking into it */
const stirs = (id: string, k: number, from: number, more: Partial<Stands> = {}): Stands => { const [x, z] = VATS[k]!, a = from * RAD; return one(id, x + Math.sin(a) * 1.95, z + Math.cos(a) * 1.95, from + 180, 'over', more); };
const round = (id: string, from: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => { const a = from * RAD; return one(id, GREAT.x + Math.sin(a) * (GREAT.r + 0.75), GREAT.z + Math.cos(a) * (GREAT.r + 0.75), from + 180, does, more); };
export const people: People = {
  stands: [
    // Blue before noon still has a hand at the vat when Wai-ling starts her round.
    stirs('late-vat', 0, 90, { voice: 'granny', name: 'Auntie Ching', hours: [8, 5] }),
    one('foreman', 21.6, 116.4, W, 'hip', { voice: 'granny', name: 'Forewoman Hung' }), one('washer', TABLES[1]![0] + 1.6, TABLES[1]![1], W, 'over', { voice: 'tiles', name: 'Washer Ping' }), one('red-hands', 12.6, 126.4, E, 'fold', { voice: 'porter', name: 'Red-handed Fook' }),
    round('great-1', 60, 'over', { voice: 'porter' }), round('great-2', 150, 'over', { ...DYER, hours: [10, 15] }), round('great-3', 250, 'over', { voice: 'tiles' }), round('great-looks', 95, 'up', { voice: 'bun', child: true }),
    stirs('stirs-1', 0, 90, { ...DYER, hours: [5, 8] }), stirs('stirs-2', 1, 90, { voice: 'porter' }), stirs('stirs-3', 2, 90, { voice: 'tiles' }), stirs('stirs-4', 6, -90, { voice: 'skewer' }), stirs('stirs-5', 7, -90, { voice: 'shop' }), stirs('stirs-6', 5, 0, { voice: 'porter' }), stirs('stirs-7', 8, 0, { voice: 'granny' }),
    one('washes-2', TABLES[0]![0] + 1.6, TABLES[0]![1], W, 'over', { voice: 'bun' }), one('washes-3', TABLES[2]![0] - 1.6, TABLES[2]![1], E, 'over', { voice: 'porter' }),
    one('buys-cloth', 4.4, 97, N, 'haggles', { role: 'customer', voice: 'tiles', hours: [8, 23] }), one('cakes', -2.4, 97, N, 'eat', { role: 'customer', voice: 'porter', hours: [7, 22] }), one('hardware', -24.6, 97, N, 'haggles', { role: 'customer', voice: 'shop', hours: [9, 21] }), one('radio', 24.8, 97, N, 'chats', { role: 'customer', voice: 'skewer' }),
    one('wind-1', -29, 117.6, W, 'rail', { ...DYER, hours: [15, 19] }), one('wind-2', -29, 118.6, W + 20, 'chats', { voice: 'tiles', hours: [6, 21] }), one('well-1', 2, 134.4, S, 'rail', { voice: 'bun' }), one('smokes', 31, 137.6, E, 'rail', { voice: 'porter' }),
  ],
  rounds: [
    { id: 'carries-1', along: [at(9.6, 119.8), at(13.4, 124.2), at(22.4, 125.4), at(27.6, 116), at(27.6, 107)], pace: 1, carries: 'bag', stops: [{ at: 0, secs: 5, does: 'over', facing: 230 * RAD }, { at: 4, secs: 6, does: 'over', facing: W * RAD }] },
    { ...DYER, hours: [8, 10], id: 'carries-2', along: [at(-6.4, 118.4), at(-10.6, 121.6), at(-20.6, 123.4), at(-20.6, 113.2)], pace: 0.95, carries: 'bag', stops: [{ at: 0, secs: 5, does: 'over', facing: 120 * RAD }, { at: 3, secs: 8, does: 'up', facing: W * RAD }] },
    { ...MENDER, hours: [7, 11], id: 'comes-down', along: [at(30, 127), at(20.6, 127), at(12.6, 122.6), at(12.6, 104.6), at(8, 98.6)], pace: 1.1, stops: [{ at: 0, secs: 5 }, { at: 4, secs: 9, does: 'haggles', facing: N * RAD }] },
    { id: 'north', along: [at(29, 99.4), at(18, 98.8), at(4, 99), at(-10, 99), at(-19.6, 100.4)], pace: 1, stops: [{ at: 0, secs: 6, does: 'phone' }, { at: 4, secs: 6 }] },
  ],
};

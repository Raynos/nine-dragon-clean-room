// Who is in the ice yard: two at the saw, the carver at the carp, three who sell and one with hot tea, children on the ice, and those who carry the blocks round to the market. The most important first; an id never changes once it is out.
import type { Vec } from '../../core/hook';
import type { People, Stands } from '../../zone/people';
import { byDrum } from './plan';
import { BENCHES, RINK, SAW, Y } from './where';

const RAD = Math.PI / 180, N = 180, E = 90, W = -90, at = (x: number, z: number): Vec => ({ x, y: Y + .03, z });
const one = (id: string, x: number, z: number, turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => ({ id, at: at(x, z), facing: turn * RAD, does, role: 'watcher', ...more });
const sits = (id: string, n: number, side: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => { const [x, z, turn] = BENCHES[n]!, t = turn * RAD; return one(id, x + side * Math.cos(t), z - side * Math.sin(t), turn, does, { role: 'sitter', seat: .46, ...more }); };
/** at one end of the saw */ const saws = (id: string, end: 1 | -1, more: Partial<Stands>): Stands => { const t = SAW.turn * RAD, u = .15, v = end * 1.4; return one(id, SAW.x + u * Math.cos(t) + v * Math.sin(t), SAW.z - u * Math.sin(t) + v * Math.cos(t), SAW.turn + (end > 0 ? 180 : 0), 'over', more); };
const drum = (id: string, z: number, out: number, back: boolean, does: Stands['does'], more: Partial<Stands>): Stands => { const [x, q, turn] = byDrum(z, out); return one(id, x, q, turn + (back ? 180 : 0), does, more); };
const { x0, x1, z0, z1 } = RINK, RING = [at(x0 + .9, z0 + 1), at(x1 - 1.2, z0 + .8), at(x1 - .8, z1 - 1.3), at(x0 + 1.4, z1 - .9)];
export const people: People = {
  stands: [
    saws('saws-1', 1, { voice: 'porter', name: 'Cold Hands Ho' }), saws('saws-2', -1, { voice: 'tiles' }), one('carves', 46.6, 108.4, -52, 'hip', { voice: 'shop', name: 'The Carver' }), one('sweet', 56.85, 107.55, -98, 'sell', { role: 'vendor', voice: 'granny', name: 'Auntie Syrup' }), one('plums', 56.3, 111.65, -98, 'sell', { role: 'vendor', voice: 'bun' }),
    drum('fish', 151.6, .35, false, 'sell', { role: 'vendor', voice: 'skewer', name: 'Mackerel Mo' }), one('tea', 59.55, 130.9, 5, 'sell', { role: 'vendor', voice: 'granny' }), drum('buys-fish', 151.6, 3.1, true, 'hip', { role: 'customer' }),
    one('eats-1', 54.1, 107.2, 82, 'bowl', { role: 'customer' }), one('eats-2', 53.4, 111.4, 82, 'cup', { role: 'customer' }), one('warms', 59.9, 133.1, N, 'cup', { role: 'customer' }), one('looks-1', 50.9, 102.7, 118, 'behind', { voice: 'tiles' }), one('looks-2', 42.2, 106.6, 34, 'points', { child: true }), one('looks-3', 41.3, 107.3, 40, 'hip', { voice: 'bun' }),
    sits('sits-1', 0, -.3, 'cup', { voice: 'granny' }), sits('sits-2', 0, .35, 'chats', { voice: 'shop' }), sits('sits-3', 1, .3, 'laughs', { voice: 'porter' }), sits('sits-4', 2, 0, 'old', { voice: 'tiles' }), one('cheers', 44.3, 121.4, W, 'cheer', { child: true }), one('counts', 73.6, 111.4, 110, 'behind', { voice: 'shop' }), one('leans', 65.6, 157.6, E, 'fold', { voice: 'skewer' }),
  ],
  rounds: [
    { id: 'slides-1', child: true, round: true, along: RING, pace: 1.7, stops: [{ at: 0, secs: 1 }] }, { id: 'slides-2', child: true, round: true, along: [RING[2]!, RING[3]!, RING[0]!, RING[1]!], pace: 1.5, stops: [{ at: 0, secs: 2, does: 'laughs' }] },
    { id: 'brings', along: [at(41.6, 102.6), at(47.4, 104.2), at(50.2, 111), at(48.2, 118), at(49.6, 127), at(55, 133.4), at(66, 140.6), at(69, 149), at(70.8, 153.6)], pace: .95, carries: 'crate', voice: 'porter', stops: [{ at: 0, secs: 8, does: 'hip' }, { at: 8, secs: 9 }] },
    { id: 'home', along: [at(47.6, 95), at(50.2, 103.4), at(52, 113.6), at(62, 118), at(69.2, 119.4), at(69.4, 131.4), at(69.6, 143), at(69.4, 162)], pace: .85, carries: 'bag', voice: 'shop', stops: [{ at: 0, secs: 7 }, { at: 7, secs: 7 }] },
  ],
  crowd: { most: 8, phone: 4, places: [{ does: 'walks', along: [at(48, 96), at(50.6, 110), at(48.6, 125), at(55, 133)], many: 4 }, { does: 'walks', along: [at(68, 136), at(69.4, 150), at(69.6, 164)], many: 4 }] },
};

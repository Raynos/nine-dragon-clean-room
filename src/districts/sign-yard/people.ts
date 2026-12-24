// Who is in the sign menders' yard: she who bends the glass, he who has the phoenix on his scaffold, those who sell, and those who have come down only to stand in the light. The most important first; an id never changes once it is out.
import type { Vec } from '../../core/hook';
import type { People, Stands } from '../../zone/people';
import { BENCH, BENCHES, ROUND, WAY, Y } from './where';

const RAD = Math.PI / 180, N = 180, E = 90, W = -90, at = (x: number, z: number): Vec => ({ x, y: Y + .03, z });
const one = (id: string, x: number, z: number, turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => ({ id, at: at(x, z), facing: turn * RAD, does, role: 'watcher', ...more });
const sits = (id: string, n: number, side: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => { const [x, z, turn] = BENCHES[n]!, t = turn * RAD; return one(id, x + side * Math.cos(t), z - side * Math.sin(t), turn, does, { role: 'sitter', seat: .46, ...more }); };
const t = BENCH.turn * RAD, way = WAY.map(([x, z]) => at(x, z)), ring = [...WAY.slice(3, 7), ...ROUND.slice(0, -1)].map(([x, z]) => at(x, z));
export const people: People = {
  stands: [
    one('bends', BENCH.x - .68 * Math.sin(t), BENCH.z - .68 * Math.cos(t), BENCH.turn, 'over', { voice: 'granny', name: 'Blue Flame Yee' }), one('phoenix', 182.6, 205.6, 100, 'up', { voice: 'porter', name: 'Uncle Switch' }), one('sells-1', 166.15, 193.4, E, 'sell', { role: 'vendor', voice: 'skewer' }), one('sells-2', 166.15, 197, E, 'sell', { role: 'vendor', voice: 'shop', name: 'Mrs Bulb' }), one('tea', 185.5, 193.8, W, 'sell', { role: 'vendor', voice: 'granny' }),
    one('eats', 168.9, 193.2, W, 'bowl', { role: 'customer' }), one('chooses', 168.9, 197.2, W, 'over', { role: 'customer' }), one('drinks', 183.2, 193.6, E, 'cup', { role: 'customer' }), one('looks-1', 179.9, 199.8, 60, 'behind', { voice: 'tiles' }), one('child-1', 180.8, 203.2, 85, 'points', { child: true }), one('child-2', 180.6, 208.4, 110, 'laughs', { child: true }),
    sits('sits-1', 0, -.3, 'cup', { voice: 'granny' }), sits('sits-2', 0, .35, 'chats', { voice: 'shop' }), sits('sits-3', 1, .3, 'old', { voice: 'tiles' }), sits('sits-4', 2, -.3, 'fan', { voice: 'bun' }), one('wipes', 179.6, 222.4, W, 'up', { voice: 'shop' }), one('fetches', 168.2, 206.4, W, 'hip', { voice: 'skewer' }), one('bay', 182.6, 248.4, 0, 'behind', { voice: 'porter' }), one('alley', 170.4, 230.8, N, 'fold', { voice: 'tiles' }),
  ],
  rounds: [
    { id: 'brings', along: way, pace: .95, carries: 'crate', voice: 'porter', stops: [{ at: 0, secs: 6 }, { at: 3, secs: 8, does: 'hip' }, { at: 8, secs: 9, does: 'behind' }] }, { id: 'round', round: true, along: ring, pace: .9, carries: 'bag', voice: 'shop', stops: [{ at: 0, secs: 9, does: 'watch', facing: E * RAD }] },
  ],
  crowd: { most: 7, phone: 3, places: [{ does: 'walks', along: [at(176, 191.6), at(174.8, 201), at(176.4, 213)], many: 4 }, { does: 'walks', along: [at(181.2, 219), at(181.6, 232), at(181.2, 246)], many: 3 }] },
};

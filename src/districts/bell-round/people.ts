// Who is on the bell makers' round: the glass maker at the oven, the old man who tunes the brass ones, three who sell, those who have come to hear it, and those who only live here. The most important first; an id never changes once it is out.
import type { Vec } from '../../core/hook';
import type { People, Stands } from '../../zone/people';
import { BENCHES, OVEN, ROW, WAY, Y } from './where';

const RAD = Math.PI / 180, N = 180, S = 0, E = 90, W = -90, at = (x: number, z: number): Vec => ({ x, y: Y + .03, z });
const one = (id: string, x: number, z: number, turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => ({ id, at: at(x, z), facing: turn * RAD, does, role: 'watcher', ...more });
const sits = (id: string, n: number, side: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => { const [x, z, turn] = BENCHES[n]!, t = turn * RAD; return one(id, x + side * Math.cos(t), z - side * Math.sin(t), turn, does, { role: 'sitter', seat: .46, ...more }); };
const ring = WAY.map(([x, z]) => at(x, z)), back = [...ring].reverse();
export const people: People = {
  stands: [
    one('blows', OVEN.x + 1.15, OVEN.z + 1.75, -145, 'over', { voice: 'porter', name: 'Glass Kwan' }), one('tunes', ROW.x1 + 1.3, ROW.z + .5, -100, 'behind', { voice: 'tiles', name: 'Uncle Pitch' }), one('sells-glass', 242.4, -157.95, S, 'sell', { role: 'vendor', voice: 'granny', name: 'Mrs Tinkle' }), one('sells-brass', 213.35, -156.8, W, 'sell', { role: 'vendor', voice: 'shop' }), one('tea', 236.1, -126, E, 'sell', { role: 'vendor', voice: 'granny' }),
    one('buys-glass', 242.7, -155.2, N, 'hip', { role: 'customer' }), one('buys-brass', 210.6, -156.6, E, 'over', { role: 'customer' }), one('drinks', 238.3, -126.2, W, 'cup', { role: 'customer' }), one('hears', 242.6, -128.8, 84, 'behind', { voice: 'shop' }), one('child-1', 243, -126, 100, 'points', { child: true }), one('child-2', 208.6, -127.8, E, 'up', { child: true }),
    sits('sits-1', 0, -.3, 'old', { voice: 'tiles' }), sits('sits-2', 0, .35, 'chats', { voice: 'granny' }), sits('sits-3', 1, .3, 'cup', { voice: 'porter' }), sits('sits-4', 2, -.3, 'fan', { voice: 'granny' }), one('hangs', 212.4, -138, W, 'up', { voice: 'bun' }), one('rim', 249.2, -146.6, E, 'fold', { voice: 'skewer' }), one('sweeps', 224.4, -163.4, 40, 'over', { voice: 'porter' }),
  ],
  rounds: [
    { id: 'round-1', along: ring, pace: .95, carries: 'bag', voice: 'shop', stops: [{ at: 0, secs: 5 }, { at: 16, secs: 12, does: 'watch', facing: E * RAD }] }, { id: 'round-2', along: back, pace: .85, voice: 'bun', stops: [{ at: 4, secs: 9, does: 'behind' }] },
    { id: 'brings', along: [at(238.6, -155.6), at(231.6, -156.2), at(230.6, -161.8), at(218, -160.9), at(213.5, -158.8), at(210.6, -157.4), at(210.5, -150.5)], pace: .8, carries: 'crate', voice: 'porter', stops: [{ at: 0, secs: 9 }, { at: 6, secs: 9, does: 'over' }] },
  ],
  crowd: { most: 6, phone: 3, places: [{ does: 'walks', along: [at(212.3, -121), at(212.2, -127), at(211.9, -131.4), at(209, -134.6), at(208.8, -145)], many: 3 }, { does: 'walks', along: [at(248.6, -152), at(243, -137), at(239.6, -119)], many: 3 }] },
};

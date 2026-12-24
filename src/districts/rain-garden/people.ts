// Who is in the rain garden: she who keeps it, those who sit and listen, and who only walks through, slowly. Nobody talks. The most important first; an id never changes once it is out.
import type { Vec } from '../../core/hook';
import type { People, Stands } from '../../zone/people';
import { BENCHES, WAY, Y } from './where';

const RAD = Math.PI / 180, at = (x: number, z: number): Vec => ({ x, y: Y + .03, z });
const one = (id: string, x: number, z: number, turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => ({ id, at: at(x, z), facing: turn * RAD, does, role: 'watcher', ...more });
const sits = (id: string, n: number, side: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => { const [x, z, turn] = BENCHES[n]!, t = turn * RAD; return one(id, x + side * Math.cos(t), z - side * Math.sin(t), turn, does, { role: 'sitter', seat: .46, ...more }); };
const way = WAY.map(([x, z]) => at(x, z)), back = [...way].reverse();
export const people: People = {
  stands: [
    one('keeper', 239.1, 1.6, 200, 'behind', { voice: 'granny', name: 'Still Fung' }), sits('listens-1', 0, -.35, 'old', { voice: 'granny' }), sits('listens-2', 1, .3, 'watch', { voice: 'shop' }), one('child', 236.4, -7.1, 40, 'watch', { child: true }), sits('listens-3', 2, .3, 'old', { voice: 'tiles' }), one('rakes', 241.9, -24.2, 50, 'over', { voice: 'porter' }), one('looks up', 240, -11, 140, 'up', { voice: 'bun' }), sits('rests', 3, -.3, 'fan', { voice: 'porter' }),
  ],
  rounds: [
    { id: 'strolls', along: way, pace: .7, voice: 'shop', stops: [{ at: 0, secs: 6 }, { at: 9, secs: 12, does: 'watch' }] }, { id: 'goes home', along: back, pace: .75, carries: 'bag', voice: 'granny', stops: [{ at: 0, secs: 8, does: 'watch' }, { at: 11, secs: 5 }] },
  ],
  crowd: { most: 3, phone: 2, places: [{ does: 'walks', along: [at(226.6, -58), at(228.6, -44.5), at(230.7, -36)], many: 2 }, { does: 'walks', along: [at(233.4, -16), at(234.7, -9.2), at(235.6, -3.6)], many: 1 }] },
};

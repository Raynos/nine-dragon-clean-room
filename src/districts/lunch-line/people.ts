// Who is at the lunch line: she who packs the tins and he who takes them off again, one who oils the wheel, and whoever has time to eat sitting down. The most important first; an id never changes once it is out.
import type { People, Stands } from '../../zone/people';
import { TABLE, TABLES, Y } from './where';

const at = (x: number, z: number) => ({ x, y: Y + .03, z }), one = (id: string, x: number, z: number, turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => ({ id, at: at(x, z), facing: turn * Math.PI / 180, does, role: 'watcher', ...more });
/** at a table, on its western (-1) or eastern bench, so many m along it */ const sits = (id: string, table: number, side: 1 | -1, along: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => { const [x, z] = TABLES[table]!, t = (table === 1 ? 4 : table === 2 ? -3 : 0) * Math.PI / 180, out = side * TABLE.bench; return one(id, x + out * Math.cos(t) + along * Math.sin(t), z - out * Math.sin(t) + along * Math.cos(t), -side * 90, does, { role: 'sitter', seat: .46, ...more }); };
export const people: People = {
  stands: [
    one('packs', -117.4, -89.2, -50, 'over', { voice: 'bun', name: 'Lid Mui' }), one('takes', -117.4, -142.2, -130, 'hip', { voice: 'porter', name: 'Forty-One' }), one('oils', -114.4, -109.4, 120, 'over', { voice: 'skewer', name: 'Grease Bo' }),
    sits('eats-1', 0, 1, -1.4, 'cup'), sits('eats-2', 0, -1, -.3, 'tells', { voice: 'tiles' }), sits('eats-3', 0, 1, 1, 'cup'), sits('eats-4', 1, 1, -.9, 'laughs', { voice: 'granny' }), sits('eats-5', 1, -1, .2, 'cup'), sits('eats-6', 2, 1, .8, 'phone', { voice: 'shop' }), sits('eats-7', 2, -1, -.8, 'cup'),
  ],
  rounds: [{ id: 'empties', along: [at(-117.8, -140.6), at(-117.6, -133), at(-117.8, -124), at(-117.7, -112), at(-117.7, -104), at(-117.8, -92.4)], pace: 1, carries: 'pole', stops: [{ at: 0, secs: 8, does: 'hip' }, { at: 5, secs: 9 }] }],
};

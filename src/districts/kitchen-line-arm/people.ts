// Who cooks and eats at the long tables, the most important first: on a phone, or where the picture gets slow, the end of each list is left out.
// Data only; an id never changes once it is out. src/zone/open/people.ts reads it.
import type { Vec } from '../../core/hook';
import type { People, Stands } from '../../zone/people';
import { beside, FOOT, TERRACE } from './card';
import { out, STANDS, stoolsOf, TABLES } from './where';

const RAD = Math.PI / 180, COOK = ['rubber shoes', 'apron'] as const, PORTER = ['rubber shoes', 'towel'] as const, Y = TERRACE + 0.03;
const cooks = STANDS.map((s, i): Stands => { const [x, , z] = out(s, i % 2 ? 0.4 : -0.4, -0.55); return { id: `cook-${i}`, at: { x, y: Y, z }, facing: s.turn * RAD, does: (['pot', 'sell', 'calls', 'pot'] as const)[i % 4]!, role: 'vendor', dry: true, wears: COOK }; });
/** at every table one or two: one eats, the other talks or has the bowl at his mouth */
const guests = TABLES.map((q, t) => stoolsOf(q).slice(0, 1 + (t * 5 + 1) % 3 % 2).map(([x, z], i): Stands => ({ id: `table-${t}-${i}`, at: { x, y: Y, z }, facing: Math.atan2(q.x - x, q.z - z), does: i ? 'talk' : t % 2 ? 'eat' : 'bowl', role: 'sitter', dry: true, ...(t % 3 ? {} : { wears: PORTER }) })));
/** along the terrace, so many metres from the walk's middle */
const way = (from: number, to: number, o: number, y: number): Vec[] => { const n = Math.max(1, Math.round(Math.abs(to - from) / 6)); return Array.from({ length: n + 1 }, (_, i) => { const p = beside(from + (to - from) * i / n, o); return { x: p.x, y, z: p.z }; }); };

export const people: People = {
  // (every second cook first, so that a short list doesn't leave one end of the terrace empty)
  stands: [...cooks.filter((_, i) => i % 2 === 0), ...guests.filter((_, t) => t % 2 === 0).flat(), ...cooks.filter((_, i) => i % 2 === 1), ...guests.filter((_, t) => t % 2 === 1).flat()],
  rounds: [
    { id: 'carries-sacks', along: way(2, 56, 3.2, FOOT + 0.02), carries: 'crate', pace: 1.15, stops: [{ at: 0, secs: 6 }, { at: 9, secs: 8 }], wears: PORTER },
    { id: 'looks-for-a-table', along: way(56, 4, 2.2, FOOT + 0.02), pace: 0.9, stops: [{ at: 0, secs: 9 }, { at: 4, secs: 7, does: 'over' }, { at: 9, secs: 6 }] },
  ],
};

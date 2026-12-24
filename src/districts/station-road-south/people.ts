// Who is on the street south of Station Road: porters and people on their way home, one at the drop and two who talk before the houses.
// The most important first. Data only; an id never changes once it is out. src/zone/open/people.ts reads it.
import type { Vec } from '../../core/hook';
import type { People, Stands } from '../../zone/people';
import { on } from './plan';

const at = (along: number, across: number): Vec => { const [x, y, z] = on(along, across, across > 3.7 ? .12 : .02).at; return { x, y, z }; };
/** somebody at a place who looks at another one */
const stand = (id: string, a: readonly [number, number], b: readonly [number, number], does: Stands['does'], more: Partial<Stands> = {}): Stands => { const p = at(...a), q = at(...b); return { id, at: p, facing: Math.atan2(q.x - p.x, q.z - p.z), does, ...more }; };
/** along the street, a point every 6 m or so */
const way = (from: number, to: number, across: number): Vec[] => { const n = Math.max(1, Math.round(Math.abs(to - from) / 6)); return Array.from({ length: n + 1 }, (_, i) => at(from + (to - from) * i / n, across)); };
const facing = (a: readonly [number, number], b: readonly [number, number]): number => { const p = at(...a), q = at(...b); return Math.atan2(q.x - p.x, q.z - p.z); };
export const people: People = {
  stands: [
    stand('talks-1', [37.5, 5.4], [38.7, 6.1], 'talk'), stand('talks-2', [38.7, 6.1], [37.5, 5.4], 'hears', { voice: 'granny' }), stand('looks-out', [27.4, -3.15], [27.4, -9], 'rail', { role: 'watcher' }),
    stand('waits', [61.5, 5.2], [61.5, 0], 'fold', { role: 'watcher' }),
    // whose pinwheels they are, and a child that has never seen so many
    stand('pinwheels', [59.2, -2.5], [59.2, 3], 'sell', { role: 'vendor' }), stand('wants-one', [54.6, -2.4], [54.6, -9], 'wave', { child: true, role: 'watcher' }), stand('with-child', [53.5, -2], [54.6, -2.4], 'hip', { role: 'watcher', voice: 'granny' }),
  ],
  crowd: { places: [
    { does: 'walks', along: way(30, 58, .5), many: 3 }, { does: 'walks', along: way(28, 5, -.4), many: 3 }, { does: 'stands', along: [at(18, 4.6), at(24, 4.6)], facing: facing([21, 4.6], [21, 9]), many: 2 }, { does: 'stands', along: [at(49, 4.6), at(55, 4.6)], facing: facing([52, 4.6], [52, 9]), many: 2 },
    { does: 'stands', along: [at(12, -3), at(16, -3)], facing: facing([14, 0], [14, -9]), many: 2 }, { does: 'stands', along: [at(38, -3), at(42, -3)], facing: facing([40, 0], [40, -9]), many: 2 }], most: 14, phone: 5 },
  rounds: [
    { id: 'porter', along: way(66, 6, 1.7), carries: 'pole', pace: 1.2, stops: [{ at: 0, secs: 5 }, { at: 5, secs: 6 }], wears: ['rubber shoes', 'towel'] },
    { id: 'goes-home', along: way(4, 64, -1.4), carries: 'bag', pace: 1.05, stops: [{ at: 0, secs: 4 }, { at: 6, secs: 7, does: 'phone' }] },
  ],
};

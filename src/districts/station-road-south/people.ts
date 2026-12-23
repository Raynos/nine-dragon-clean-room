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
export const people: People = {
  stands: [
    stand('talks-1', [37.5, 5.4], [38.7, 6.1], 'talk'), stand('talks-2', [38.7, 6.1], [37.5, 5.4], 'hears', { voice: 'granny' }), stand('looks-out', [27.4, -3.15], [27.4, -9], 'rail', { role: 'watcher' }),
    stand('waits', [61.5, 5.2], [61.5, 0], 'fold', { role: 'watcher' }),
  ],
  rounds: [
    { id: 'porter', along: way(66, 6, 1.7), carries: 'pole', pace: 1.2, stops: [{ at: 0, secs: 5 }, { at: 5, secs: 6 }], wears: ['rubber shoes', 'towel'] },
    { id: 'goes-home', along: way(4, 64, -1.4), carries: 'bag', pace: 1.05, stops: [{ at: 0, secs: 4 }, { at: 6, secs: 7, does: 'phone' }] },
  ],
};

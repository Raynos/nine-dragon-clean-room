// Who is on her street: they play, they watch, they wait, and nobody is loud. The most important first: on a phone the end of each list is left out.
import type { Does, People, Stands } from '../../zone/people';
import { seat } from './tables';
import { HERS, NORTHWARD, RIVERWARD, ROAD, SOUTHWARD, on } from './where';

const RAD = Math.PI / 180, Y = ROAD + 0.03;
const at = (id: string, l: number, w: number, turn: number, does: Does | undefined, role: Stands['role'], more: Partial<Stands> = {}): Stands => { const [x, z] = on(l, w); return { id, at: { x, y: Y, z }, facing: turn * RAD, does, role, ...more }; };
const plays = (t: number, k: number): Stands => { const [x, z, facing] = seat(t, k); return { id: `plays-${t}-${k}`, at: { x, y: Y, z }, facing, does: undefined, role: 'sitter', dry: true }; };
const walk = (points: readonly (readonly [number, number])[]) => points.map(([l, w]) => { const [x, z] = on(l, w); return { x, y: Y, z }; });
export const people: People = {
  stands: [
    plays(0, 0), plays(0, 2), plays(1, 1), plays(1, 3), plays(2, 0), at('doorman', 0.25, HERS + 1.5, SOUTHWARD, 'behind', 'watcher'), plays(1, 0), plays(0, 1), at('looks-on', 5.4, 1.7, NORTHWARD + 60, 'over', 'watcher'),
    at('at-the-rail', 6.3, -1.6, RIVERWARD, 'lean', 'watcher'), at('tells', -3.1, -3.6, 20, 'tells', 'watcher'), at('hears', -2.6, -2.7, 200, 'hears', 'watcher'), plays(2, 2), plays(1, 2),
  ],
  rounds: [{ id: 'carries-tea', along: walk([[-5.6, -0.6], [-1.6, -0.9], [2.6, -1], [5.2, -2.6]]), carries: 'crate', pace: 0.95, stops: [{ at: 0, secs: 8 }, { at: 3, secs: 7 }] }],
};

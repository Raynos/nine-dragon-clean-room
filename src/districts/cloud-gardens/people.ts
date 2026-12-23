// Who is in the first garden: those who cut, sweep and carry water, a few old guests at the tea house, two who look out over the valley. Nobody calls out here, and
// nobody hurries. The most important first (src/zone/people.ts says how it is read).
import type { People, Stands } from '../../zone/people';
import { Y } from './where';

const RAD = Math.PI / 180, N = 0, E = 90, S = 180, W = 270;
const one = (id: string, x: number, z: number, turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => ({ id, at: { x, y: Y + .03, z }, facing: turn * RAD, does, dry: true, role: 'watcher', ...more });
const way = (...p: readonly (readonly [number, number])[]): { x: number; y: number; z: number }[] => p.map(([x, z]) => ({ x, y: Y + .03, z }));
export const people: People = {
  stands: [
    // at the hedges, and at the low clouds of the smallest pine
    one('cuts-hedge', 226.0, -136.6, W, 'over', { voice: 'tiles' }), one('cuts-pine', 219.9, -137.7, 230, 'up', { voice: 'porter' }),
    // under the tea house's eave: two who talk, one with his bird
    one('guest-1', 226.05, -130.7, W, 'cup', { voice: 'granny' }), one('guest-2', 226.0, -131.75, 0, 'hears', { voice: 'shop' }), one('bird', 225.2, -120.4, W, 'cage', { voice: 'tiles' }),
    // at the balustrade over the valley
    one('looks-out', 207.0, -140.5, W, 'rail', { voice: 'granny' }), one('looks-far', 207.05, -117.4, W, 'behind', { voice: 'shop', hours: [16, 23] }),
    // by the water
    one('listens', 219.3, -126.15, N, 'behind', { voice: 'bun' }),
  ],
  rounds: [
    { id: 'sweeps', along: way([215.4, -142.35], [221.4, -142.35], [225.2, -142.35]), pace: .55, voice: 'skewer', dry: true, stops: [{ at: 0, secs: 9, does: 'behind', facing: N }, { at: 2, secs: 12, does: 'hip', facing: S }] },
    { id: 'water', along: way([227.6, -140.6], [227.2, -133.6], [225.6, -132.6], [225.5, -131.6], [224.9, -127.6], [224.9, -124.2], [214, -123.9], [209.2, -123.7]), carries: 'pole', pace: .85, voice: 'porter', dry: true, stops: [{ at: 0, secs: 10 }, { at: 7, secs: 8, facing: E * RAD }] },
    { id: 'walks', along: way([210, -124.4], [217, -124.5], [223, -124.4]), carries: 'behind', pace: .6, voice: 'granny', dry: true, stops: [{ at: 0, secs: 14, does: 'behind', facing: W * RAD }, { at: 2, secs: 10, does: 'behind', facing: N }] },
  ],
};

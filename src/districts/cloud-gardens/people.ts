// Who is in the first garden: those who cut, sweep and carry water, a few old guests at the tea house, two who look out over the valley. Nobody calls out here, and
// nobody hurries. The most important first (src/zone/people.ts says how it is read).
import type { People, Stands } from '../../zone/people';
import { BENCH, MIDDLE, inCity } from './last';
import { BEHIND } from './whet';
import { Y } from './where';

const RAD = Math.PI / 180, N = 0, E = 90, S = 180, W = 270;
const one = (id: string, x: number, z: number, turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => ({ id, at: { x, y: Y + .03, z }, facing: turn * RAD, does, dry: true, role: 'watcher', ...more });
const way = (...p: readonly (readonly [number, number])[]): { x: number; y: number; z: number }[] => p.map(([x, z]) => ({ x, y: Y + .03, z }));
/** three who are somewhere else in the morning than in the evening: the same body, voice and clothes at every hour */
const GUEST: Partial<Stands> = { is: 'guest-1', dye: { coat: [.36, .09, .1], trim: [.5, .4, .25], legs: [.07, .065, .07] } }, BIRD: Partial<Stands> = { is: 'bird', dye: { coat: [.46, .33, .14], trim: [.2, .12, .06], legs: [.09, .08, .07] } }, CUTTER: Partial<Stands> = { is: 'cuts-pine', dye: { coat: [.1, .2, .12], trim: [.3, .3, .2], legs: [.12, .09, .06] } };
/** two on the bench of the last lawn, side by side, their faces to the sunset */
const sits = (id: string, dx: number, voice: Stands['voice'], does: Stands['does'], hours?: Stands['hours']): Stands => { const [x, z] = inCity(BENCH.x + dx, BENCH.z + .02); return { id, at: { x, y: MIDDLE.y + .03, z }, facing: (MIDDLE.turn - 180) * RAD, does, role: 'sitter', seat: .45, dry: true, voice, ...(hours ? { hours } : {}) }; };
export const people: People = {
  stands: [
    // at the grindstone, behind the bench (`bench-keeper` of zone.ts)
    one('grinds', BEHIND.x, BEHIND.z, S, 'sell', { role: 'vendor', voice: 'tiles' }),
    sits('sunset-1', -.42, 'granny', 'hears', [15, 22]), sits('sunset-2', .42, 'porter', 'cup', [15, 22]),
    // at the hedges, and at the low clouds of the smallest pine
    one('cuts-hedge', 226.0, -136.6, W, 'over', { voice: 'tiles' }), one('cuts-pine', 219.9, -137.7, 230, 'up', { voice: 'porter', hours: [6, 12], ...CUTTER }), one('cuts-pine-noon', 214.2, -119.6, 60, 'eat', { voice: 'porter', hours: [12, 14], ...CUTTER }), one('cuts-pine-late', 219.9, -137.7, 230, 'up', { voice: 'porter', hours: [14, 20], ...CUTTER }), one('cuts-pine-night', 213.6, -118.9, 10, 'hip', { voice: 'porter', hours: [20, 24], ...CUTTER }),
    // under the tea house's eave: two who talk, one with his bird
    one('guest-1', 226.05, -130.7, W, 'cup', { voice: 'granny', hours: [10, 22], ...GUEST }), one('guest-2', 226.0, -131.75, 0, 'hears', { voice: 'shop' }), one('bird', 225.2, -120.4, W, 'cage', { voice: 'tiles', hours: [11, 21], ...BIRD }),
    // where the same three are at other hours: her exercises on the lawn before the students come, his bird in the first sun, and the tools laid out by lamplight
    one('guest-1-early', 212.6, -119, E, 'behind', { voice: 'granny', hours: [5, 10], ...GUEST }), one('bird-early', 207.2, -133.4, W, 'cage', { voice: 'tiles', hours: [5, 11], ...BIRD }), one('bird-late', 226.05, -129.4, W, 'cup', { voice: 'tiles', hours: [21, 1], ...BIRD }),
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

// Who is on the high bridge: from the west those of the clinic, who have come out for the air, from the east those of the houses on Tower Road. They sit under one roof
// and on two sides of it. The most important first; an id never changes once it is out. src/zone/open/people.ts reads it.
import type { Vec } from '../../core/hook';
import type { People, Stands } from '../../zone/people';
import { BENCHES, on, TURN } from './plan';

const RAD = Math.PI / 180, SEAT = .5, at = (s: number, a: number): Vec => { const [x, y, z] = on(s, a, .02); return { x, y, z }; };
/** `turn`: 0 looks over the southern railing, 180 over the northern one, 90 to the road, -90 to the clinic */
const one = (id: string, s: number, a: number, turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => ({ id, at: at(s, a), facing: (TURN + turn) * RAD, does, role: 'watcher', ...more });
const sits = (id: string, bench: number, s: number, turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => one(id, BENCHES[bench]![0] + s, BENCHES[bench]![1] + (turn ? -.06 : .06), turn, does, { role: 'sitter', seat: SEAT, dry: true, ...more });
export const people: People = {
  stands: [
    sits('tells', 1, -.4, 0, 'tells', { voice: 'granny' }), sits('hears', 1, .4, 0, 'hears', { voice: 'bun' }), one('rail-north', 27, -4.5, 180, 'rail', { voice: 'porter' }), sits('cup', 4, -.3, 180, 'cup', { voice: 'shop' }),
    one('sweeps', 90.5, 1.1, -90, 'behind', { voice: 'tiles' }), sits('bench-west', 0, .35, 0, 'fan', { voice: 'granny' }), one('counts-kites', 65.6, 4.4, 0, 'points', { child: true, dry: true }), one('with-the-child', 65.1, 3.6, 20, 'behind', { voice: 'bun', dry: true }),
    one('rail-south', 41, 2.45, 0, 'rail', { voice: 'shop' }),
  ],
  rounds: [
    { id: 'to-the-clinic', along: [at(94, -.8), at(80, -.9), at(66, -.7), at(50, -1), at(34, -.8), at(16, -.9), at(7, -.4), at(16, .9), at(34, 1), at(50, .8), at(66, .9), at(80, .8)], pace: 1, stops: [{ at: 0, secs: 6 }, { at: 6, secs: 10, does: 'pockets' }] },
    { id: 'for-the-air', along: [at(9, .4), at(24, .6), at(29, -2.6), at(24, -.5)], pace: .75, stops: [{ at: 2, secs: 14, does: 'hip', facing: (TURN + 180) * RAD }] },
  ],
};

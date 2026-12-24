// Who is on the public stair up the gorge: a woman who sells soup before the climb, those who rest from it, a porter between two landings. An id never changes once it is out (src/zone/people.ts).
import type { Vec } from '../../core/hook';
import type { People, Stands } from '../../zone/people';
import { LOW } from './where';

const RAD = Math.PI / 180, at = (x: number, z: number, y: number = LOW): Vec => ({ x, y: y + .03, z });
const one = (id: string, x: number, y: number, z: number, turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => ({ id, at: at(x, z, y), facing: turn * RAD, does, role: 'watcher', ...more });
export const people: People = {
  stands: [
    one('soup', -82.55, LOW, -178.2, 90, 'sell', { role: 'vendor', voice: 'granny', name: 'Landing soup' }), one('eats', -81.1, LOW, -178.5, -90, 'eat', { role: 'customer', voice: 'porter' }),
    one('rests', -79, 215, -190.6, 90, 'rail', { voice: 'tiles' }), one('looks', -79, 232.5, -181.4, 90, 'rail', { voice: 'shop' }), one('talks-1', -80.3, 250, -190.2, 60, 'talk', { voice: 'bun' }), one('talks-2', -79.4, 250, -189.6, -120, 'hears', { voice: 'skewer' }),
  ],
  rounds: [{ id: 'porter', along: [at(-79.6, -181, 250), at(-85, -182.4, 250), at(-93, -182.6, 250)], pace: .85, carries: 'sack', stops: [{ at: 0, secs: 9, does: 'hip' }, { at: 2, secs: 7 }] }],
};

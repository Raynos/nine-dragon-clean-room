// Who is on the lamp bridge.
import type { Vec } from '../../core/hook';
import type { Does, People, Stands } from '../../zone/people';
import { mark, on, toCity } from '../ring-foot/where';
import { BAY, TOP } from './where';

/** `turn`: 0 looks at the tower, 180 away from it, 90 and -90 over the rails */
const one = (id: string, x: number, z: number, turn: number, does: Does, role: Stands['role'], more: Partial<Stands> = {}): Stands => ({ id, ...mark(BAY, x, z, turn, TOP + .01), does, role, dry: true, ...more });
const at = (x: number, z: number): Vec => toCity(on(BAY, x, TOP + .01, z));
export const people: People = {
  stands: [
    one('sells-lamps', 1.98, -20.5, -90, 'calls', 'vendor', { voice: 'granny', name: 'Lamp seller' }), one('chooses', .15, -20.1, 90, 'haggles', 'customer', { voice: 'porter' }), one('fishes', 1.1, -50.2, 90, 'over', 'vendor', { voice: 'tiles', name: 'Basket fisher' }),
    one('looks-out', -2.05, -33, -90, 'rail', 'watcher', { voice: 'bun' }), one('reads-names', -1.5, -57, -60, 'old', 'watcher', { voice: 'granny', name: 'Widow Mok' }),
  ],
  rounds: [{ id: 'over-and-back', along: [at(-.6, -11), at(-.8, -26), at(-.9, -46), at(-.6, -62)], pace: 1, dry: true, carries: 'crate', stops: [{ at: 0, secs: 8 }, { at: 2, secs: 9 }, { at: 3, secs: 10 }] }, { id: 'walks-out', along: [at(-1.4, -61), at(-1.5, -30), at(-1.3, -13)], pace: .85, dry: true, voice: 'shop', stops: [{ at: 0, secs: 12, does: 'phone' }, { at: 1, secs: 14, does: 'rail' }, { at: 2, secs: 8 }] }],
};

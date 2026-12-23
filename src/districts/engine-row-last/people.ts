// Who is on the last street: few. One on the way home, two at the rail at its end, one who waits by the wall between two doors, out of the lens of whoever arrives.
import type { Vec } from '../../core/hook';
import type { People } from '../../zone/people';
import { ROAD } from './where';

const at = (x: number, z: number): Vec => ({ x, y: ROAD + .02, z }), RAD = Math.PI / 180;
export const people: People = {
  stands: [
    { id: 'looks-down', at: at(-185.35, -197.2), facing: 90 * RAD, does: 'rail', role: 'watcher' }, { id: 'waits', at: at(-189.75, -190.15), facing: 60 * RAD, does: 'fold', role: 'watcher' },
    { id: 'talks-1', at: at(-187.7, -163.3), facing: 60 * RAD, does: 'talk' }, { id: 'talks-2', at: at(-186.8, -162.8), facing: -120 * RAD, does: 'hears', voice: 'granny' },
  ],
  rounds: [{ id: 'goes-home', along: [at(-188, -197), at(-188.1, -191.5), at(-187.6, -186), at(-187.1, -180), at(-186.7, -174), at(-186.4, -168.4), at(-185.9, -165)], carries: 'bag', pace: 1, stops: [{ at: 0, secs: 8 }, { at: 6, secs: 9, does: 'phone' }] }],
};

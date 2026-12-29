// Who is in the wheel makers' street and means no harm: he who listens to the wheel on trial, she who splices the ropes, somebody at his bowl, and two who carry.
import type { People, Stands } from '../../zone/people';
import { MAN } from '../../zone/neighbourhood/engine-row/workers';
import { F1, FLIGHTS, headOf, ON, stepsOf, Y } from './where';

const stair = FLIGHTS[0], head = headOf(stair);
const loft = (x: number, z: number) => ({ x, y: F1 + .03, z });
// The sixth tread clears the cases stored under this flight.
const clear = { x: stair.from[0], y: Y + (F1 - Y) * 6 / stepsOf(stair) + .03, z: stair.from[1] - 6 * ON };

const at = (x: number, z: number) => ({ x, y: Y + .03, z }), one = (id: string, x: number, z: number, turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => ({ id, at: at(x, z), facing: turn * Math.PI / 180, does, role: 'watcher', ...more });
export const people: People = {
  stands: [
    one('trues', -194.6, -123.6, 180, 'shades', { voice: 'porter', name: 'True-It Tam' }),
    one('splices', -211.6, -113.2, 180, 'over', { voice: 'granny', name: 'Rope Kam' }),
    one('eats', -195, -97.4, -120, 'bowl', { voice: 'skewer', role: 'customer' }),
    one('man-cuts', 0, 0, 90, 'over', { ...MAN, at: loft(-194.09, -111.9), hours: [17, 21] }),
    one('man-supper', -195.41, -99.74, -38, 'bowl', { ...MAN, hours: [21, 5] }),
  ],
  rounds: [
    { id: 'street', along: [at(-186.6, -99), at(-186.4, -106), at(-186.4, -112), at(-185.8, -117.4)], pace: .95, carries: 'pole', stops: [{ at: 0, secs: 6 }, { at: 3, secs: 8, does: 'hip' }] },
    { id: 'lane', along: [at(-203.9, -115.6), at(-204, -108), at(-204.6, -98.4)], pace: .9, carries: 'crate', stops: [{ at: 0, secs: 7 }, { at: 2, secs: 7 }] },
    { id: 'man-loft', ...MAN, hours: [5, 11], dry: true, pace: .8, carries: 'sack', holding: [.68, .46, .19],
      along: [at(-197.46, -106.03), at(...stair.from), clear, loft(...head), loft(-198.9, -114.12), loft(-194.09, -114.12), loft(-194.09, -111.9)],
      stops: [{ at: 0, secs: 6, does: 'over', facing: Math.PI / 2 }, { at: 6, secs: 12, does: 'points', facing: Math.PI / 2 }] },
  ],
};

// Who is in the wheel makers' street and means no harm: he who listens to the wheel on trial, she who splices the ropes, somebody at his bowl, and two who carry.
import type { People, Stands } from '../../zone/people';
import { Y } from './where';

const at = (x: number, z: number) => ({ x, y: Y + .03, z }), one = (id: string, x: number, z: number, turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => ({ id, at: at(x, z), facing: turn * Math.PI / 180, does, role: 'watcher', ...more });
export const people: People = {
  stands: [one('trues', -194.6, -123.6, 180, 'hip', { voice: 'porter', name: 'True-It Tam' }), one('splices', -211.6, -113.2, 180, 'over', { voice: 'granny', name: 'Rope Kam' }), one('eats', -195, -97.4, -120, 'bowl', { voice: 'skewer', role: 'customer' })],
  rounds: [
    { id: 'street', along: [at(-186.6, -99), at(-186.4, -106), at(-186.4, -112), at(-185.8, -117.4)], pace: .95, carries: 'pole', stops: [{ at: 0, secs: 6 }, { at: 3, secs: 8, does: 'hip' }] },
    { id: 'lane', along: [at(-203.9, -115.6), at(-204, -108), at(-204.6, -98.4)], pace: .9, carries: 'crate', stops: [{ at: 0, secs: 7 }, { at: 2, secs: 7 }] },
  ],
};

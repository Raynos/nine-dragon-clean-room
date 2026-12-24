// Who is on the round tower's upper galleries and means no harm: one who sells lamp oil, a bell tuner, one of the night shift who cannot sleep, and the lamplighter, who is always a ring too high.
import type { People, Stands } from '../../zone/people';
import { on } from './where';

const one = (id: string, deg: number, r: number, y: number, turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => ({ id, at: { ...on(deg, r, y), y: y + .03 }, facing: ((deg + turn) % 360) * Math.PI / 180, does, role: 'watcher', ...more });
export const people: People = {
  stands: [
    one('oil', 120, 23.8, 100, 180, 'calls', { role: 'vendor', voice: 'granny', name: 'Oil Auntie' }), one('lamplighter', 345, 22, 164, 180, 'rail', { voice: 'porter', name: 'Lamplighter Ho' }),
    one('tuner', 200, 22, 120, 180, 'hears', { voice: 'tiles', name: 'Bell tuner' }), one('awake', 60, 22, 142, 180, 'rail', { voice: 'skewer' }), one('talks-1', 300, 23, 100, 90, 'chats', { voice: 'shop' }), one('talks-2', 303, 23, 100, 270, 'fold', { voice: 'bun' }),
  ],
  rounds: [],
};

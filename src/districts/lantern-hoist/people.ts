// Who is on the bridge at the tower's top: whoever keeps the hoist, and one who waters the beans.
import type { People, Stands } from '../../zone/people';
import { FOOT, over, Y } from './where';

const one = (id: string, [x, z]: readonly [number, number], turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => ({ id, at: { x, y: Y + .03, z }, facing: turn * Math.PI / 180, does, role: 'watcher', ...more });
export const people: People = { stands: [one('hoist-man', [FOOT.x - 2.6, FOOT.z - 3.1], -40, 'point', { voice: 'tiles', name: 'Hoist keeper' }), one('beans', over(-9.4, -1.7), 160, 'over', { voice: 'granny', name: 'Bean Auntie' })], rounds: [] };

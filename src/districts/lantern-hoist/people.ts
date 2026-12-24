// Who is on the bridge at the tower's top: whoever keeps the hoist, one who waters the beans and folds paper lanterns, and those who have come to see them rise.
import type { People, Stands } from '../../zone/people';
import { FOOT, over, Y } from './where';

const one = (id: string, [x, z]: readonly [number, number], turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => ({ id, at: { x, y: Y + .03, z }, facing: turn * Math.PI / 180, does, role: 'watcher', ...more });
export const people: People = { stands: [one('hoist-man', [FOOT.x - 2.6, FOOT.z - 3.1], -40, 'point', { voice: 'tiles', name: 'Hoist keeper' }), one('beans', over(-9.4, -1.7), 160, 'over', { voice: 'granny', name: 'Bean Auntie' }),
  one('sees-1', over(18.4, -1.85), 158, 'up', { voice: 'tiles' }), one('sees-2', over(16.6, -1.8), 150, 'points', { voice: 'shop' }), one('sees-child', over(17.5, -1.15), 160, 'up', { child: true }), one('sees-3', over(20.4, 1.9), -30, 'up', { voice: 'porter' }),
  one('rests', over(6.2, 1.95), -22, 'rail', { voice: 'porter' }), one('tells', over(-1.2, -1.85), 80, 'tells', { voice: 'bun' }), one('hears', over(.1, -1.7), -95, 'hears', { voice: 'granny' })], rounds: [] };

// Who is at the slag heap without wanting to fight anybody: two who rake coke out of the cinders, and one who counts the ladles.
import type { People, Stands } from '../../zone/people';
import { Y } from './where';

const one = (id: string, x: number, z: number, turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => ({ id, at: { x, y: Y + .03, z }, facing: turn * Math.PI / 180, does, role: 'watcher', ...more });
export const people: People = {
  stands: [one('counts', -105.4, 157.4, -20, 'phone', { voice: 'porter', name: 'Tally Kwan' }), one('rakes', -101.4, 161.6, -60, 'over', { voice: 'granny', name: 'Coke Ma' }), one('rakes-2', -102.6, 169.4, -150, 'over', { voice: 'skewer' })],
  rounds: [],
};

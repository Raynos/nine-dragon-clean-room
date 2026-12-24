// Who is on the pot line: the man who brakes the train and never rides on it, one who counts cones with chalk, and an old woman who warms herself in the lane.
import type { People, Stands } from '../../zone/people';
import { FOOT, LANE, round, Y } from './where';

const at = ([x, z]: readonly [number, number]) => ({ x, y: Y + .03, z }), one = (id: string, where: readonly [number, number], turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => ({ id, at: at(where), facing: turn * Math.PI / 180, does, role: 'watcher', ...more });
export const people: People = {
  stands: [one('brakes', round(-44, 43.7), -46, 'hip', { voice: 'porter', name: 'Handbrake Tse' }), one('chalks', round(-15.6, 37.8), 180, 'over', { voice: 'skewer', name: 'Chalk Yim' }), one('warms', [-111.4, 81.8], 50, 'over', { voice: 'granny', name: 'Mrs. Loi' })],
  rounds: [{ id: 'coke', along: [at([-144.4, 80]), at([-139.4, 79.9]), at([-107, 79.9]), at(LANE[3]!), at(LANE[4]!), at(LANE[5]!), at(FOOT)], pace: .95, carries: 'sack', stops: [{ at: 0, secs: 7 }, { at: 6, secs: 9, does: 'hip' }] }],
};

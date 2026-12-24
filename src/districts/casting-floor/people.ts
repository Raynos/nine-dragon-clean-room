// Who works on the casting floor and wants no quarrel: two who watch the iron, and an old woman who presses the patterns into the sand.
import type { People, Stands } from '../../zone/people';
import { Y } from './where';

const at = (x: number, z: number) => ({ x, y: Y + .03, z }), one = (id: string, x: number, z: number, turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => ({ id, at: at(x, z), facing: turn * Math.PI / 180, does, role: 'watcher', ...more });
export const people: People = {
  stands: [one('presses', -134, 53.2, -90, 'over', { voice: 'granny', name: 'Sand-Hand Po' }), one('skims', -131.5, 62.3, 90, 'over', { voice: 'skewer', name: 'Slow Iron' }), one('waits', -112.4, 62.6, -100, 'hip', { voice: 'porter', name: 'Wheel Fung' })],
  rounds: [{ id: 'coke', along: [at(-122.8, 70.6), at(-126.2, 67.6), at(-133.2, 67.2), at(-133.2, 56.4)], pace: .95, carries: 'sack', stops: [{ at: 0, secs: 6 }, { at: 3, secs: 9, does: 'hip' }] }],
};

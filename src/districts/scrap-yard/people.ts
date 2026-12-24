// Who is in the scrap yard and means no harm: the dealer before his tram, two who sort, and somebody who takes the new down and the old up.
import type { People, Stands } from '../../zone/people';
import { Y } from './where';

const at = (x: number, z: number) => ({ x, y: Y + .03, z }), one = (id: string, x: number, z: number, turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => ({ id, at: at(x, z), facing: turn * Math.PI / 180, does, role: 'watcher', ...more });
export const people: People = {
  stands: [one('dealer', -123.6, 109.9, -10, 'hip', { voice: 'porter', name: 'Weigh-It Wong' }), one('copper', -119.6, 133.2, 140, 'over', { voice: 'granny', name: 'Copper Kwai' }), one('tin', -137.6, 130.6, -100, 'over', { voice: 'skewer' })],
  rounds: [{ id: 'pole', along: [at(-142.4, 101), at(-139.4, 105.6), at(-131, 111.4), at(-126.4, 111.8)], pace: .95, carries: 'pole', stops: [{ at: 0, secs: 5 }, { at: 3, secs: 9, does: 'hip' }] }],
};

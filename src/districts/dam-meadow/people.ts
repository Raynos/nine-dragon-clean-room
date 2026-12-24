// Who is in the meadow: he who owns the boat, his wife at the houses, and four who have come to look at the lights. The most important first; an id never changes once it is out. Nobody fights here.
import type { People, Stands } from '../../zone/people';
import { byBoat } from './plan';
import { BOAT, Y } from './where';

const RAD = Math.PI / 180, N = 180, at = (x: number, z: number) => ({ x, y: Y + .03, z }), /* (at the stern, where the name goes) */ [bx, bz] = byBoat(-2.95, 0);
const one = (id: string, x: number, z: number, turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => ({ id, at: at(x, z), facing: turn * RAD, does, role: 'watcher', ...more });
export const people: People = {
  stands: [
    one('boat', bx, bz, BOAT[2], 'over', { voice: 'porter', name: 'Old Kwan' }), one('paint', -119.6, -222.9, 90, 'hip', { voice: 'granny', name: 'Mrs Kwan' }), one('hangs', -117.6, -217.8, N, 'up', { voice: 'granny' }),
    one('rail-1', -100.9, -226.4, 95, 'rail', { voice: 'bun' }), one('rail-2', -100.8, -224.9, 80, 'rail', { voice: 'tiles' }), one('north', -117.6, -247, N, 'behind', { voice: 'shop' }),
  ],
  rounds: [{ id: 'evening', along: [at(-109.9, -212.6), at(-110.6, -219.6), at(-108.7, -226.8), at(-111.2, -232.6), at(-117.4, -241.6)], pace: .7, voice: 'granny', stops: [{ at: 0, secs: 8 }, { at: 4, secs: 14, does: 'behind' }] }],
};

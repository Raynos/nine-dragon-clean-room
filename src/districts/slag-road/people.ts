// Who is on the slag road: a soup cook, whoever waits for the lift, and those who carry brass to the furnace. The most important first; an id never changes once it is out.
import type { Vec } from '../../core/hook';
import type { People, Stands } from '../../zone/people';
import { WEIGHS } from './coke';
import { BENCHES, SOUP } from './plan';
import { Y } from './where';

const RAD = Math.PI / 180, S = 0, N = 180, at = (x: number, z: number): Vec => ({ x, y: Y + .03, z });
const one = (id: string, x: number, z: number, turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => ({ id, at: at(x, z), facing: turn * RAD, does, role: 'watcher', ...more });
export const people: People = {
  stands: [
    one('soup', SOUP[0], SOUP[1] - .55, S, 'sell', { role: 'vendor', voice: 'bun', name: 'Warm-Feet Lan' }), one('stoker', -152.4, 77.6, 60, 'hip', { voice: 'porter' }), one('eats', SOUP[0] - .5, SOUP[1] + 1.75, N, 'cup', { role: 'customer' }), one('eats-too', SOUP[0] + .6, SOUP[1] + 1.75, N, 'cup', { role: 'customer', voice: 'tiles' }),
    one('waits', BENCHES[0]![0], BENCHES[0]![1], N, 'phone', { role: 'sitter', seat: .46, voice: 'shop' }), one('tells', -156.4, 98.6, 60, 'tells', { voice: 'skewer' }), one('hears', -155.4, 98.9, -120, 'laughs', { voice: 'granny' }), one('weighs', WEIGHS[0], WEIGHS[1], 130, 'hip', { voice: 'tiles', name: 'Even-Weight Chu' }),
  ],
  rounds: [
    { id: 'brass', along: [at(-169.6, 96.4), at(-155, 95.4), at(-148.4, 91.6), at(-148, 79.4), at(-145.6, 76.8), at(-130, 76.8), at(-112, 76.4), at(-102, 76.2)], pace: 1, carries: 'sack', stops: [{ at: 0, secs: 8, does: 'hip' }, { at: 7, secs: 6 }] },
    { id: 'pole', along: [at(-103, 75.8), at(-124, 76.2), at(-146.2, 76.2), at(-149, 82), at(-149, 92)], pace: .95, carries: 'pole', stops: [{ at: 0, secs: 6 }, { at: 4, secs: 8 }] },
  ],
  crowd: { most: 6, phone: 3, places: [{ does: 'walks', along: [at(-166.6, 95), at(-153, 96)], many: 3 }, { does: 'walks', along: [at(-140, 76.4), at(-116, 76.6)], many: 3 }] },
};

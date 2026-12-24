// Who is on the north road behind the dam: who gives away the cold soup, those who wait for it, and who has come far enough to sit down. The most important first; an id never changes once it is out.
import type { People } from '../../zone/people';
import { folk } from '../north-road/folk';
import { M, STALL } from './where';

const { at, one, sits, way } = folk(M);
export const people: People = {
  stands: [
    one('gives', STALL, -2.4, 180, 'calls', { role: 'vendor', voice: 'granny', name: 'Auntie Sam' }), one('waits-1', STALL + 1.1, -1.2, 0, 'bowl', { role: 'customer', voice: 'tiles' }), one('waits-2', STALL + 2.4, -1, 60, 'pockets', { role: 'customer', voice: 'porter', hours: [6, 24] }), one('waits-3', STALL + 3.6, -.9, 60, 'fold', { role: 'customer', voice: 'shop', hours: [10, 2] }),
    one('porter', 15, -2.9, 180, 'hip', { voice: 'porter', name: 'Porter Hoi' }), sits('bench-1', 52.8, 3.2, 'bowl', { voice: 'skewer' }), sits('bench-2', 64.3, 3.2, 'old', { voice: 'granny', hours: [7, 23] }), one('rail', 33, 3.2, 180, 'rail', { voice: 'bun', hours: [13, 3] }),
  ],
  rounds: [
    { id: 'bowls-out', along: way(6, 80, 1.5), carries: 'pole', pace: 1.4, voice: 'porter', stops: [{ at: 0, secs: 6 }, { at: 12, secs: 6, does: 'hip' }] }, { id: 'home', along: way(82, 10, 0), carries: 'behind', pace: .8, voice: 'bun', stops: [{ at: 0, secs: 8 }, { at: 12, secs: 9, does: 'phone' }] },
  ],
  crowd: { most: 6, phone: 3, places: [{ does: 'walks', along: [at(12, .6), at(40, .6), at(74, .4)], many: 5 }] },
};

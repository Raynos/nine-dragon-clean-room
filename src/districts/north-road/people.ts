// Who is on the north road's first piece: who sells the soup hot, those who carry it over the dam and have no time, and those who eat it here. The most important first; an id never changes once it is out.
import type { People } from '../../zone/people';
import { folk } from './folk';
import { M, SOUP, STALLS } from './where';

const { at, one, sits, way } = folk(M);
export const people: People = {
  stands: [
    one('counts', 14.5, -2.9, 180, 'fold', { voice: 'granny', name: 'Auntie Bik' }), one('waits-bowl', 87.4, -2.9, 180, 'hip', { voice: 'tiles', name: 'Bowl carrier Wo' }),
    one('eats-1', SOUP + 1.3, -1.7, 0, 'bowl', { role: 'customer', voice: 'porter' }), one('eats-2', SOUP - 1.4, -1.5, 0, 'eat', { role: 'customer', voice: 'shop', hours: [6, 24] }), sits('bench-1', 45.3, 3.2, 'cup', { voice: 'skewer' }), sits('bench-2', 81.8, 3.2, 'old', { voice: 'granny', hours: [8, 23] }), sits('bench-3', 128.3, 3.2, 'phone', { voice: 'bun', hours: [12, 3] }),
    one('sells-1', STALLS[0], -2.4, 180, 'calls', { role: 'vendor', voice: 'bun', hours: [6, 24] }), one('buys-1', STALLS[0] + .9, -1.3, 0, 'haggles', { role: 'customer', voice: 'tiles', hours: [8, 22] }), one('sells-2', STALLS[1], 2.1, 0, 'hip', { role: 'vendor', voice: 'skewer', hours: [6, 24] }),
    one('rail-1', 53, 3.2, 180, 'rail', { voice: 'shop' }), one('rail-2', 97.8, 3.2, 180, 'rail', { voice: 'porter', hours: [15, 3] }), one('rests', 124.4, -2.9, 180, 'pockets', { voice: 'porter', hours: [5, 23] }),
  ],
  rounds: [
    // (two who carry the bowls, and never stand still for long)
    { id: 'bowls-out', along: way(18, 142, 1.5), carries: 'pole', pace: 1.45, voice: 'porter', stops: [{ at: 0, secs: 6 }, { at: 21, secs: 5, does: 'hip' }] }, { id: 'bowls-back', along: way(140, 24, -.9), carries: 'bag', pace: 1.35, voice: 'skewer', stops: [{ at: 0, secs: 5 }, { at: 19, secs: 7, does: 'cup' }] },
    { id: 'home', along: way(8, 104, .3), carries: 'behind', pace: .8, voice: 'bun', stops: [{ at: 0, secs: 8 }, { at: 16, secs: 9, does: 'phone' }] },
  ],
  crowd: { most: 8, phone: 4, places: [{ does: 'walks', along: [at(26, 0), at(60, .4), at(96, 0)], many: 6 }] },
};

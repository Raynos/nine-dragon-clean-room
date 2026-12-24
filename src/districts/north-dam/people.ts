// Who is on the dam: those who look for their window, who sells the soup warm, the valve keeper, and who carries the bowls on. The most important first; an id never changes once it is out.
// Round the gang's ground (50 m along) nobody of the street stands.
import type { People } from '../../zone/people';
import { folk } from '../north-road/folk';
import { M, MIDDLE, SEA, SOUP, STALLS } from './where';

const { at, one, sits, way } = folk(M);
/** along the dam, and past the valve house in the strip before it */
const past = (from: number, to: number, across: number) => { const [a, b] = [SEA[0] - 4, SEA[1] + 4], on = to > from; return [...way(from, on ? a : b, across), ...way(on ? a + 2.5 : b - 2.5, on ? b - 2.5 : a + 2.5, 2.9), ...way(on ? b : a, to, across)]; };
export const people: People = {
  stands: [
    one('keeper', MIDDLE + 6.2, 2, 180, 'behind', { voice: 'tiles', name: 'Valve keeper Mok' }), one('looks-1', MIDDLE - 7, 4.1, 180, 'points', { voice: 'granny', name: 'Mrs Tso' }), one('looks-2', MIDDLE + 9, 4.1, 180, 'shades', { voice: 'porter' }), one('looks-3', 158, 4.1, 180, 'rail', { voice: 'bun', hours: [14, 3] }),
    sits('bench-1', 98.3, 4.2, 'chats', { voice: 'bun' }), sits('bench-2', 97.7, 4.2, 'cup', { voice: 'tiles', hours: [8, 1] }), sits('bench-3', 127.3, 4.2, 'old', { voice: 'granny', hours: [7, 23] }), sits('bench-4', 180.2, 4.2, 'phone', { voice: 'shop', hours: [12, 4] }), one('sea', SEA[0] - 4, -4.1, 0, 'rail', { voice: 'skewer' }),
    one('eats-1', SOUP + 1.2, -2.5, 0, 'bowl', { role: 'customer', voice: 'porter' }), one('eats-2', SOUP - 1.3, -2.3, 0, 'cup', { role: 'customer', voice: 'shop', hours: [6, 24] }), one('sells-1', STALLS[0], -3.35, 180, 'calls', { role: 'vendor', voice: 'skewer', hours: [6, 24] }), one('buys-1', STALLS[0] + 1, -2.2, 0, 'haggles', { role: 'customer', voice: 'bun', hours: [9, 22] }),
    one('sells-2', STALLS[1], 3.35, 0, 'hip', { role: 'vendor', voice: 'tiles', hours: [6, 24] }), one('last', 203, -3.6, 180, 'pockets', { voice: 'porter', hours: [5, 23] }),
  ],
  rounds: [
    { id: 'bowls-out', along: past(80, 202, 1.6), carries: 'pole', pace: 1.45, voice: 'porter', stops: [{ at: 0, secs: 5 }, { at: 18, secs: 6, does: 'hip' }] }, { id: 'bowls-back', along: past(202, 92, .8), carries: 'bag', pace: 1.35, voice: 'skewer', stops: [{ at: 0, secs: 6 }, { at: 17, secs: 5, does: 'cup' }] },
    { id: 'to-the-window', along: way(100, 152, 3), carries: 'behind', pace: .7, voice: 'granny', stops: [{ at: 0, secs: 9 }, { at: 9, secs: 12, does: 'shades' }] },
  ],
  crowd: { most: 8, phone: 4, places: [{ does: 'walks', along: [at(146, 0), at(176, .4), at(206, 0)], many: 6 }] },
};

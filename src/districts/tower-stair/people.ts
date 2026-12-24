// Who is on the stair to the New Tower: porters who go up loaded and come down empty, women with letters, a kite maker, and whoever rests at the tea house. An id never changes once it is out.
import type { Vec } from '../../core/hook';
import type { People, Stands } from '../../zone/people';
import { HIGH, KITES, LOW, MID, RUN, TABLES, X1, from, high, levelOf } from './plan';

const at = (x: number, y: number, z: number): Vec => ({ x, y: y + 0.03, z }), S = 0, N = 180, E = 90, W = -90, tea = levelOf('tea'), kites = levelOf('kites'), RAD = Math.PI / 180;
const one = (id: string, x: number, y: number, z: number, turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => ({ id, at: at(x, y, z), facing: turn * RAD, does, role: 'watcher', ...more });
const sits = (id: string, k: number, side: 1 | -1, does: Stands['does'], more: Partial<Stands> = {}): Stands => one(id, TABLES[k]![0] + side * 0.8, tea, TABLES[k]![1] + (side < 0 ? 0.1 : 0), side > 0 ? W : E, does, { role: 'sitter', seat: 0.46, ...more });
/** up or down one side of the stair, with a point where each flight begins and ends */
const climbs = (x: number): Vec[] => [at(x, LOW, 79), ...[0, 1, 2, 3].flatMap((i) => [at(x, high(from(i)), from(i)), at(x, high(from(i) + RUN), from(i) + RUN)]), at(x, HIGH, 134)];
export const people: People = {
  stands: [
    one('kite-maker', KITES[0] + 0.85, kites, KITES[1], W, 'over', { role: 'vendor', voice: 'granny', name: 'Kite maker Pui' }), one('kite-child', 73.6, kites, 101.6, E, 'up', { voice: 'bun', child: true }), one('kite-buys', 74.9, kites, 104.8, E, 'haggles', { role: 'customer', voice: 'tiles', hours: [8, 22] }),
    /* (north of z 133 the ground is another street's, and there she took no kite) */ one('has-letter', X1 - 1, HIGH, 131.8, E, 'fold', { voice: 'granny', name: 'Woman with a letter' }), one('out-of-breath', 64.1, tea, 92.2, E, 'rail', { voice: 'porter' }),
    sits('drinks-1', 0, 1, 'cup', { voice: 'tiles' }), sits('drinks-2', 0, -1, 'chats', { voice: 'porter' }), sits('eats-1', 1, 1, 'eat', { voice: 'shop', hours: [7, 23] }), sits('drinks-3', 2, -1, 'cup', { voice: 'granny' }), sits('plays-1', 3, 1, 'chats', { voice: 'tiles', hours: [9, 24] }), sits('plays-2', 3, -1, 'old', { voice: 'porter', hours: [9, 24] }),
    one('waits-foot', 68, LOW, 77.2, W, 'phone', { voice: 'shop' }), one('points-up', 64.2, LOW, 80, S, 'point', { voice: 'bun' }), one('looks-down', 77.9, kites, 103, E, 'rail', { voice: 'skewer', hours: [6, 21] }),
  ],
  rounds: [
    { id: 'porter-up', along: climbs(MID + 1.5), pace: 0.75, carries: 'bag', stops: [{ at: 0, secs: 6 }, { at: 9, secs: 8, does: 'rail', facing: N * RAD }] },
    { id: 'letters', along: climbs(MID - 1.4), pace: 0.85, stops: [{ at: 0, secs: 4 }, { at: 9, secs: 6, does: 'up', facing: E * RAD }] },
    { id: 'tea-girl', along: [at(55.4, tea, 91.8), at(58, tea, 92.4), at(61.6, tea, 92.4), at(65, tea, 93)], pace: 0.9, stops: [{ at: 0, secs: 7 }, { at: 3, secs: 6, does: 'hip', facing: W * RAD }] },
  ],
};

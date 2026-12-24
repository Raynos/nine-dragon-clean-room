// Who works on the terraces and who sits there: pluckers between the rows, those who dry, roll and taste, guests under the sunshades. The most important first; an id never changes once it is out
// (src/zone/people.ts). On the third terrace from slice 5 on, and on the fourth from 4 on, nobody stands: there the men are who weigh the leaf.
import type { Vec } from '../../core/hook';
import type { People, Stands } from '../../zone/people';
import { FLOOR, MID, ROOMS, TABLES, deck, door, on, type Deck } from './plan';

const vec = (d: Deck, x: number, z: number, up = .03): Vec => { const [X, Y, Z] = on(d, x, z, up); return { x: X, y: Y, z: Z }; }, at = (k: number, n: number, x: number, z: number): Vec => vec(deck(k, n), x, z);
/** S looks to the open place, N at the wall, E along the terrace to the south, W to the north */ const S = 0, N = 180, E = 90, W = -90;
const put = (id: string, d: Deck, x: number, z: number, turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => ({ id, at: vec(d, x, z), facing: (d.turn + turn) * Math.PI / 180, does, role: 'watcher', ...more });
const one = (id: string, k: number, n: number, x: number, z: number, turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => put(id, deck(k, n), x, z, turn, does, more);
const PLACE: Deck = { x: MID.x, z: MID.z, turn: 0, hx: 0, hz: 0, y: FLOOR[4] }, SEAT = .47;
/** where guests sit at a table: which one, on which side (degrees) */ export const STOOLS = TABLES.flatMap((_, i) => [40, 160, 280].map((a) => ({ i, a: a + i * 25 })));
const stool = ({ i, a }: (typeof STOOLS)[number]): readonly [number, number] => { const [x, z] = TABLES[i]!, t = a * Math.PI / 180; return [x + Math.sin(t) * .95, z + Math.cos(t) * .95]; };
const sits = (id: string, n: number, does: Stands['does'], voice: Stands['voice'], hours?: Stands['hours']): Stands => { const q = STOOLS[n]!, [x, z] = stool(q); return put(id, PLACE, x, z, q.a + 180, does, { role: 'sitter', seat: SEAT, voice, ...(hours ? { hours } : {}) }); };
export const people: People = {
  stands: [
    one('plucks-1', 0, 6, .6, 2.75, S, 'over', { voice: 'granny', name: 'Mrs Yau' }), put('dries', door(ROOMS[3]!), -.4, -1.1, 90, 'fold', { voice: 'tiles', name: 'Tea dryer' }), one('waters', 0, 8, -.6, 2.6, S, 'hip', { voice: 'porter', name: 'Water man' }), put('tastes', door(ROOMS[0]!), .3, -2.72, 0, 'cup', { role: 'vendor', voice: 'shop', name: 'Tea taster' }),
    ...([[1, 'granny'], [2, 'bun'], [4, 'tiles']] as const).map(([i, voice]) => put(`room-${i}`, door(ROOMS[i]!), .3, -2.72, 0, 'sell', { role: 'vendor', voice })),
    sits('sits-1', 0, 'cup', 'granny'), sits('sits-2', 1, 'hears', 'shop'), sits('sits-3', 4, 'cup', 'porter', [9, 23]), sits('sits-4', 6, 'eat', 'bun', [8, 22]), sits('sits-5', 7, 'cup', 'tiles'), sits('sits-6', 10, 'hears', 'skewer', [10, 24]), sits('sits-7', 13, 'cup', 'granny', [6, 21]),
    one('plucks-2', 0, 2, -.4, 2.75, S, 'over', { voice: 'bun', hours: [5, 21] }), one('plucks-3', 0, 10, .4, 2.5, S, 'over', { voice: 'skewer' }), one('plucks-4', 1, 4, .3, 2.75, S, 'over', { voice: 'granny' }), one('plucks-5', 1, 7, -.5, 2.75, S, 'over', { voice: 'tiles', hours: [5, 21] }), one('plucks-6', 2, 3, .4, 2.75, S, 'over', { voice: 'bun' }), one('plucks-7', 1, 0, .2, 2.75, S, 'over', { voice: 'porter' }),
    one('talk-1', 0, 5, -1.9, 2.5, E, 'chats', { voice: 'shop' }), one('talk-2', 0, 5, -1, 2.5, W, 'talk', { voice: 'porter' }), one('looks', 0, 12, .2, 2.7, S, 'behind', { voice: 'granny' }), one('rests', 1, 9, .6, .7, S, 'pockets', { voice: 'skewer' }), one('buys', 1, 3, .4, 2.3, N, 'haggles', { role: 'customer', voice: 'bun', hours: [8, 23] }), one('buys-2', 3, 2, -.6, 1.2, S, 'cup', { voice: 'porter' }),
    put('edge-1', PLACE, -10.5, 2.4, -90, 'rail', { voice: 'shop' }), put('edge-2', PLACE, -9.9, 4.2, -90, 'behind', { voice: 'granny', hours: [15, 23] }), put('pond-1', PLACE, 4.4, -2.2, 100, 'hears', { voice: 'tiles' }),
  ],
  rounds: [
    { id: 'baskets', along: [at(0, 11, 0, 1.6), at(0, 8, 0, 2.3), at(0, 6, 0, 1.6), at(0, 4, 0, 2), at(0, 2, 0, 1.7)], pace: .8, carries: 'pole', stops: [{ at: 0, secs: 9 }, { at: 4, secs: 8 }] },
    { id: 'leaf', along: [at(1, 9, 0, 2.3), at(1, 7, 1.2, 2.5), at(1, 6, 0, 2.3), at(1, 3, 0, 2.3), at(1, 1, 0, 1.6)], pace: .85, carries: 'bag', stops: [{ at: 0, secs: 8 }, { at: 4, secs: 9 }] },
    { id: 'pots', along: [vec(PLACE, 5.4, 3.2), vec(PLACE, .2, 4.6), vec(PLACE, -4.8, 2.6), vec(PLACE, -5, -1.4), vec(PLACE, -1, -4.6)], pace: .75, carries: 'bag', stops: [{ at: 0, secs: 9 }, { at: 2, secs: 6 }, { at: 4, secs: 6 }] },
  ],
};

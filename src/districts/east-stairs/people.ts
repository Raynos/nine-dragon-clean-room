// Who is on the east stair: who washes, who eats, who plays on the landings, and one who carries a sack from landing to landing. The most important first; an id never changes once it is out.
import type { People, Stands } from '../../zone/people';
import { LEVELS, on, TO, type Level } from './where';

const RAD = Math.PI / 180, at = (level: Level, a: number, b: number) => { const [x, z] = on(level, a, b); return { x, y: LEVELS[level] + .03, z }; };
const one = (id: string, level: Level, a: number, b: number, turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => ({ id, at: at(level, a, b), facing: turn * RAD, does, role: 'watcher', ...more });
const sits = (id: string, level: Level, a: number, b: number, turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => one(id, level, a, b, turn, does, { role: 'sitter', seat: .445, ...more });
export const people: People = {
  stands: [
    one('keeps-shrine', 5, 1.5, -.5, TO.east, 'behind', { voice: 'granny', name: 'Auntie Moon' }), one('waits-for-bowls', 2, -1.6, -5.9, TO.west, 'rail', { voice: 'porter', name: 'Porter Shek' }), one('asks-1', 0, .3, -5.1, TO.east, 'over', { voice: 'granny' }), one('asks-2', 4, -1.7, -4, TO.west, 'rail', { voice: 'skewer' }), one('asks-3', 6, -1.7, 4.2, TO.west, 'behind', { voice: 'tiles' }),
    sits('washes-1', 0, -1.7, 1.7, TO.west, 'cup', { voice: 'bun' }), one('washes-2', 0, 1.3, -.5, TO.east, 'over', { voice: 'shop' }), sits('eats-1', 1, -1.7, -3.3, TO.west, 'cup', { voice: 'porter' }), sits('eats-2', 1, -1.7, 2.5, TO.west, 'tells', { voice: 'tiles' }), one('eats-3', 1, -.6, -1.7, TO.east, 'hip', { voice: 'bun' }),
    sits('plays-1', 2, -.6, -4.9, TO.south, 'points', { voice: 'tiles' }), sits('plays-2', 2, -.6, -2.4, TO.north, 'old', { voice: 'granny' }), one('plays-3', 2, -1.7, -3.6, TO.east, 'laughs', { voice: 'shop' }), sits('rests', 4, -1.7, -1.1, TO.west, 'phone', { voice: 'bun' }), one('hangs-washing', 4, .2, -3.9, TO.east, 'bag', { voice: 'granny' }), sits('looks', 5, -1.7, 1.1, TO.west, 'old', { voice: 'porter' }), sits('head', 6, -1.7, -1.3, TO.west, 'cup', { voice: 'shop' }),
  ],
  rounds: [{ id: 'sweeps', along: [at(0, -.6, -6), at(0, -.4, 0), at(0, -.4, 5)], pace: .8, stops: [{ at: 0, secs: 7 }, { at: 2, secs: 8, does: 'hip' }] }, { id: 'bowls', along: [at(1, -.8, -5.6), at(1, -.75, -.2), at(1, -.6, 5)], pace: .9, stops: [{ at: 0, secs: 6 }, { at: 2, secs: 8 }] }],
};

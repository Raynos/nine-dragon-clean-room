// Who works at the village's wheel. The most important first; an id never changes once it is out (src/zone/people.ts).
import type { Vec } from '../../core/hook';
import type { People, Stands } from '../../zone/people';
import { BENCHES, Y } from './plan';

const at = (x: number, z: number): Vec => ({ x, y: Y + .03, z }), S = 0, N = 180, E = 90, W = -90, RAD = Math.PI / 180;
const one = (id: string, x: number, z: number, turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => ({ id, at: at(x, z), facing: turn * RAD, does, role: 'watcher', dry: true, ...more });
export const people: People = {
  stands: [
    one('splices', -183.1, -92.9, N, 'fold', { voice: 'tiles', name: 'Splicer' }), one('keeps', -185.7, -89.9, W, 'over', { voice: 'porter', name: 'Wheel keeper' }), one('looks', -176.7, -88.4, E, 'rail', { voice: 'shop' }),
    { ...one('rests', BENCHES[0]![0], BENCHES[0]![1], S, 'cup', { voice: 'granny' }), role: 'sitter', seat: .46 }, { ...one('twines', BENCHES[1]![0], BENCHES[1]![1], S, 'chats', { voice: 'bun', hours: [7, 1] }), role: 'sitter', seat: .46 },
  ],
  rounds: [{ id: 'coils', along: [at(-178, -89.6), at(-182, -89), at(-184.2, -89.4), at(-187.2, -88.6), at(-189.6, -89.2)], pace: .9, carries: 'sack', stops: [{ at: 0, secs: 9, does: 'hip', facing: E * RAD }, { at: 4, secs: 7 }] }],
};

// Who is on the washers' terrace. The most important first; an id never changes once it is out (src/zone/people.ts).
import type { Vec } from '../../core/hook';
import type { People, Stands } from '../../zone/people';
import { BENCHES, Y } from './plan';

const at = (x: number, z: number): Vec => ({ x, y: Y + .03, z }), S = 0, N = 180, E = 90, W = -90, PI = Math.PI;
const one = (id: string, x: number, z: number, turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => ({ id, at: at(x, z), facing: turn * PI / 180, does, role: 'watcher', ...more });
export const people: People = {
  stands: [
    one('washer', 184, -90.8, S, 'wash', { voice: 'granny' }), one('folds', 169.2, -96.4, N, 'fold', { voice: 'bun' }), one('gardener', 164.9, -88.4, W, 'over', { voice: 'tiles' }),
    { ...one('sits', BENCHES[0]![0], BENCHES[0]![1], S, 'cup', { voice: 'porter' }), role: 'sitter', seat: .46 }, one('looks', 178.4, -86.2, S, 'rail', { voice: 'shop' }),
  ],
  rounds: [{ id: 'baskets', along: [at(178.4, -96.8), at(176, -93.6), at(174.6, -90.4), at(171, -88.6)], pace: .95, carries: 'bag', stops: [{ at: 0, secs: 7 }, { at: 3, secs: 9, does: 'hip', facing: E * PI / 180 }] }],
};

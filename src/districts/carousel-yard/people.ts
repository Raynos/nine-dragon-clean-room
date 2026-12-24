// Who is in the carousel yard: the woman who turns the crank, parents and children round the deck, and who sells sweets and pinwheels. The most important first; an id never changes once it is out
// (src/zone/people.ts). In the yard's eastern end nobody stands: there the gang is.
import type { Vec } from '../../core/hook';
import type { People, Stands } from '../../zone/people';
import { BENCHES, BOOTH, ROUND, Y } from './where';

const at = (x: number, z: number): Vec => ({ x, y: Y + .02, z }), rad = Math.PI / 180;
const one = (id: string, x: number, z: number, turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => ({ id, at: at(x, z), facing: turn * rad, does, role: 'watcher', ...more });
const bench = (id: string, k: number, along: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => { const [x, z, turn] = BENCHES[k]!, t = turn * rad; return one(id, x + Math.cos(t) * along, z - Math.sin(t) * along, turn, does, { role: 'sitter', seat: .46, ...more }); };
/** beside the deck, so many degrees round (0 is south) and so far from its edge, looking at it */
const by = (id: string, a: number, off: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => one(id, ROUND.x + Math.sin(a * rad) * (ROUND.eave + off), ROUND.z + Math.cos(a * rad) * (ROUND.eave + off), a + 180, does, more);
export const people: People = {
  stands: [
    one('keeper', BOOTH.x + Math.sin(BOOTH.turn * rad) * -.75, BOOTH.z + Math.cos(BOOTH.turn * rad) * -.75, BOOTH.turn, 'hip', { voice: 'granny', name: 'Carousel keeper' }),
    by('child-1', 8, .5, 'points', { child: true, voice: 'bun' }), by('child-2', 24, .55, 'up', { child: true, voice: 'bun' }), by('father', 16, 1.2, 'fold', { voice: 'porter' }), by('waves', -38, .6, 'wave', { voice: 'shop' }), by('child-3', 152, .5, 'up', { child: true, voice: 'bun' }), by('mother', 164, .7, 'talk', { voice: 'skewer' }), by('looks', -118, 1.1, 'hip', { voice: 'tiles' }),
    one('sweets', 44.7, -60.9, 4, 'calls', { role: 'vendor', voice: 'shop' }), one('buys', 44.4, -59, 184, 'haggles', { role: 'customer', voice: 'skewer' }), one('wheels', 36.4, -58.9, 150, 'calls', { voice: 'bun' }), one('child-4', 38.6, -58.1, 176, 'points', { child: true, voice: 'bun' }),
    bench('sits-1', 0, -.3, 'cup', { voice: 'granny' }), bench('sits-2', 0, .35, 'old', { voice: 'granny' }), bench('sits-3', 1, 0, 'eat', { voice: 'skewer' }), bench('sits-4', 3, .2, 'up', { voice: 'tiles' }), bench('sits-5', 4, -.3, 'fan', { voice: 'porter' }), bench('sits-6', 5, 0, 'chats', { voice: 'shop' }),
    one('talks-1', 14.2, -49, 90, 'talk', { voice: 'shop' }), one('talks-2', 15.4, -49, -90, 'laughs', { voice: 'porter' }),
  ],
  rounds: [
    { id: 'strolls', along: [at(10.8, -51.4), at(18, -53), at(21.9, -54.4), at(22.4, -58), at(22.4, -62)], pace: .8, stops: [{ at: 1, secs: 9, does: 'up' }, { at: 3, secs: 6, does: 'hip' }] },
    { id: 'sweeps', along: [at(20.4, -47.4), at(26, -46.4), at(33.8, -44.9), at(38.6, -48.8)], pace: .7, stops: [{ at: 0, secs: 8, does: 'over' }, { at: 2, secs: 8, does: 'over' }] },
  ],
};

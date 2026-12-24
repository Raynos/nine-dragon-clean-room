// Who is in the stone cutters' street: they cut names, carry stone, polish urns, eat on the southern square and look down. The most important first; an id never changes once it is out
// (src/zone/people.ts). South of z -97 nobody stands: there the stone thieves have their fire.
import type { Vec } from '../../core/hook';
import type { People, Stands } from '../../zone/people';
import { BENCHES } from './plan';
import { OUT, Y, rim } from './where';

const at = (x: number, z: number): Vec => ({ x, y: Y + .03, z }), S = 0, N = 180, E = 90, W = -90;
const one = (id: string, x: number, z: number, turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => ({ id, at: at(x, z), facing: turn * Math.PI / 180, does, role: 'watcher', ...more });
const rail = (id: string, z: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => one(id, rim(z) - .8, z, E, does, more);
const bench = (id: string, k: number, along: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => { const [x, z, turn] = BENCHES[k]!, t = turn * Math.PI / 180; return one(id, x + Math.cos(t) * along, z - Math.sin(t) * along, turn, does, { role: 'sitter', seat: .46, ...more }); };
export const people: People = {
  stands: [
    // of the contracts: the cutter wants his chisels back from the sharpener, and a daughter asks how her father's name is written
    one('cutter', -82.65, -102, W, 'hip', { voice: 'porter', name: 'Stone cutter' }), one('sharpener', -82.45, -154.4, E, 'fold', { voice: 'tiles', name: 'Chisel sharpener' }), one('daughter', -79.2, -148, W, 'fold', { voice: 'shop', name: 'Lau’s daughter' }), one('writer', -78.6, -126.6, W, 'talk', { voice: 'granny', name: 'Name writer' }),
    one('cuts-1', -83.45, -105.2, W, 'over', { voice: 'skewer', hours: [6, 23] }), one('cuts-2', -83.05, -143.6, W, 'over', { voice: 'porter', hours: [5, 22] }), one('polishes', -80.7, -100.3, E, 'over', { voice: 'tiles', hours: [7, 1] }), one('hoist', -73.3, -134.2, E, 'point', { voice: 'porter', hours: [6, 21] }),
    one('eats-1', -80.6, -127.2, N, 'bowl', { role: 'customer', voice: 'skewer', hours: [6, 24] }), one('buys-stone', -73.1, -126.6, S, 'hip', { role: 'customer', voice: 'shop', hours: [8, 23] }), one('sells-stone', -71.7, -126.5, W, 'haggles', { role: 'vendor', voice: 'tiles', hours: [8, 23] }), bench('rests-1', 1, .3, 'cup', { voice: 'porter', hours: [10, 2] }),
    bench('old-1', 3, 0, 'old', { voice: 'granny' }), bench('looks-out', 4, .3, 'chats', { voice: 'bun', hours: [14, 3] }), rail('rail-1', -140.2, 'rail', { voice: 'bun' }), rail('rail-2', -112, 'rail', { voice: 'shop', hours: [15, 3] }), one('mourns', -82.85, -164, N, 'fold', { voice: 'shop' }), one('mourns-2', -81.4, -163.7, N, 'listen', { voice: 'tiles' }),
    one('gallery', OUT - .85, -132.4, E, 'shades', { voice: 'skewer', hours: [6, 20] }),
  ],
  rounds: [
    { id: 'stone', along: [at(-81.7, -108), at(-81.3, -120), at(-79.6, -127.3), at(-70.8, -128.6), at(-70.8, -132.8), at(-74, -133.4), at(-79, -134.2), at(-81.3, -138.4), at(-81.3, -147)], pace: .85, carries: 'sack', stops: [{ at: 0, secs: 7 }, { at: 7, secs: 8 }] },
    { id: 'bowls', along: [at(-80.1, -125.8), at(-81.1, -116), at(-81.5, -106.4)], pace: 1, carries: 'bag', stops: [{ at: 0, secs: 9 }, { at: 2, secs: 6 }] },
    { id: 'north-walk', along: [at(-80.9, -161.6), at(-80.9, -152), at(-76, -150.6), at(-74.6, -149.4)], pace: .8, stops: [{ at: 0, secs: 8 }, { at: 3, secs: 9, does: 'shades', facing: E * Math.PI / 180 }] },
  ],
};

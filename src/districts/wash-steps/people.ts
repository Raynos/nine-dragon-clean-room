// Who is on the washers' bank: those who boil, beat and hang what the valley wears, and who waits for the ferry. The most important first; an id never changes once it is out (src/zone/people.ts).
// North of z -187 nobody stands: there the sheet thieves are at work.
import type { Vec } from '../../core/hook';
import type { People, Stands } from '../../zone/people';
import { BENCHES, bank } from './plan';
import { STAGE, TOP, TOWER, Y } from './where';

const at = (x: number, z: number, y = Y): Vec => ({ x, y, z }), S = 0, N = 180, E = 90, W = -90;
const one = (id: string, x: number, z: number, turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => ({ id, at: at(x, z), facing: turn * Math.PI / 180, does, role: 'watcher', ...more });
const bench = (id: string, k: number, along: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => { const [x, z, turn] = BENCHES[k]!, t = turn * Math.PI / 180; return one(id, x + Math.cos(t) * along, z - Math.sin(t) * along, turn, does, { role: 'sitter', seat: .46, ...more }); };
export const people: People = {
  stands: [
    // of the contracts: she boils, he brings the ash over the water, she hangs the sheets up where the wind is
    one('boils', -32.6, -175.9, E, 'over', { voice: 'granny', name: 'Copper Auntie' }), one('ferryman', STAGE.x1 - .9, STAGE.z1 - .8, S, 'hip', { voice: 'tiles', name: 'Ferryman' }), one('hangs', TOWER.x - .5, TOWER.z - .5, S, 'over', { at: at(TOWER.x - .5, TOWER.z - .5, TOP), voice: 'bun', name: 'Sheet girl' }),
    one('scrubs', -35.4, -177, W, 'over', { voice: 'granny' }), one('stirs', -32.6, -174.1, E, 'over', { voice: 'skewer', hours: [5, 20] }), one('counts', -34.4, -183.4, N, 'fold', { voice: 'shop' }), one('looks-in', bank(-151.6) + .8, -151.6, W, 'rail', { voice: 'porter', hours: [14, 24] }),
    one('buys', -31.2, -118.8, E, 'haggles', { role: 'customer', voice: 'bun', hours: [6, 22] }), one('chooses', -29.3, -162.9, E, 'haggles', { role: 'customer', voice: 'porter', hours: [8, 23] }), bench('waits', 0, .2, 'old', { voice: 'tiles' }), bench('rests', 1, -.2, 'cup', { voice: 'granny' }), bench('mends', 2, 0, 'fold', { voice: 'shop', hours: [7, 21] }),
    one('talks-1', -35.2, -134, S, 'talk', { voice: 'porter', hours: [8, 23] }), one('talks-2', -35.2, -132.6, N, 'talk', { voice: 'granny', hours: [8, 23] }),
  ],
  rounds: [
    { id: 'carries-sheets', along: [at(-34.4, -173.4), at(-35.7, -164), at(-35.4, -156.4)], pace: .95, carries: 'bag', stops: [{ at: 0, secs: 7 }, { at: 2, secs: 5, does: 'hip', facing: Math.PI }] },
    { id: 'river-walk', along: [at(-35.6, -147), at(-35.2, -138), at(-34.6, -127)], pace: .85, stops: [{ at: 0, secs: 6 }, { at: 2, secs: 8, does: 'phone' }] },
  ],
};

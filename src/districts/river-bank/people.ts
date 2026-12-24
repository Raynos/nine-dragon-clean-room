// Who is on the river's bank: an angler at the kerb, somebody who watches the water go over the edge, two who sit under a lamp, and those who carry between Riverside and the Foundry.
// The most important first; an id never changes once it is out. src/zone/open/people.ts reads it.
import type { Vec } from '../../core/hook';
import type { People } from '../../zone/people';
import { ashore, toWater } from '../riverside/fishers';
import { RACKS, STOOLS } from './landing';
import { KERB, SEATS, Y } from './plan';

const at = (x: number, z: number): Vec => ({ x, y: Y + .03, z }), RAD = Math.PI / 180, WEST = -Math.PI / 2;
/** a step in from the water, at the kerb's nth point */ const kerb = (n: number): Vec => at(KERB[n]![0] + 1.1, KERB[n]![1]);
/** a place of the landing: z, and m behind the kerb */ const by = (z: number, inland: number): Vec => { const p = ashore(z, inland); return at(p.x, p.z); };
export const people: People = {
  work: true,
  stands: [
    { id: 'angler', at: kerb(8), facing: WEST - .3, does: 'watch', role: 'watcher', voice: 'tiles' }, { id: 'fall', at: at(-70, 8.8), facing: -140 * RAD, does: 'lean', role: 'watcher', voice: 'granny' },
    { id: 'lamp-tells', at: at(...SEATS[0]!), facing: 20 * RAD, does: 'tells', role: 'sitter', seat: .42, voice: 'porter' }, { id: 'lamp-cup', at: at(...SEATS[1]!), facing: -70 * RAD, does: 'cup', role: 'sitter', seat: .42, voice: 'bun' },
    { id: 'nets', at: at(-48.6, -48.9), facing: 65 * RAD, does: 'over', role: 'watcher', voice: 'granny' }, { id: 'altar', at: at(-51.9, -10.6), facing: WEST, does: 'watch', role: 'watcher', voice: 'bun' },
    { id: 'rests', at: at(...SEATS[2]!), facing: WEST - .2, does: 'fan', role: 'sitter', seat: .42, voice: 'porter' },
    // the night fishers' landing: whoever sells, buys, mends, eats and looks on
    { id: 'fishwife', at: by(-11.9, 5.75), facing: toWater(-11.9), does: 'calls', role: 'vendor', voice: 'bun' }, { id: 'buys-fish', at: by(-12.2, 3.6), facing: toWater(-12.2) + Math.PI, does: 'haggles', role: 'customer', voice: 'shop' },
    { id: 'mends', at: by(RACKS[0][0] + .3, RACKS[0][1] - .75), facing: toWater(RACKS[0][0]) + Math.PI, does: 'up', role: 'watcher', voice: 'granny' }, { id: 'points', at: by(-19.4, 1), facing: toWater(-19.4), does: 'points', role: 'watcher', voice: 'shop' }, { id: 'looks', at: by(-18.6, 1.2), facing: toWater(-18.6) + .3, does: 'behind', role: 'watcher', voice: 'porter' },
    { id: 'stove-cup', at: by(STOOLS[0][0], STOOLS[0][1]), facing: toWater(-18) + .5, does: 'cup', role: 'sitter', seat: .42, voice: 'tiles' }, { id: 'stove-tells', at: by(STOOLS[1][0], STOOLS[1][1]), facing: toWater(-16) - .7, does: 'tells', role: 'sitter', seat: .42, voice: 'granny' },
  ],
  rounds: [
    { id: 'fish', along: [at(-44.4, -62), at(-48.6, -54), at(-52.3, -45), at(-51.7, -36), at(-52, -33.3), at(-53.6, -32.2), at(-55.5, -28), at(-54.2, -21), at(-49.9, -14)], pace: 1, carries: 'crate', stops: [{ at: 0, secs: 8 }, { at: 8, secs: 6 }] },
    { id: 'bars', along: [at(-50, 0), at(-50.6, 8), at(-49.8, 19), at(-49.2, 28), at(-51.4, 35.6), at(-55.3, 41)], pace: .9, carries: 'crate', stops: [{ at: 0, secs: 7 }, { at: 5, secs: 9, does: 'hip' }] },
    { id: 'night', along: [at(-54.6, 48), at(-53, 56), at(-52.2, 66), at(-51.6, 78), at(-48.8, 87.4), at(-46, 97)], pace: .8, lamp: true, stops: [{ at: 0, secs: 10, does: 'watch', facing: WEST }, { at: 5, secs: 8 }] },
  ],
};

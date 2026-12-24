// Who is over the white door and on the crown: bathers, a queue for the doctor in the open air, sellers of dried things under the houses, two who hang up linen, and many who only look at the city.
// The most important first; an id never changes once it is out. Nobody stands on bays 40 to 42 by the inner rail (mission 14), nor where the gangs are.
import type { Vec } from '../../core/hook';
import type { Dye } from '../../town/clothes';
import type { Does, Goes, People, Stands } from '../../zone/people';
import { H, mark, on, outOf, toCity } from './where';

/** `turn`: 0 looks in over the hollow, 180 out over the city, 90 uphill, -90 down */
const one = (id: string, bay: number, x: number, z: number, turn: number, does: Does, role: Stands['role'], more: Partial<Stands> = {}): Stands => ({ id, ...mark(bay, x, z, turn, z < IN_CROWN ? H + .03 : .03), does, role, ...more });
const IN_CROWN = -5.6, WARDS: Dye = { coat: [.3, .46, .42], trim: [.5, .52, .5], legs: [.05, .07, .07] }, ROBE: Dye = { coat: [.5, .52, .5], trim: [.16, .42, .38], legs: [.3, .32, .3] };
const rail = (id: string, bay: number, x: number, does: Does, more: Partial<Stands> = {}): Stands => one(id, bay, x, outOf(bay) + .5, 180, does, 'watcher', more);
const at = (bay: number, x: number, z: number): Vec => toCity(on(bay, x, z < IN_CROWN ? H + .03 : .03, z));
/** along the level of a bay, over the steps, on */
const climb = (from: number, to: number, z: number): Vec[] => { const out: Vec[] = []; for (let b = from; b <= to; b++) out.push(at(b, z < IN_CROWN ? -3 : -2.4, z), at(b, z < IN_CROWN ? 1.3 : -.75, z)); return out; };
const goes = (id: string, along: Vec[], pace: number, more: Partial<Goes> = {}): Goes => ({ id, along, pace, ...more });
export const people: People = {
  stands: [
    // the clinic: whoever asks, whoever is asked, and those who are next
    one('doctor', 25, .9, -7.3, 180, 'talk', 'vendor', { name: 'Roof doctor', voice: 'tiles', dye: WARDS }), one('is-asked', 25, .7, -8.95, 0, 'old', 'customer', { voice: 'granny' }), one('next-1', 25, -.75, -9.3, 60, 'behind', 'watcher', { voice: 'porter' }), one('next-2', 25, -1.7, -9.35, 90, 'pockets', 'watcher', { voice: 'shop' }), one('next-3', 25, -2.6, -9.3, 90, 'phone', 'watcher', { voice: 'bun' }), one('next-4', 24, 1.2, -9.3, 90, 'bag', 'watcher', { voice: 'porter' }),
    one('waits-1', 26, -2.6, -6.15, 180, 'chats', 'sitter', { seat: .46 }), one('waits-2', 26, -2, -6.15, 180, 'hears', 'sitter', { seat: .46, voice: 'granny' }), one('waits-3', 26, -.5, -6.15, 180, 'phone', 'sitter', { seat: .46, voice: 'bun' }),
    // the bath house
    one('towels', 17, -1.75, -2.05, 0, 'fold', 'vendor', { name: 'Towel keeper', voice: 'granny', dye: ROBE }), one('pays', 17, -1.6, -.35, 180, 'haggles', 'customer', { voice: 'porter' }), one('bathed', 16, .3, 1, 30, 'proud', 'watcher', { voice: 'porter', dye: ROBE }), one('dries', 16, -1.6, .65, 0, 'chats', 'sitter', { seat: .46, voice: 'porter' }), one('dries-too', 16, -1, .65, 0, 'hears', 'sitter', { seat: .46, voice: 'tiles' }), one('shy', 18, .1, .65, 0, 'hears', 'sitter', { seat: .46, voice: 'bun' }),
    // under the houses
    one('peel', 27, .75, -6.4, 180, 'calls', 'vendor', { voice: 'granny' }), one('peel-buys', 27, -1.2, -7.35, 0, 'haggles', 'customer', { voice: 'bun' }), one('roots', 29, .7, -6.4, 180, 'over', 'vendor', { voice: 'tiles' }), one('roots-buys', 29, -1.1, -7.35, 0, 'haggles', 'customer', { voice: 'shop' }), one('greens', 31, .7, -6.4, 180, 'calls', 'vendor', { voice: 'skewer' }), one('greens-buys', 31, -1.1, -7.35, 0, 'haggles', 'customer', { voice: 'porter' }), one('sweeps', 33, .7, -6.4, 180, 'over', 'vendor', { voice: 'granny' }),
    rail('looks-1', 28, .3, 'rail', { voice: 'bun' }), rail('looks-2', 30, -1.4, 'points', { child: true }), rail('looks-3', 30, -.7, 'rail', { voice: 'granny' }), rail('looks-4', 32, 0, 'phone', { voice: 'shop' }),
    // by the noodles, and by the linen
    one('eats-1', 35, -2.2, -11.75, 180, 'eat', 'sitter', { seat: .46, voice: 'porter' }), one('eats-2', 35, .3, -11.75, 180, 'cup', 'sitter', { seat: .46, voice: 'tiles' }), one('hangs', 36, -.6, -7, 0, 'up', 'vendor', { name: 'Linen woman', voice: 'bun', dye: WARDS }), one('folds', 39, .5, -7.1, 0, 'fold', 'vendor', { voice: 'granny', dye: WARDS }),
    rail('smokes', 40, -2.6, 'hip', { voice: 'porter' }), one('stoker', 43, .4, -7.2, -90, 'over', 'vendor', { name: 'Stoker', voice: 'porter' }), rail('top-1', 47, 1.6, 'rail', { voice: 'shop', hours: [15, 24] }), rail('top-2', 47, 2.3, 'talk', { voice: 'bun', hours: [15, 24] }), one('top-sits', 47, -1.2, -6.4, 180, 'old', 'sitter', { seat: .46, voice: 'granny' }),
  ],
  rounds: [
    goes('to-the-bath', climb(14, 22, 2.8), .95, { carries: 'bag', dry: true, stops: [{ at: 0, secs: 7 }, { at: 7, secs: 9, does: 'rail' }, { at: 17, secs: 8 }] }), goes('sheets', climb(33, 36, -9.6), .85, { carries: 'sack', stops: [{ at: 0, secs: 9 }, { at: 7, secs: 12, does: 'fold' }] }),
    goes('stroll', climb(26, 32, -9.9), .8, { stops: [{ at: 0, secs: 8 }, { at: 5, secs: 9, does: 'phone' }, { at: 13, secs: 10 }] }), goes('water', climb(40, 43, -10.6), .85, { carries: 'pole', stops: [{ at: 0, secs: 8 }, { at: 7, secs: 9 }] }),
  ],
};

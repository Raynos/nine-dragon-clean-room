// Who is in the spiral: they who sew, mend and bend in the open rooms, they who wait for it, they who carry something up or down, and the band.
import type { Vec } from '../../core/hook';
import type { Does, Goes, People, Stands } from '../../zone/people';
import { DANCE, LOFT, YARD, mark, on, toCity } from './where';

/** `turn`: 0 looks out over the hollow, 180 at the fronts, 90 uphill, -90 down */
const one = (id: string, bay: number, x: number, z: number, turn: number, does: Does, role: Stands['role'], more: Partial<Stands> = {}, y = .03): Stands => ({ id, ...mark(bay, x, z, turn, y), does, role, dry: true, ...more });
/** at a machine, on her stool */
const sews = (id: string, bay: number, seat: 0 | 1 | 2 | 3, more: Partial<Stands> = {}): Stands => one(id, bay, [-1.35, .75][seat % 2]!, seat < 2 ? -2.42 : -4.42, 0, 'over', 'sitter', { seat: .56, crowd: true, ...more });
const at = (bay: number, x: number, z: number, y = .03): Vec => toCity(on(bay, x, y, z));
/** down the street, bay after bay: along the level, over the steps */
const down = (from: number, to: number, z: number): Vec[] => { const out: Vec[] = []; for (let b = from; b >= to; b--) out.push(at(b, -.75, z), at(b, -2.6, z)); return out; };
const goes = (id: string, along: Vec[], pace: number, more: Partial<Goes> = {}): Goes => ({ id, along, pace, dry: true, ...more });
/** they come back to the yard once its gang is beaten */
export const YARD_GANG = 'ring-foot.breakers';
export const people: People = {
  stands: [
    one('is-measured', -92, -.55, -3.1, 180, 'proud', 'customer', { voice: 'porter' }), one('measures', -92, .35, -3.0, -100, 'over', 'vendor', { voice: 'shop' }), one('cuts', -97, -.7, -4.65, 0, 'over', 'vendor', { voice: 'granny', name: 'Cutter' }),
    sews('sews-1', -98, 0, { voice: 'bun' }), sews('sews-2', -98, 1), sews('sews-3', -98, 2), sews('sews-4', -99, 0, { voice: 'granny' }), sews('sews-5', -99, 3), sews('sews-6', -101, 1, { voice: 'shop' }), sews('sews-7', -101, 2), sews('sews-8', -102, 0), sews('sews-9', -102, 1, { voice: 'tiles' }),
    one('presses', -100, -.8, -3.55, 0, 'over', 'vendor', { voice: 'porter' }), one('haggles', -103, -.7, -1.5, 180, 'haggles', 'customer', { voice: 'granny' }), one('sells-bolts', -103, -.7, -3.65, 0, 'talk', 'vendor', { voice: 'tiles' }), one('chalks', LOFT, .1, 10.35, 180, 'over', 'vendor', { voice: 'shop' }), one('looks-down', LOFT, 2.2, 12.8, 0, 'rail', 'watcher', { voice: 'bun' }),
    one('radio-man', -109, -.9, -2.9, 0, 'over', 'vendor', { voice: 'tiles', name: 'Radio man' }), one('listens', -109, -1.1, -1.1, 180, 'listen', 'customer', { voice: 'granny' }), one('mends', -110, -.75, -4.4, 180, 'over', 'sitter', { seat: .56, voice: 'porter' }), one('counts-turns', -111, -2.3, 3.7, 0, 'points', 'watcher', { child: true }), one('and-his-gran', -111, -1.5, 3.95, 0, 'rail', 'watcher', { voice: 'granny' }),
    one('sings', DANCE, -2.4, 17.55, 180, 'tells', 'watcher', { voice: 'shop', name: 'Singer' }, .33), one('drums', DANCE, -2.4, 18.98, 180, 'drum', 'watcher', { voice: 'porter' }, .33), one('blows', DANCE, -3.9, 17.6, 170, 'plays', 'watcher', { voice: 'tiles' }, .33), one('blows-too', DANCE, -.9, 17.6, 190, 'plays', 'watcher', {}, .33), one('at-the-bar', DANCE, 3.9, 9.15, 180, 'cup', 'sitter', { seat: .77, voice: 'porter' }), one('laughs', DANCE, 5.7, 9.75, 200, 'laughs', 'customer', { voice: 'tiles' }), one('claps', DANCE, -5.3, 11.6, 90, 'cheer', 'watcher', { voice: 'bun' }), one('dares-not', DANCE, 5.6, 13.3, -90, 'pockets', 'watcher', { voice: 'porter', name: 'Ah Sum' }),
    one('eats', -120, -1.3, .55, 180, 'bowl', 'customer', { voice: 'porter' }), one('smokes', -123, -1.5, 3.95, 0, 'rail', 'watcher', { voice: 'tiles' }), one('bends', -127, -.9, -3.5, 0, 'over', 'vendor', { voice: 'granny', name: 'Glass bender' }), one('learns', -127, .2, -1.4, 200, 'hears', 'watcher', { child: true }), one('waits', -131, -1.3, -1.5, 90, 'bag', 'watcher', { voice: 'bun' }),
    one('back-at-it', YARD, .4, 10.6, 180, 'over', 'vendor', { voice: 'porter', beaten: [YARD_GANG, 90] }), one('thanks-him', YARD, -3.2, 10.4, -90, 'talk', 'watcher', { voice: 'shop', beaten: [YARD_GANG, 90] }),
  ],
  rounds: [
    goes('coats-down', down(-90, -97, 2.9), .95, { carries: 'sack', stops: [{ at: 0, secs: 9 }, { at: 15, secs: 10 }] }), goes('goes-home', down(-99, -108, 2.2), 1, { carries: 'bag', voice: 'bun', stops: [{ at: 0, secs: 8 }, { at: 9, secs: 8, does: 'rail' }, { at: 19, secs: 11, does: 'phone' }] }),
    goes('a-crate-up', down(-108, -116, 2.9).reverse(), .85, { carries: 'crate', stops: [{ at: 0, secs: 10 }, { at: 17, secs: 9 }] }), goes('newly-dressed', down(-113, -121, 2.3).reverse(), 1, { voice: 'shop', stops: [{ at: 0, secs: 7 }, { at: 8, secs: 7, does: 'proud' }, { at: 17, secs: 9, does: 'phone' }] }), goes('water', down(-123, -132, 2.9), .85, { carries: 'pole', stops: [{ at: 0, secs: 9 }, { at: 19, secs: 9 }] }),
  ],
};

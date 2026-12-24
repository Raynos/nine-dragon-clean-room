// Who is on the three turns: they who work in the open rooms, they who wait before them, and they who carry something up or down.
import type { Vec } from '../../core/hook';
import type { Does, Goes, People, Stands } from '../../zone/people';
import { mark, on, toCity } from './where';

/** `turn`: 0 looks out over the hollow, 180 at the fronts, 90 uphill, -90 down */
const one = (id: string, bay: number, x: number, z: number, turn: number, does: Does, role: Stands['role'], more: Partial<Stands> = {}): Stands => ({ id, ...mark(bay, x, z, turn, .03), does, role, dry: true, ...more });
const at = (bay: number, x: number, z: number): Vec => toCity(on(bay, x, .03, z));
/** down the street, bay after bay: along the level, over the steps */
const down = (from: number, to: number, z: number): Vec[] => { const out: Vec[] = []; for (let b = from; b >= to; b--) out.push(at(b, -.75, z), at(b, -2.6, z)); return out; };
const goes = (id: string, along: Vec[], pace: number, more: Partial<Goes> = {}): Goes => ({ id, along, pace, dry: true, ...more });
export const people: People = {
  stands: [
    one('stirs', -25, -.2, -2.4, -120, 'over', 'vendor', { voice: 'granny' }), one('mangles', -26, .9, -2.5, -90, 'over', 'vendor', { voice: 'porter' }), one('folds', -31, -.7, -2.95, 0, 'fold', 'vendor', { voice: 'bun' }), one('asks-for-hers', -31, -.5, -.9, 180, 'haggles', 'customer'), one('looks-down', -36, -1.6, 3.95, 0, 'rail', 'watcher'), one('stirs-too', -39, -.2, -2.4, -120, 'over', 'vendor'), one('hums', -33, -1.4, .75, 0, 'tells', 'watcher', { voice: 'granny' }),
    one('weighs', -45, -.8, -2.75, 0, 'over', 'vendor', { voice: 'tiles' }), one('buys', -45, -.8, -.95, 180, 'haggles', 'customer'), one('minds-the-pots', -47, -.8, -2.4, 0, 'over', 'vendor', { voice: 'granny' }), one('waits-for-it', -47, -.3, .7, 180, 'pockets', 'watcher', { voice: 'porter' }), one('drinks', -57, -.2, .6, 180, 'cup', 'customer'), one('boils', -57, -.8, -2.4, 0, 'over', 'vendor'), one('turns-the-trays', -58, .2, -4.7, 180, 'over', 'vendor', { voice: 'bun' }), one('counts-the-turns', -60, -2.2, 3.7, 0, 'points', 'watcher', { child: true }), one('and-his-gran', -60, -1.5, 3.95, 0, 'rail', 'watcher', { voice: 'granny' }),
    one('cuts', -71, -.35, -1.55, -110, 'over', 'vendor', { voice: 'shop' }), one('is-next', -71, -.2, .8, 180, 'phone', 'watcher', { voice: 'porter' }), one('combs-hair', -72, -.7, -3.2, 0, 'fold', 'vendor', { voice: 'granny' }), one('tries-one', -72, -.9, -1.3, 180, 'talk', 'customer'), one('cuts-too', -83, -.35, -1.55, -110, 'over', 'vendor'), one('sells-her-hair', -84, -.7, -1.2, 180, 'haggles', 'customer', { voice: 'bun' }), one('smokes', -86, -1.4, 3.9, 0, 'rail', 'watcher', { voice: 'tiles' }),
  ],
  rounds: [
    goes('sheets-up', down(-26, -31, 2.8).reverse(), .85, { carries: 'sack', stops: [{ at: 0, secs: 9 }, { at: 11, secs: 12, does: 'fold' }] }), goes('goes-home', down(-34, -43, 2.2), 1, { carries: 'bag', stops: [{ at: 0, secs: 8 }, { at: 9, secs: 8, does: 'rail' }, { at: 19, secs: 11, does: 'phone' }] }),
    goes('for-the-ward', down(-48, -56, 3).reverse(), .95, { carries: 'crate', stops: [{ at: 0, secs: 10 }, { at: 17, secs: 9 }] }), goes('newly-cut', down(-64, -70, 2.4).reverse(), 1, { voice: 'porter', stops: [{ at: 0, secs: 7 }, { at: 6, secs: 6, does: 'proud' }, { at: 13, secs: 9, does: 'phone' }] }), goes('water', down(-80, -88, 3), .85, { carries: 'pole', stops: [{ at: 0, secs: 9 }, { at: 17, secs: 9 }] }),
  ],
};

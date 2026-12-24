// Who is in the mask yard: who sits before the stage, who paints and sells, the players who wait for it to be theirs again. The most important first; an id never changes once it is out.
import type { Vec } from '../../core/hook';
import type { People, Stands } from '../../zone/people';
import { BENCHES, on, TO, Y } from './where';

const at = (x: number, z: number): Vec => ({ x, y: Y + .03, z }), RAD = Math.PI / 180;
const one = (id: string, x: number, z: number, turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => ({ id, at: at(x, z), facing: turn * RAD, does, role: 'watcher', ...more });
const row = (id: string, a: number, b: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => one(id, ...on(a, b), TO, does, more);
const bench = (id: string, k: number, along: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => { const [x, z, turn] = BENCHES[k]!, t = turn * RAD; return one(id, x + Math.cos(t) * along, z - Math.sin(t) * along, turn, does, { role: 'sitter', seat: .46, ...more }); };
export const people: People = {
  stands: [
    one('paints', 136.2, -.4, -90, 'fold', { voice: 'granny', name: 'Mask painter Lo' }), one('waits-mask', 134.6, 11.9, -120, 'behind', { voice: 'porter', name: 'Second Player Wen' }), row('knows-1', -3.6, 9.8, 'hears', { voice: 'tiles' }), one('knows-2', 135.4, -7, 90, 'tells', { voice: 'shop' }), row('knows-3', 4.3, 6.2, 'points', { voice: 'skewer' }),
    bench('front-1', 0, .3, 'old', { voice: 'granny' }), bench('front-2', 1, -.3, 'cup', { voice: 'tiles' }), bench('middle-1', 2, .2, 'laughs', { voice: 'bun' }), bench('middle-2', 3, -.3, 'points', { voice: 'porter' }), bench('middle-3', 4, .3, 'cup', { voice: 'shop' }), bench('back-1', 5, 0, 'phone', { voice: 'bun' }), bench('back-2', 6, .3, 'old', { voice: 'tiles' }),
    one('stall-1', 138, 5.6, -58, 'calls', { role: 'vendor', voice: 'porter' }), one('buys-1', 135.7, 7, 122, 'over', { role: 'customer' }), row('child-1', .2, 9.5, 'laughs', { child: true }), row('child-2', -.7, 9.7, 'points', { child: true }),
  ],
  rounds: [{ id: 'costumes', along: [at(135.7, -9), at(135.2, -2.2), at(133.8, 2)], pace: .95, carries: 'sack', stops: [{ at: 0, secs: 7 }, { at: 2, secs: 8, does: 'hip' }] }],
  crowd: { most: 8, phone: 3, places: [{ does: 'walks', along: [at(135.4, -8.6), at(134.6, 1.6)], many: 4 }, { does: 'walks', along: [at(132.8, 18), at(133.2, 12.4)], many: 2 }] },
};

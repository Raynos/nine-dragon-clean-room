// Who is on the low road's western half: two who lend lanterns, four who sell along the tower's wall, and those who walk by a borrowed light. The most important first; an id never changes once it is out.
// Round x 22, z 64 nobody stands: there the wick men wait.
import type { Vec } from '../../core/hook';
import type { People, Stands } from '../../zone/people';
import { STALLS, Y, atWall } from './where';

const at = (x: number, z: number): Vec => ({ x, y: Y + .01, z }), RAD = Math.PI / 180;
const one = (id: string, x: number, z: number, turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => ({ id, at: at(x, z), facing: turn * RAD, does, role: 'watcher', dry: true, ...more });
const keeps = (i: number) => [...atWall(STALLS[i]!, .55), STALLS[i]!] as const, buys = (i: number, aside = 0) => [...atWall(STALLS[i]! + aside, 3.6), STALLS[i]! + 180] as const;
export const people: People = {
  stands: [
    one('lends', -30.1, 54.8, 100, 'sell', { name: 'Lantern Ho', voice: 'porter', lamp: true }), one('takes-back', 95, 51, 70, 'calls', { name: 'Old Mrs Ho', voice: 'granny', lamp: true }),
    one('wicks', ...keeps(0), 'sell', { role: 'vendor', voice: 'tiles' }), one('soup', ...keeps(1), 'calls', { role: 'vendor', voice: 'skewer' }), one('boots', ...keeps(2), 'sell', { role: 'vendor', voice: 'bun' }), one('batteries', ...keeps(3), 'sell', { role: 'vendor', voice: 'shop' }),
    one('buys-1', ...buys(0), 'haggles', { role: 'customer' }), one('buys-2', ...buys(1), 'cup', { role: 'customer', lamp: true }), one('buys-3', ...buys(2, 1), 'over', { role: 'customer' }), one('borrows', -28.5, 55.8, -120, 'points', { voice: 'shop' }),
    one('tea', ...atWall(24, .45), 24, 'sell', { role: 'vendor', voice: 'granny' }), one('tells', ...atWall(24, 2.4), 204, 'tells', { voice: 'porter' }), one('gives-back', 96.6, 52.4, 230, 'over', { role: 'customer', lamp: true }), one('looks-up', -13, 61.4, 170, 'points', { child: true }),
    // the makers: she pastes the tall one, two split and fold, one takes down what is dry; and in the court beyond the narrow part somebody mends
    one('pastes-tall', -14.95, 65.4, -65, 'pastes', { role: 'vendor', voice: 'granny' }), one('folds', -16.5, 62.5, -90, 'fold', { role: 'vendor', voice: 'tiles' }), one('splits', -12.4, 69.5, 0, 'wash', { role: 'vendor', voice: 'porter' }), one('hangs-up', -8.15, 65.6, 90, 'over', { role: 'vendor', voice: 'bun' }),
    one('lights', 35.6, 47, 180, 'over', { role: 'vendor', voice: 'porter' }), one('rolls', 36.5, 49, 90, 'fold', { role: 'vendor', voice: 'granny' }), one('asks-one', 35.4, 50.6, 120, 'tells', { role: 'customer' }),
    one('mends', 65.4, 48.6, 90, 'fold', { role: 'vendor', voice: 'shop' }), one('waits-mend', 64.9, 50.3, 110, 'tells', { role: 'customer', lamp: true }), one('hangs-mended', 59.95, 47.8, -90, 'over', { role: 'vendor', voice: 'tiles' }),
  ],
  rounds: [
    { id: 'walks-home', along: [at(-38, 48.6), at(-29, 49.8), at(-20, 54.6), at(-8, 59.8), at(8, 60.6)], pace: 1, lamp: true, stops: [{ at: 0, secs: 6 }, { at: 4, secs: 9 }] },
    { id: 'pole', along: [at(102, 48.4), at(98, 55.2), at(86, 58.4), at(73, 60.8)], pace: 1, carries: 'pole', stops: [{ at: 0, secs: 7 }, { at: 3, secs: 6 }] },
  ],
  crowd: { most: 9, phone: 4, places: [{ does: 'walks', along: [at(-38, 49.4), at(-24, 52)], many: 2 }, { does: 'walks', along: [at(-12, 60.4), at(10, 61)], many: 4 }, { does: 'walks', along: [at(34, 55.2), at(64, 54.2)], many: 3 }, { does: 'walks', along: [at(82, 58.8), at(97, 56)], many: 2 }] },
};

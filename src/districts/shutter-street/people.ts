// Who is in the street of shut stalls: those who are done for the day and look at the sea, one who still sells corn, one who oils the locks. The most important first; an id never changes once
// it is out (src/zone/people.ts). Nobody stands between z 199 and 227: there the padlock men are at work.
import type { Vec } from '../../core/hook';
import type { People, Stands } from '../../zone/people';
import { BENCHES, SOUTH, Y } from './plan';

const at = (x: number, z: number): Vec => ({ x, y: Y + .03, z }), SEA = 0, HOME = 180, E = 90, W = -90;
const one = (id: string, x: number, z: number, turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => ({ id, at: at(x, z), facing: turn * Math.PI / 180, does, role: 'watcher', ...more });
/** a step from the railing */ const rail = SOUTH - .85, bench = (id: string, k: number, along: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => one(id, BENCHES[k]![0] + along, BENCHES[k]![1], SEA, does, { role: 'sitter', seat: .46, ...more });
/** one person at the hours of the day (src/zone/people.ts, name) */
const day = (name: string, voice: NonNullable<Stands['voice']>, hours: readonly (readonly [from: number, to: number, at: Stands])[]): Stands[] => hours.map(([from, to, q]) => ({ ...q, name, voice, hours: [from, to] as const }));
/** Three with a day of their own. The corn seller stands at her stall until the last have gone home, and eats on the bench. He who oils the locks goes from shutter to shutter, and sits down in the evening.
 *  The old captain is at the railing at dawn and at dusk, and in between where the sun is */
const corn = day('Corn seller', 'granny', [[7, 21, one('corn', -5.2, 171.6, E, 'calls', { role: 'vendor' })], [21, 1, bench('corn-eats', 0, -.3, 'eat')]]);
const oiler = day('Lock oiler', 'porter', [[6, 12, one('oils-north', -5, 176.4, W, 'over')], [12, 18, one('oils-middle', 7, 186.6, E, 'over')], [18, 0, bench('oiler-sits', 2, .3, 'cup')]]);
const captain = day('Old captain', 'tiles', [[4, 10, one('captain-dawn', 3.1, rail, SEA, 'rail')], [10, 16, bench('captain-noon', 1, 0, 'old')], [16, 23, one('captain-dusk', -1.2, rail, SEA, 'rail')]]);
export const people: People = {
  stands: [
    ...corn, ...oiler, ...captain,
    // the two of the contract: she waits before a shutter that isn't hers any more, and he has the box with the old keys
    one('waits', 6.9, 172.2, E, 'hip', { voice: 'bun' }), one('keys', -5, 192.4, E, 'fold', { voice: 'shop' }),
    one('buys-corn', -3.2, 171.1, W, 'haggles', { role: 'customer', voice: 'skewer', hours: [9, 21] }), one('talks', 4.4, 179.2, W, 'chats', { voice: 'bun' }), one('listens', 3.4, 179, E, 'listen', { voice: 'tiles' }),
    one('sweeps', 6.4, 233.4, HOME, 'over', { voice: 'granny', hours: [5, 20] }), one('sea-1', 5.6, rail, SEA, 'rail', { voice: 'shop' }), one('sea-2', 6.5, rail, SEA - 20, 'point', { voice: 'porter', hours: [15, 23] }),
  ],
  rounds: [
    { id: 'home', along: [at(1.6, 160), at(2.2, 168), at(1.2, 176), at(.4, 184), at(.2, 194)], pace: 1.05, carries: 'bag', stops: [{ at: 0, secs: 6 }, { at: 4, secs: 9, does: 'watch', facing: SEA }] },
    { id: 'strolls', along: [at(-1.8, 231), at(-.4, 236), at(.6, 240.6)], pace: .75, stops: [{ at: 0, secs: 8 }, { at: 2, secs: 14, does: 'watch', facing: SEA }] },
  ],
};

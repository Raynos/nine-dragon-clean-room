// Who lives on the square of an evening: buyers and sellers at the ten stalls, some who cross the big floor, two over their tea, and whoever leans on the
// galleries down the opening. From where a new player first stands the line to the temple stays free of anybody who stands. src/zone/people.ts says how it is read.
import type { Goes, People, Stands } from '../../zone/people';
import { GALLERIES } from './opening';
import { FLOOR, KIOSKS } from './plan';
import { PLACED, TREE } from './props';

const S = 0, E = 90, N = 180, W = -90, y = FLOOR + .03;
/** each stall: its middle, along its table (to the east or south), and out of it to the side where people pass: the big floor, or the opening */
const STALLS = KIOSKS.map(([x, z, turn]) => { const a = turn * Math.PI / 180, side = Math.abs(turn) === 90; return { x, z, along: side ? [0, 1] as const : [Math.abs(Math.cos(a)), Math.abs(turn) === 180 ? 0 : -Math.sin(a)] as const, out: side ? [x < 0 ? 1 : -1, 0] as const : [Math.sin(a), Math.cos(a)] as const }; });
/** `turn` in degrees: 0 looks south to the temple, 90 east */
const one = (id: string, x: number, z: number, turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => ({ id, at: { x, y, z }, facing: turn * Math.PI / 180, does, ...more });
const way = (points: readonly (readonly [number, number])[], high = y): Goes['along'] => points.map(([x, z]) => ({ x, y: high, z }));
/** behind the end of his stall, and before it: metres along its table from its middle, and turned a little */
const sells = (k: number, end: number, does: Stands['does'], voice: Stands['voice']): Stands => { const { x, z, along, out } = STALLS[k]!; return { ...one(`stall-${k}`, x + along[0] * end + out[0] * .25, z + along[1] * end + out[1] * .25, 0, does, { role: 'vendor', voice }), facing: Math.atan2(out[0], out[1]) }; };
const buys = (id: string, k: number, at: number, away: number, turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => { const { x, z, along, out } = STALLS[k]!, d = 1 + away; return { ...one(id, x + along[0] * at + out[0] * d, z + along[1] * at + out[1] * d, 0, does, { role: 'customer', ...more }), facing: Math.atan2(-out[0], -out[1]) + turn * Math.PI / 180 }; };
/** on a carp bench, so far along it from its middle, and turned a little to whoever sits beside them; and on the stone seat round the old tree, on that side of it, looking out */
const BENCHES = PLACED.filter((p) => p.name === 'carp-bench'), bench = (id: string, k: number, along: number, turn: number, does: Stands['does'], voice: Stands['voice']): Stands => { const b = BENCHES[k]!, a = b.turn * Math.PI / 180; return one(id, b.x + Math.cos(a) * along, b.z - Math.sin(a) * along, b.turn + turn, does, { role: 'sitter', seat: .46, voice }); };
const tree = (id: string, side: number, does: Stands['does'], voice: Stands['voice']): Stands => one(id, TREE.x + Math.sin(side * Math.PI / 180) * 1.35, TREE.z + Math.cos(side * Math.PI / 180) * 1.35, side, does, { role: 'sitter', seat: .48, voice });
const UP = GALLERIES[0] + .02;

export const people: People = {
  stands: [
    // the three stalls he sees first
    sells(6, -2.05, 'calls', 'shop'), buys('oranges-1', 6, -.5, .28, 0, 'over', { voice: 'granny' }),
    sells(7, 2.05, 'haggles', 'bun'), buys('greens-1', 7, .85, .5, 20, 'haggles', { voice: 'porter' }), buys('greens-2', 7, .05, .75, 50, 'listen', { voice: 'shop' }),
    sells(8, -2.05, 'sell', 'granny'), buys('fruit-1', 8, .4, .28, 0, 'over', { voice: 'skewer' }),
    // tea at the wall of the tea house
    one('tea-1', -9.85, 95.1, E, 'cup', { voice: 'porter' }), one('tea-2', -9.35, 96.15, N - 20, 'talk', { voice: 'tiles' }),
    // on the benches, two in talk and one with his bird; and in the shade of the old tree
    bench('bench-1', 0, -.44, 24, 'chats', 'bun'), bench('bench-2', 0, .44, -24, 'chats', 'tiles'), bench('bench-3', 1, .3, 0, 'cage', 'granny'), tree('tree-1', W + 12, 'fan', 'granny'),
    // down both sides of the opening
    sells(0, 2.05, 'sell', 'tiles'), buys('west-1', 0, -.3, .28, 0, 'over', { voice: 'shop', hours: [8, 24] }), sells(1, 2.05, 'calls', 'skewer'),
    sells(3, 2.05, 'calls', 'porter'), buys('east-1', 3, .3, .28, 0, 'over', { voice: 'tiles' }), sells(4, 2.05, 'sell', 'shop'), buys('east-2', 4, -.4, .55, 15, 'haggles', { voice: 'granny', hours: [8, 24] }),
    sells(9, 2.05, 'sell', 'bun'), sells(5, -2.05, 'fold', 'granny'), sells(2, -2.05, 'behind', 'porter'),
    // looking down into the opening, and one who has lit his stick before the temple
    one('looks-1', -9.75, 110.4, E, 'rail', { voice: 'bun' }), one('incense', 3.5, 128.6, 8, 'fold', { voice: 'granny' }),
    // the upper gallery
    { ...one('gallery-1', 9.95, 116.6, W, 'rail', { voice: 'shop', dry: true }), at: { x: 9.95, y: UP, z: 116.6 } }, { ...one('gallery-2', 3.2, 122.95, N, 'rail', { voice: 'granny', dry: true }), at: { x: 3.2, y: UP, z: 122.95 } },
    { ...one('gallery-3', 4.5, 123.2, N + 50, 'talk', { voice: 'tiles', dry: true }), at: { x: 4.5, y: UP, z: 123.2 } },
  ],
  rounds: [
    // over the big floor before the start, clear of the map board (4.6, 93.5) and the two benches (2.4, 97.2; -5.9, 96.8): a porter to the stair, a woman home from the stalls, a child
    { id: 'porter', along: way([[-7.6, 92.2], [-1, 91.9], [4, 91.8], [8, 91.4]]), carries: 'pole', voice: 'porter', pace: 1.05, stops: [{ at: 0, secs: 7 }, { at: 3, secs: 9 }] },
    { id: 'home', along: way([[11.4, 98.7], [4, 98.8], [-3, 98.7], [-9, 98.9]]), carries: 'bag', voice: 'granny', pace: .95, stops: [{ at: 0, secs: 8 }, { at: 3, secs: 6 }] },
    { id: 'child', along: way([[-5.6, 94.4], [1, 95.8], [6.2, 94.6], [7.8, 92.3], [-1.8, 92.7]]), round: true, child: true, pace: 2.3, stops: [{ at: 0, secs: 4 }, { at: 2, secs: 3 }] },
    // round the opening, west of the lane the pickpocket runs in (x -11.1; trouble.ts)
    { id: 'crates', along: way([[-12.45, 102.6], [-12.4, 113], [-12.45, 125.6]]), carries: 'crate', voice: 'skewer', pace: 1, stops: [{ at: 0, secs: 6 }, { at: 2, secs: 8 }] },
    { id: 'strolls', along: way([[13.4, 124.8], [13.3, 114], [13.4, 105.4]]), voice: 'tiles', pace: .9, stops: [{ at: 0, secs: 10 }, { at: 2, secs: 12, facing: Math.PI }] },
    { id: 'gallery', along: way([[10.3, 105.4], [10.3, 113.5]], UP), carries: 'bag', voice: 'bun', pace: .9, dry: true, stops: [{ at: 0, secs: 14 }, { at: 1, secs: 9 }] },
  ],
};

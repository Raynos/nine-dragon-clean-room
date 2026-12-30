// Who lives on the square of an evening: buyers and sellers at the ten stalls, some who cross the big floor, two over their tea, and whoever leans on the
// galleries down the opening. From where a new player first stands the line to the temple stays free of anybody who stands. src/zone/people.ts says how it is read.
import type { Goes, People, Stands } from '../../zone/people';
import type { Dye } from '../../town/clothes';
import { peopleOf } from '../../zone/rooms/open/inside';
import { indoors } from './indoors';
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
/** clear colours for those in the foreground: a coat, its hem darker, dark legs */
const dye = (h: number): Dye => { const c = [h >> 16, (h >> 8) & 255, h & 255].map((v) => (v / 255) ** 2.2 * .72) as [number, number, number]; return { coat: c, trim: [c[0] * .5, c[1] * .5, c[2] * .5], legs: [.045, .043, .05] }; };
/** on a carp bench, so far along it from its middle, and turned a little to whoever sits beside them; and on the stone seat round the old tree, on that side of it, looking out */
const BENCHES = PLACED.filter((p) => p.name === 'carp-bench'), bench = (id: string, k: number, along: number, turn: number, does: Stands['does'], voice: Stands['voice'], more: Partial<Stands> = {}): Stands => { const b = BENCHES[k]!, a = b.turn * Math.PI / 180; return one(id, b.x + Math.cos(a) * along, b.z - Math.sin(a) * along, b.turn + turn, does, { role: 'sitter', seat: .46, voice, ...more }); };
const tree = (id: string, side: number, does: Stands['does'], voice: Stands['voice']): Stands => one(id, TREE.x + Math.sin(side * Math.PI / 180) * 1.35, TREE.z + Math.cos(side * Math.PI / 180) * 1.35, side, does, { role: 'sitter', seat: .48, voice });
const UP = GALLERIES[0] + .02;
/** the bench on the left in the travel stop's picture */
const LEFT = BENCHES.findIndex((b) => b.x > 0);

export const people: People = {
  stands: [
    // the three stalls he sees first
    sells(6, -2.05, 'calls', 'shop'), buys('oranges-1', 6, -.5, .28, 0, 'over', { voice: 'granny' }),
    sells(7, 2.05, 'haggles', 'bun'), buys('greens-1', 7, .85, .5, 20, 'haggles', { voice: 'porter' }), buys('greens-2', 7, .05, .75, 50, 'listen', { voice: 'shop' }),
    sells(8, -2.05, 'offers', 'granny'), buys('fruit-1', 8, .4, .28, 0, 'over', { voice: 'skewer' }),
    // tea at the wall of the tea house
    one('tea-1', -9.85, 95.1, E, 'cup', { role: 'customer', voice: 'porter' }),
    // where one looks first from the travel stop: two on the bench and one who stands before them, and two at the playbills (away from the contracts' own place)
    bench('bench-1', LEFT, -.44, 24, 'chats', 'bun', { dye: dye(0xb9a98c) }), bench('bench-2', LEFT, .44, -24, 'chats', 'tiles', { dye: dye(0x415270) }), one('bench-4', .95, 96.75, 72, 'hears', { voice: 'shop', dye: dye(0x994c33) }),
    one('bill-1', -6.1, 93.8, -105, 'behind', { voice: 'tiles', dye: dye(0x415270) }), one('bill-2', -8.8, 92.6, 55, 'fold', { voice: 'shop', dye: dye(0x397365) }),
    // one with his bird on the other bench; and in the shade of the old tree
    bench('bench-3', 1 - LEFT, .3, 0, 'cage', 'granny'), tree('tree-1', W + 12, 'fan', 'granny'),
    // down both sides of the opening
    sells(0, 2.05, 'offers', 'tiles'), buys('west-1', 0, -.3, .28, 0, 'over', { voice: 'shop', hours: [8, 24] }), sells(1, 2.05, 'calls', 'skewer'),
    sells(3, 2.05, 'calls', 'porter'), buys('east-1', 3, .3, .28, 0, 'over', { voice: 'tiles' }), sells(4, 2.05, 'offers', 'shop'), buys('east-2', 4, -.4, .55, 15, 'haggles', { voice: 'granny', hours: [8, 24] }),
    sells(9, 2.05, 'sell', 'bun'), sells(5, -2.05, 'fold', 'granny'), sells(2, -2.05, 'behind', 'porter'),
    // looking down into the opening, and one who has lit his stick before the temple
    one('incense', 3.5, 128.6, 8, 'fold', { voice: 'granny' }),
    // the upper gallery and the lower
    { ...one('gallery-1', 9.95, 116.6, W, 'rail', { voice: 'shop', dry: true }), at: { x: 9.95, y: UP, z: 116.6 } },
    // Black eyes (rooms-open.ts): the doctor, and whoever waits for a patch
    ...peopleOf(indoors.find((c) => c.id === 'black-eyes')!),
  ],
  rounds: [
    // over the big floor before the start, clear of the map board (4.6, 93.5) and the two benches (2.4, 97.2; -5.9, 96.8): a porter to the stair, a woman home from the stalls, a child
    { id: 'porter', along: way([[-4.6, 91.4], [-1, 91.9], [4, 91.8], [8, 91.4]]), carries: 'pole', voice: 'porter', pace: 1.05, stops: [{ at: 0, secs: 7 }, { at: 3, secs: 9 }] },
    { id: 'child', along: way([[-5.6, 94.4], [0, 94.2], [6.2, 94.6], [7.8, 92.3], [-1.8, 92.7]]), round: true, child: true, pace: 2.3, stops: [{ at: 0, secs: 4 }, { at: 2, secs: 3 }] },
    // along the lit shops in the north-west, one behind the other and not in step: the second thing one sees from the travel stop
    ...([[0x415270, 88.95, -8.8, 'bag', 1.02], [0x397365, 88.35, -10.6, undefined, .9], [0xd1b799, 89.05, -12.4, undefined, .97], [0x994c33, 88.3, -14.4, 'sack', .85]] as const).map(([hue, z, from, carries, pace], i): Goes => ({ id: `shops-${i + 1}`, along: way([[from, z], [from - 2, z], [-17.4, z - .2]]), voice: (['tiles', 'granny', 'bun', 'porter'] as const)[i]!, pace, dye: dye(hue), ...(carries ? { carries } : {}), stops: [{ at: 0, secs: 3 + i }, { at: 2, secs: 4 + i * 2 }] })),
  ],
};

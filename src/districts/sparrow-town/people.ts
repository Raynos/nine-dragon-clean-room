// Who lives in Sparrow Town's first street: seven at supper on their beam, the two between whom the rivets fly, and those who sell, mend and wait. The
// most important first: on a phone the end of each list is left out. Data only; an id never changes once it is out.
import type { Vec } from '../../core/hook';
import type { Does, Goes, People, Stands } from '../../zone/people';
import type { Dye, RGB } from '../../town/clothes';
import { CATCH, FORGE, LEDGE, SUPPER } from './dressing';
import { NORTH, OUT, ROCK, SOUTH, spot } from './where';

const RAD = Math.PI / 180, SEAT = .42;
const at = (x: number, z: number, up = .02): Vec => { const [X, Y, Z] = spot(x, z, up); return { x: X, y: Y, z: Z }; };
const stand = (id: string, x: number, z: number, turn: number, does: Does, role: Stands['role'], more: Partial<Stands> = {}): Stands => ({ id, at: at(x, z), facing: turn * RAD, does, role, dry: true, ...more });
/** the steel gangs' work clothes: slate, brick brown and worn ochre over dark trousers */
const rgb = (h: number): RGB => [h >> 16, (h >> 8) & 255, h & 255].map((v) => (v / 255) ** 2.2) as unknown as RGB, JACKETS: readonly Dye[] = [[0x34404a, 0x282527], [0x784332, 0x34302e], [0x4a3c28, 0x3a322a]].map(([coat, trim]) => ({ coat: rgb(coat!), trim: rgb(trim!), legs: rgb(0x2c2d33) }));
/** on the beam across the drop, the first one next to the rail: they face whoever arrives */
const sits = (n: number, does: Does, lean = 0): Stands => stand(`supper-${n}`, SUPPER.x, 0, NORTH + lean, does, 'sitter', { at: at(SUPPER.x, SUPPER.from + (n - 1) * SUPPER.every, SUPPER.y - SEAT), seat: SEAT, voice: n === 1 ? 'skewer' : n % 3 === 2 ? 'porter' : 'tiles', dye: JACKETS[n % 3]! });
const looks = (id: string, x: number, does: Does, lean = 0): Stands => stand(id, x, LEDGE.z, OUT + lean, does, 'sitter', { at: at(x, LEDGE.z, LEDGE.y - SEAT), seat: SEAT });
/** one person at several hours of the day: always the same one, in the same clothes */
type Hour = readonly [id: string, x: number, z: number, turn: number, does: Does, from: number, to: number];
const day = (is: string, voice: Stands['voice'], dye: number, hours: readonly Hour[]): Stands[] => hours.map(([id, x, z, turn, does, from, to]) => stand(id, x, z, turn, does, does === 'sit' ? 'sitter' : 'watcher', { is, voice, dye: JACKETS[dye]!, hours: [from, to], ...(does === 'sit' && { seat: .45 }) }));
export const people: People = {
  stands: [
    sits(1, 'eat'), sits(2, 'chats', 14), sits(3, 'eat', -8), sits(4, 'eat'), sits(5, 'chats', -14), sits(6, 'eat', 6), sits(7, 'eat'),
    // she turns the one in the coals, he waits for it with the cone
    stand('heats', FORGE.x - .35, FORGE.z, SOUTH, 'pot', 'vendor', { at: at(FORGE.x - .35, FORGE.z, FORGE.y) }), stand('catches', CATCH.x - .3, CATCH.z, NORTH, 'up', 'vendor', { at: at(CATCH.x - .3, CATCH.z, CATCH.y) }),
    stand('trader-keeper', 10.3, -4.3, OUT, 'sell', 'vendor'), stand('noodles-keeper', 14.5, -4.3, OUT, 'pot', 'vendor'), stand('soup-buys', 15.2, -2.1, ROCK, 'bowl', 'customer'),
    stand('gives-work', 6.2, -1.7, OUT, 'tells', 'watcher'), stand('looks-out', 12.4, 1.95, OUT, 'rail', 'watcher'), 
    looks('ledge-1', 17.6, 'eat'), looks('ledge-2', 19.6, 'chats', -20), stand('talk-1', 36.4, -1.5, SOUTH, 'tells', 'watcher'), stand('talk-2', 37.5, -1.5, NORTH, 'hears', 'watcher'),
    // at the food cart; and the cutter at his plates, one who holds them, one who waits for the next (sparks.ts)
    stand('cart-cook', 30.05, -2.05, NORTH, 'pot', 'vendor', { voice: 'bun' }), stand('cart-eats', 28.0, -1.35, SOUTH, 'bowl', 'customer', { dye: JACKETS[1]! }), stand('cart-waits', 27.1, -1.6, SOUTH, 'pockets', 'customer', { dye: JACKETS[0]! }),
    stand('cuts', 37.4, 1.35, SOUTH + 20, 'fold', 'vendor', { voice: 'porter', dye: JACKETS[2]! }), stand('cut-holds', 39.05, 1.45, NORTH, 'hip', 'watcher', { voice: 'tiles', dye: JACKETS[1]! }), stand('cut-next', 33.0, -1.75, SOUTH, 'phone', 'watcher', { voice: 'porter', dye: JACKETS[0]! }),
    // three with a day. The one who mends the slings: at her bench, then over a bowl, in the evening at the rail to see the gantry's lamps, at night by the spare forge, where it is warm
    ...day('mends', 'granny', 1, [['mends', 18.3, -4.5, ROCK, 'fold', 7, 12], ['mends-noon', 13.4, -2.15, ROCK, 'bowl', 12, 14], ['mends-late', 18.3, -4.5, ROCK, 'fold', 14, 18], ['mends-evening', 23.9, 1.9, OUT, 'rail', 18, 22], ['mends-night', 20.1, -3.3, ROCK, 'fold', 22, 1]]),
    // the one who counts the kegs, every one: and at night he is where others count
    ...day('counts', 'tiles', 2, [['counts', 23.8, -3.9, ROCK, 'points', 6, 12], ['counts-noon', 8.3, 1.85, NORTH, 'eat', 12, 14], ['counts-late', 23.8, -3.9, ROCK, 'points', 14, 20], ['counts-night', 30.3, -2.5, ROCK, 'behind', 20, 3]]),
    // the one who was on the steel for thirty years: first sun on the bench, noon with those who eat, evenings at the rail, and at night where somebody still talks
    ...day('steel', 'porter', 0, [['steel-morning', 4.1, -2.1, OUT, 'sit', 5, 11], ['steel-noon', 7.1, 1.85, SOUTH, 'tells', 11, 15], ['steel-evening', 17, 1.9, OUT, 'behind', 15, 22], ['steel-night', 37, -.75, ROCK, 'hears', 22, 1]]),
    // (always there, and so are `looks-out` and `talk-1`: a contract has him ask at their three places)
    stand('old-one', 25.2, 1.9, OUT, 'behind', 'watcher'),
  ],
  rounds: [
    { id: 'kegs', along: [at(33.6, .6), at(26, .7), at(19, .6), at(9, .7)] as Goes['along'], carries: 'sack', pace: .9, dry: true, stops: [{ at: 0, secs: 8 }, { at: 3, secs: 9 }] },
    { id: 'bars', along: [at(28.6, .1), at(33, .15), at(37.8, .1)] as Goes['along'], carries: 'pole', pace: .85, dry: true, stops: [{ at: 0, secs: 6, does: 'strap' }, { at: 2, secs: 10, does: 'tells' }] },
    { id: 'planks', along: [at(5, -.6), at(16, -.7), at(28, -.6), at(37.6, -.6)] as Goes['along'], carries: 'parcel', pace: 1.05, dry: true, stops: [{ at: 0, secs: 7 }, { at: 3, secs: 11 }] },
  ],
  // before the spare forge, at the rail over the supper, on the bench at the arrival, and up and down the street: none near the strip crew or the round
  crowd: { most: 7, phone: 4, places: [
    { does: 'stands', along: [at(17.7, -2.1), at(20.4, -2.1)], facing: ROCK * RAD, many: 2 }, { does: 'stands', along: [at(19.4, 1.85), at(22.8, 1.85)], facing: OUT * RAD, many: 2 },
    /* (not past the two counters: there the lens stands behind him) */ { does: 'walks', along: [at(18, -.95), at(26.4, -.95)], many: 2 },
  ] },
};

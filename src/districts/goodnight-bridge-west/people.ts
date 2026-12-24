// Who is in the ropemakers' street: they who twist, dye and wind, and they who come up the stair for it.
import type { People, Stands } from '../../zone/people';
import { DECK, EAST, MID, SQUARE, WARD, WEST } from '../goodnight-bridge/where';
import { LEDGE, STAIR, WHEEL } from './where';

const RAD = Math.PI / 180, at = (x: number, q: number) => ({ x, y: DECK + .02, z: MID + q });
const one = (id: string, x: number, q: number, turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => ({ id, at: at(x, q), facing: turn * RAD, does, ...more });
const stair = (x: number, y: number, z: number) => ({ x, y: y + .02, z });
export const people: People = {
  stands: [
    one('turns-the-wheel', WHEEL.x + 1, WHEEL.q + .5, WEST, 'over', { role: 'vendor', voice: 'porter' }), one('counts-the-twist', WHEEL.x + 1.1, WHEEL.q - 1.3, WEST, 'tells', { role: 'watcher', voice: 'granny' }), one('winds-it-up', -143, 7.2, EAST, 'fold', { role: 'vendor' }),
    one('looks-down', -146.2, 9.35, SQUARE, 'rail', { role: 'watcher', voice: 'tiles' }), one('looks-too', -147.1, 9.4, SQUARE, 'watch', { child: true }),
    one('door-1', -123.8, -2.5, SQUARE, 'fold', { role: 'vendor' }), one('door-2', -127.4, 2.4, WARD, 'tells', { voice: 'shop' }), one('hears-it', -126.5, 2, WEST, 'watch', { voice: 'bun' }), one('dyes', -152.9, -2.45, SQUARE, 'over', { role: 'vendor', voice: 'granny' }), one('waits-for-red', -152.2, -1.5, WARD, 'watch', { child: true }), one('buys-line', -141.3, 2.9, SQUARE, 'point', { role: 'customer', voice: 'porter' }),
    { id: 'takes-it-down', at: { x: STAIR.head - 1.6, y: LEDGE + .02, z: -57.6 }, facing: 20 * RAD, does: 'watch', role: 'watcher', voice: 'porter' },
  ],
  rounds: [
    { id: 'walks-the-rope', along: [at(-113, -2.1), at(-126, -2), at(-140.5, -2)], pace: .8, stops: [{ at: 0, secs: 12, does: 'over' }, { at: 1, secs: 7, does: 'watch' }, { at: 2, secs: 12, does: 'watch' }] },
    { id: 'goes-home', along: [at(-111, 1.1), at(-128, 1.5), at(-148, .9), at(-164, 1.2)], carries: 'bag', pace: 1.05, stops: [{ at: 0, secs: 11 }, { at: 3, secs: 9, does: 'phone' }] },
    // up from the ledge and down again, with what the village has ordered
    { id: 'up-and-down', along: [stair(-178.2, LEDGE, -62.9), stair(-179.4, LEDGE, -62.9), stair(STAIR.turn, STAIR.half, -62.9), stair(-190.2, STAIR.half, -64.4), stair(-190.2, STAIR.half, -68.7), stair(STAIR.turn, STAIR.half, -68.7), stair(STAIR.head, DECK, -68.7), stair(-178.2, DECK, -68.6)], carries: 'crate', pace: .9, stops: [{ at: 0, secs: 14 }, { at: 7, secs: 14, does: 'watch' }] },
  ],
};

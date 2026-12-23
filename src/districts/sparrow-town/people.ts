// Who lives in Sparrow Town's first street: seven at supper on their beam, the two between whom the rivets fly, and those who sell, mend and wait. The
// most important first: on a phone the end of each list is left out. Data only; an id never changes once it is out.
import type { Vec } from '../../core/hook';
import type { Does, Goes, People, Stands } from '../../zone/people';
import { CATCH, FORGE, SUPPER } from './dressing';
import { NORTH, OUT, ROCK, SOUTH, spot } from './where';

const RAD = Math.PI / 180, SEAT = .42;
const at = (x: number, z: number, up = .02): Vec => { const [X, Y, Z] = spot(x, z, up); return { x: X, y: Y, z: Z }; };
const stand = (id: string, x: number, z: number, turn: number, does: Does, role: Stands['role'], more: Partial<Stands> = {}): Stands => ({ id, at: at(x, z), facing: turn * RAD, does, role, dry: true, ...more });
const sits = (id: string, x: number, does: Does, lean = 0): Stands => stand(id, x, SUPPER.z, OUT + lean, does, 'sitter', { at: at(x, SUPPER.z, SUPPER.y - SEAT), seat: SEAT });
export const people: People = {
  stands: [
    sits('supper-1', 13.4, 'eat'), sits('supper-2', 15.6, 'chats', 20), sits('supper-3', 16.6, 'eat', -15), sits('supper-4', 17.6, 'eat'), sits('supper-5', 19.6, 'chats', -20), sits('supper-6', 20.6, 'eat', 10), sits('supper-7', 22.7, 'eat'),
    // she turns the one in the coals, he waits for it with the cone
    stand('heats', FORGE.x - .35, FORGE.z, SOUTH, 'pot', 'vendor', { at: at(FORGE.x - .35, FORGE.z, FORGE.y) }), stand('catches', CATCH.x - .3, CATCH.z, NORTH, 'up', 'vendor', { at: at(CATCH.x - .3, CATCH.z, CATCH.y) }),
    stand('trader-keeper', 10.3, -4.3, OUT, 'sell', 'vendor'), stand('noodles-keeper', 14.5, -4.3, OUT, 'pot', 'vendor'), stand('soup-buys', 15.2, -2.1, ROCK, 'bowl', 'customer'),
    stand('gives-work', 6.2, -1.7, OUT, 'tells', 'watcher'), stand('looks-out', 9.6, 1.95, OUT, 'rail', 'watcher'), stand('mends', 18.3, -4.5, ROCK, 'fold', 'vendor'),
    stand('counts', 23.8, -3.9, ROCK, 'points', 'vendor'), stand('talk-1', 26.6, -1.7, SOUTH, 'tells', 'watcher'), stand('talk-2', 27.7, -1.7, NORTH, 'hears', 'watcher'), stand('old-one', 25.2, 1.9, OUT, 'behind', 'watcher'),
  ],
  rounds: [
    { id: 'kegs', along: [at(33.6, .6), at(26, .7), at(19, .6), at(9, .7)] as Goes['along'], carries: 'sack', pace: .9, dry: true, stops: [{ at: 0, secs: 8 }, { at: 3, secs: 9 }] },
    { id: 'planks', along: [at(5, -.6), at(16, -.7), at(28, -.6), at(37.6, -.6)] as Goes['along'], carries: 'parcel', pace: 1.05, dry: true, stops: [{ at: 0, secs: 7 }, { at: 3, secs: 11 }] },
  ],
};

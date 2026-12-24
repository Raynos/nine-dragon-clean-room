// What there is to do under the Night Market: a pile of clean bowls for the rope, a place on the cooks' bench, the look down the light well, and what two people have put away. Nobody fights here.
import { workOf, type Ground } from '../../zone/grounds';
import { card } from './card';
import { people } from './people';
import { BENCHES, Y } from './where';

const seat = (n: number, side: number) => { const [x, z, turn] = BENCHES[n]!, t = turn * Math.PI / 180; return { at: { x: x + side * Math.cos(t), y: Y + .02, z: z - side * Math.sin(t) }, facing: t, up: .46, word: 'Sit down' }; }, S = card.spots;
export const zone: Ground = {
  id: card.id, name: card.name, levels: [1, 3], rares: [], camps: [], spots: S, people, seats: [{ id: 'landing', ...seat(2, -.35) }],
  finds: { views: [{ id: 'well', name: 'Down to the river', on: S.view!, from: 1, to: 2.2, shows: 25, down: .1 }], hidden: [{ id: 'corner', look: 'satchel', on: S['find 1']!, holds: { pockets: 3 } }, { id: 'homes', look: 'bundle', on: S['find 2']!, holds: { pockets: 3 } }] },
  jobs: [workOf('under-market.bowls', 'It never stops', 'Bring the loader a pile of clean bowls', { kind: 'bring', take: { at: { x: -23.2, y: Y + .03, z: 109.6 }, word: 'Take the pile of bowls' }, give: { at: { x: -10.9, y: Y + .03, z: 118.3 }, word: 'Hand him the bowls' }, to: 'To the man at the endless rope' })],
};

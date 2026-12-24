// What there is to do in the ice yard: a block for the fish seller in the lane, a free place beside the ice, and what two people have put away in the cold. Nobody fights here.
import { workOf, type Ground } from '../../zone/grounds';
import { card } from './card';
import { people } from './people';
import { byDrum } from './plan';
import { BENCHES, Y } from './where';

const seat = (n: number, side: number) => { const [x, z, turn] = BENCHES[n]!, t = turn * Math.PI / 180; return { at: { x: x + side * Math.cos(t), y: Y + .02, z: z - side * Math.sin(t) }, facing: t, up: .46, word: 'Sit down' }; }, [fx, fz] = byDrum(151.6, 2);
export const zone: Ground = {
  id: card.id, name: card.name, levels: [4, 6], rares: [], camps: [], spots: card.spots, people, seats: [{ id: 'rink', ...seat(1, -.35) }, { id: 'drum side', ...seat(2, .4) }],
  finds: { views: [], hidden: [{ id: 'cold', look: 'kitbag', on: card.spots['find 1']!, holds: { pockets: 6 } }, { id: 'behind', look: 'satchel', on: card.spots['find 2']!, holds: { pockets: 6 } }] },
  jobs: [workOf('ice-yard.block', 'A block on the shoulder', 'Bring the fish seller a block of ice', { kind: 'bring', take: { at: { x: 41.2, y: Y + .03, z: 101 }, word: 'Take the block of ice' }, give: { at: { x: fx, y: Y + .03, z: fz }, word: 'Give him the ice' }, to: 'To the fish stall in the lane beside the Drum' })],
};

// What there is to do in the painters' yard: a pot of red for the sun, a free place on a bench before the rehearsal, and what somebody has put away behind the bamboo. Nobody fights here.
import { workOf, type Ground } from '../../zone/grounds';
import { card } from './card';
import { SEA } from './living-sea';
import { people } from './people';
import { BENCHES, Y } from './where';

const by = (id: string) => people.stands.find((p) => p.id === id)!.at, seat = (n: number, side: number) => { const [x, z, turn] = BENCHES[n]!, t = turn * Math.PI / 180; return { at: { x: x + side * Math.cos(t), y: Y + .02, z: z - side * Math.sin(t) }, facing: t, up: .46, word: 'Sit and watch' }; };
/** how far the contract was when it told last: the red runs only when she has just been given it */ let had = 0;
export const zone: Ground = {
  id: card.id, name: card.name, levels: [1, 3], rares: [], camps: [], spots: card.spots, people, seats: [{ id: 'yard front', ...seat(1, 0) }, { id: 'yard back', ...seat(2, .35) }],
  finds: { views: [], hidden: [{ id: 'grove', look: 'bundle', paint: 'red', on: card.spots['find 1']!, holds: { pockets: 4 } }] },
  jobs: [workOf('painters-yard.red', 'More red', 'Bring the painter a pot of red', { kind: 'bring', take: { at: /* on his counter: he himself stands too far behind it */ { x: 97.2, y: Y + .03, z: 13.2 }, word: 'Take the pot of red' }, give: { at: by('paints-sea'), word: 'Give her the red' }, to: 'To the stage, where the sun is still too pale', tells: (have) => { SEA.is?.tells(have, have === 2 && had === 1); had = have; } })],
};

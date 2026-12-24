// The lower half of the western stair as a place of its own in his save. Nobody fights here: it is a way, and nine storeys of cats (cats.ts), who all come after whoever carries the fish up to them.
import { workOf, type Ground } from '../../zone/grounds';
import { card } from './card';
import { BOWL, CATS, FISH, on } from './cats';
import { people } from './people';

const S = card.spots;
export const zone: Ground = {
  id: 'temple-stair-low', name: 'Coffin Row', levels: [7, 9], camps: [], rares: [], spots: S, people,
  jobs: [workOf('temple-stair-low.fish', 'Supper for the stair', 'Carry the fish heads up to the cats', { kind: 'bring', take: { at: on(0, FISH.u, FISH.v, .05), word: 'Take the fish heads' }, give: { at: on(2, BOWL.u + 1.35, BOWL.v - .75, .05), word: 'Fill the big bowl' }, to: 'Up the stair, to the big bowl', tells: (have) => { CATS.is?.tells(have); } })],
  finds: { views: [{ id: 'gorge', name: 'The gorge from the cats\u2019 stair', on: S.view!, from: .6, to: 2.5, shows: 110, down: .15 }], hidden: [{ id: 'chairs', look: 'bundle', on: S['find 1']!, holds: { pockets: 8 } }, { id: 'boxes', look: 'satchel', on: S['find 2']!, holds: { pockets: 8 } }] },
};

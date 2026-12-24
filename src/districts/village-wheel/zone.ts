// What there is at the village's wheel: a coil that has to go up to the splicer, the knots of the four stays to look at, the whole gorge from the lip, and two finds. No gang: whoever steps out of the
// basket gets his breath.
import { workOf, type Ground } from '../../zone/grounds';
import { card } from './card';
import { people } from './people';
import { HIGH } from './where';

const S = card.spots, by = (id: string) => people.stands.find((p) => p.id === id)!.at, at = (x: number, z: number) => ({ x, y: HIGH + .05, z });
export const zone: Ground = {
  id: card.id, name: card.name, levels: [13, 15], rares: [], camps: [], spots: S, people, quiet: [S.lift!.at],
  finds: {
    views: [{ id: 'lip', name: 'The gorge from the wheel', on: S.view!, from: -1, to: 1, shows: 90, down: .35 }],
    hidden: [{ id: 'peg', look: 'bundle', paint: 'grey', on: S['find 1']!, holds: { pockets: 12 } }, { id: 'corner', look: 'satchel', on: S['find 2']!, holds: { pockets: 9 } }],
  },
  jobs: [
    workOf('village-wheel.coil', 'Up with the rope', 'Take the coil up to the splicer', { kind: 'bring', take: { at: S.coil!.at, word: 'Take the coil' }, give: { at: by('splices'), word: 'Hand it over' }, to: 'Ride up in the basket, to the splicer at the wheel' }),
    workOf('village-wheel.knots', 'What holds the wheel', 'Look at the knots of the stays', { kind: 'find', at: [at(-188.2, -94.2), at(-188.2, -87.9), at(-181.4, -93.6)], word: 'Look at the knot', no: 'That one holds.' }),
  ],
};

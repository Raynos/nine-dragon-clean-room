// What there is on the washers' terrace: the view over the whole city, a basket nobody has fetched, and two rounds of work with the washing. No gang: whoever steps out of the cage gets his breath.
import { workOf, type Ground } from '../../zone/grounds';
import { card } from './card';
import { people } from './people';
import { HIGH } from './where';

const S = card.spots, at = (x: number, z: number) => ({ x, y: HIGH + .05, z });
export const zone: Ground = {
  id: card.id, name: card.name, levels: [16, 18], rares: [], camps: [], spots: S, people, quiet: [S.lift!.at],
  finds: { views: [{ id: 'city', name: 'The city from the washers\' terrace', on: S.view!, from: -.9, to: .9, shows: 90, down: .3 }], hidden: [{ id: 'basket', look: 'bundle', paint: 'olive', on: S['find 1']!, holds: { pockets: 12 } }] },
  jobs: [
    workOf('kite-lift.dry', 'Before the rain', 'Take the dry washing off the line', { kind: 'bring', take: { at: at(169, -93.7), word: 'Take it down' }, give: { at: at(182.2, -91.2), word: 'Put it in the tub' }, to: 'Bring it to the tub' }),
    workOf('kite-lift.whose', 'Whose shirt is it?', 'Ask whose shirt hangs there', { kind: 'find', at: ['washer', 'folds', 'gardener'].map((id) => people.stands.find((p) => p.id === id)!.at), word: 'Show the shirt', no: 'That is not one of ours.' }),
  ],
};

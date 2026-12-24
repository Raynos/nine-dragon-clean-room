// Her street as a place of its own in his save. Nobody fights here: her people don't, as long as one plays.
import { workOf, type Ground } from '../../zone/grounds';
import { card } from './card';
import { finds } from './finds';
import { people } from './people';

/** whoever stands there under that name (people.ts) */
const by = (id: string) => people.stands.find((p) => p.id === id)!.at;
export const zone: Ground = { id: card.id, name: card.name, levels: [7, 9], camps: [], rares: [], jobs: [
    workOf('riverside-street.pays', 'Who pays for the tea?', 'Ask who pays for the tea tonight', { kind: 'find', at: ['at-the-rail', 'looks-on', 'tells'].map(by), word: 'Ask who pays', no: 'Not me. I paid yesterday.' }),
  ], finds, people, spots: { ...card.spots } };

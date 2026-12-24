// The eastern end of Goodnight Bridge as a place of its own in his save. Nobody fights here: it is a way, and a view.
import { workOf, type Ground } from '../../zone/grounds';
import { card } from './card';
import { people } from './people';

/** whoever stands there under that name (people.ts) */
const by = (id: string) => people.stands.find((p) => p.id === id)!.at;
export const zone: Ground = { id: card.id, name: card.name, levels: [19, 20], camps: [], rares: [], jobs: [
    workOf('goodnight-bridge-end.tea', 'She forgets to drink', 'Bring her tea while it is hot', { kind: 'bring', take: { at: by('pours-tea'), word: 'Take the tea' }, give: { at: by('paints-lanterns'), word: 'Put it down beside her' }, to: 'To the table with the lanterns', secs: 40 }),
  ], people, spots: { ...card.spots } };

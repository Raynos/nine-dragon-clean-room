// The east of Goodnight Bridge as a place of its own in his save. Nobody fights here: the bridge's gangs are in the hall and in the west.
import { workOf, type Ground } from '../../zone/grounds';
import { card } from './card';
import { people } from './people';

/** whoever stands there under that name (people.ts) */
const by = (id: string) => people.stands.find((p) => p.id === id)!.at;
export const zone: Ground = { id: card.id, name: card.name, levels: [19, 20], camps: [], rares: [], jobs: [
    workOf('goodnight-bridge-east.hat', 'A hat for the general', 'Bring him the mended hat', { kind: 'bring', take: { at: by('sews'), word: 'Take the mended hat' }, give: { at: by('rehearses'), word: 'Give him his hat' }, to: 'To the rehearsal on the step' }),
  ], people, spots: { ...card.spots } };

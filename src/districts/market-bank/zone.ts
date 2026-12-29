// The bank at the wall stair as a place of its own in his save. Nobody fights here: it is a way, and those who stand on it have small things for him to do.
import { workOf, type Ground } from '../../zone/grounds';
import { EEL, prepare } from '../../zone/neighbourhood/drowned-market/eel';
import { people } from './people';

/** whoever stands there under that name (people.ts) */
const by = (id: string) => people.stands.find((p) => p.id === id)!.at;
export const zone: Ground = { id: 'market-bank', name: 'Drowned Market', levels: [4, 6], camps: [], rares: [], jobs: [
    workOf(EEL, 'One eel got away', 'Ask whose eel this is', { kind: 'find', prepare, at: ['nets', 'rests', 'rests-too'].map(by), word: 'Show the eel', no: 'Too small to be mine.' }),
  ], spots: {} };

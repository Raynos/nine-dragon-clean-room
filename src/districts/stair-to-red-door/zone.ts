// The stair between Station Road and Red Door as a place of its own in his save. Nobody fights here: it is a way, and those who stand on it have small things for him to do.
import { workOf, type Ground } from '../../zone/grounds';
import { people } from './people';

/** whoever stands there under that name (people.ts) */
const by = (id: string) => people.stands.find((p) => p.id === id)!.at;
export const zone: Ground = { id: 'stair-to-red-door', name: 'Station Road', levels: [1, 3], camps: [], rares: [], jobs: [
    workOf('stair-to-red-door.tea', 'Tea, half way up', 'Bring the porter his tea', { kind: 'bring', take: { at: by('at-her-stove'), word: 'Take the hot tea' }, give: { at: by('rests-half-way'), word: 'Hand him the tea' }, to: 'Up the stair while it is hot', secs: 90 }),
    workOf('stair-to-red-door.umbrella', 'Whose umbrella?', 'Ask who left an umbrella here', { kind: 'find', at: ['foot-bench', 'ledge-bench', 'shops-1'].map(by), word: 'Show the umbrella', no: 'Not mine.' }),
  ], spots: {} };

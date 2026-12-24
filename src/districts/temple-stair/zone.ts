// The stair from Coffin Row's bridge up to the ledge at 180 as a place of its own in his save. Nobody fights here: it is a way, and those who stand on it have small things for him to do.
import { workOf, type Ground } from '../../zone/grounds';
import { people } from './people';

/** whoever stands there under that name (people.ts) */
const by = (id: string) => people.stands.find((p) => p.id === id)!.at;
export const zone: Ground = { id: 'temple-stair', name: 'Coffin Row', levels: [7, 9], camps: [], rares: [], jobs: [
    workOf('temple-stair.oranges', 'Oranges for the ledge', 'Bring her oranges up the stair', { kind: 'bring', take: { at: by('bridge-head'), word: 'Take the oranges' }, give: { at: by('ledge-out'), word: 'Give her the oranges' }, to: 'Up the stair, to the ledge' }),
  ], spots: {} };

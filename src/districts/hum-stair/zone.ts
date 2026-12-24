// The way from Station Road down to Hum Street as a place of its own in his save. Nobody fights here: it is a way, and those who stand on it have small things for him to do.
import { workOf, type Ground } from '../../zone/grounds';
import { people } from './people';

/** whoever stands there under that name (people.ts) */
const by = (id: string) => people.stands.find((p) => p.id === id)!.at;
export const zone: Ground = { id: 'hum-stair', name: 'Station Road', levels: [1, 3], camps: [], rares: [], jobs: [
    workOf('hum-stair.shawl', 'A draught on the stair', 'Bring her the shawl she left', { kind: 'bring', take: { at: by('bench-1'), word: 'Take the shawl' }, give: { at: by('stair-foot'), word: 'Give her the shawl' }, to: 'To the foot of the stair' }),
  ], spots: {} };

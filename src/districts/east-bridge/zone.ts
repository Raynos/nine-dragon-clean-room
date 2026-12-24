// The high bridge as a place of its own in his save. Nobody fights here: it is a way, and those who stand on it have small things for him to do.
import { workOf, type Ground } from '../../zone/grounds';
import { people } from './people';

/** whoever stands there under that name (people.ts) */
const by = (id: string) => people.stands.find((p) => p.id === id)!.at;
export const zone: Ground = { id: 'east-bridge', name: 'The Four Towers', levels: [16, 18], camps: [], rares: [], jobs: [
    workOf('east-bridge.kite', 'One kite too few', 'Bring the child the kite he swept up', { kind: 'bring', take: { at: by('sweeps'), word: 'Take the kite' }, give: { at: by('counts-kites'), word: 'Give the child the kite' }, to: 'To the child in the middle' }),
    workOf('east-bridge.glasses', 'Somebody sees nothing', 'Ask whose glasses these are', { kind: 'find', at: ['bench-west', 'cup', 'rail-south'].map(by), word: 'Show the glasses', no: 'I see very well.' }),
  ], spots: {} };

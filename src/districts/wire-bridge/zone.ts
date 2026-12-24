// The wire bridge as a place of its own in his save. Nobody fights here: it is a way, and those who stand on it have small things for him to do.
import { workOf, type Ground } from '../../zone/grounds';
import { people } from './people';

/** whoever stands there under that name (people.ts) */
const by = (id: string) => people.stands.find((p) => p.id === id)!.at;
export const zone: Ground = { id: 'wire-bridge', name: 'Hum Street', levels: [4, 6], camps: [], rares: [], jobs: [
    workOf('wire-bridge.fuse', 'One lamp is dark', 'Bring the fuse to who waits for it', { kind: 'bring', take: { at: by('electrician'), word: 'Take the fuse' }, give: { at: by('at-the-corner'), word: 'Hand over the fuse' }, to: 'Back over the bridge, to the corner' }),
  ], spots: {} };

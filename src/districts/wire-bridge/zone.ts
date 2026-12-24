// The wire bridge as a place of its own in his save. Nobody fights here: it is a way, and those who stand on it have small things for him to do.
import { workOf, type Ground } from '../../zone/grounds';
import { BULBS } from './bulbs';
import { people } from './people';

/** whoever stands there under that name (people.ts) */
const by = (id: string) => people.stands.find((p) => p.id === id)!.at;
/** how far the contract was when it told last: they catch one after the other only when he has just been given the fuse */ let had = 0;
export const zone: Ground = { id: 'wire-bridge', name: 'Hum Street', levels: [4, 6], camps: [], rares: [], jobs: [
    workOf('wire-bridge.fuse', 'One lamp is dark', 'Bring the fuse to who waits for it', { kind: 'bring', take: { at: by('electrician'), word: 'Take the fuse' }, give: { at: by('at-the-corner'), word: 'Hand over the fuse' }, to: 'Back over the bridge, to the corner', tells: (have) => { BULBS.is?.tells(have, have === 2 && had === 1); had = have; } }),
  ], spots: {} };

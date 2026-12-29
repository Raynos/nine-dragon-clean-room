// City only. Keep the centre aisle and Mrs Fong's story positions free.
import type { People } from '../../zone/people';
import { BOATMAN, MENDER } from '../../zone/neighbourhood/night-market/workers';

const at = (x: number, z: number) => ({ x, y: 226.03, z });
export const people: People = {
  stands: [
    { ...MENDER, id: 'kit-fits', at: at(-15.32, 90.48), facing: .4, hours: [11, 16], does: 'fold' },
  ],
  rounds: [
    { ...MENDER, id: 'kit-returns', hours: [16, 23], pace: .98, carries: 'parcel',
      along: [at(-15.48, 90.61), at(-15.58, 94.38), at(-14.87, 97.67), at(-14.84, 100.02)],
      stops: [{ at: 0, secs: 11, does: 'fold', facing: 0 }, { at: 2, secs: 4, does: 'chats', facing: 1.5 }, { at: 3, secs: 8, does: 'haggles' }] },
    { ...BOATMAN, id: 'kin-returns', hours: [18, 21], pace: 1.1, carries: 'bag',
      along: [at(17.68, 99.36), at(22.5, 99.38), at(26.64, 99.46)],
      stops: [{ at: 0, secs: 7, does: 'calls' }, { at: 2, secs: 11, does: 'watch' }] },
  ],
};

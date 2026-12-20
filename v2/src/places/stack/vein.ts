// Dragon Vein. The Works sight breaks are real solid pipe packs. Keep
// these clear of the outside stair and the plume at the gallery opening.
import { SQUARE_Y as F } from '../../ground/atlas';
import type { Build } from '../build';

export const RISERS = [[-27.5, 29], [-34.5, 36]] as const;

export function vein(b: Build) {
  for (const [x, z] of RISERS) {
    const y = F - 44;
    b.box('metal', [x - .8, x + .8], [y, y + 3.4], [z - .8, z + .8], { ghost: true });
    for (const u of [-.386, .386]) for (const v of [-.386, .386]) {
      b.drum(u === v ? 'red' : 'metal', x + u, [y, y + 3.35], z + v, .383, { soft: true });
    }
    for (const h of [.036, .77, 2.732, 3.284]) b.box('metal', [x - .807, x + .807], [y + h, y + h + .113], [z - .807, z + .807], { soft: true });
  }
  b.hook('vein-riser', [-22.263, F - 34.732, 43.2], [-20.639, F - 35, 43.2]);
  b.hook('vein-return', [22, F - 34.744, 56.319], [22, F - 35, 54.555]);
}

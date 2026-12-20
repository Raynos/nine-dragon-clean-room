// Dragon Vein. The Works sight breaks are real solid pipe packs. Keep
// these clear of the outside stair and the plume at the gallery opening.
import { SQUARE_Y as F } from '../../ground/atlas';
import { HEAT, PRESSURE } from './heat';
import type { Build } from '../build';

export const RISERS = [[-27.5, 29], [-34.5, 36]] as const;

export const HEAT_GEAR = [
  ...HEAT.valves.map(({ at }, i) => ({ at, dz: i === 1 ? 1.261 : -1.124 })),
  { at: HEAT.close, dz: 1.059 }, { at: HEAT.latch, dz: .96 },
  { at: PRESSURE.routes[0].wheel, dz: -1.352 }, { at: PRESSURE.routes[1].wheel, dz: 1.298 },
  ...PRESSURE.routes.flatMap(r => [r.supply, r.district].map(at => ({ at, dz: -1.12 }))),
];

function heatWorks(b: Build) {
  // The two operating gates are the chapter's. The walls stop the
  // player entering from the side until the valve puzzle is resolved.
  const [a,c] = HEAT.gates;
  b.box('metal', [a.x,c.x], [a.y,a.y + 2.316], [17.702,17.95]);
  b.box('metal', [a.x,c.x], [a.y + 2.05,a.y + 2.318], [17.893,20]);
  for (const {at:{x,y,z},dz} of HEAT_GEAR) {
    b.box('metal', [x - .37, x + .37], [y, y + 1.858], [z + dz - .281, z + dz + .281], { ghost: true });
  }
}

export function vein(b: Build) {
  heatWorks(b);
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

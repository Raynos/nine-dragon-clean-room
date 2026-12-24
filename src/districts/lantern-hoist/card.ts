// D11, The Foundry: the bridge at the top of the round tower, and the hoist from its end up to the Lantern Terrace. (The ten lines of the tower are in ../round-tower.) What is true only here: whoever climbed up
// from the fire at 64 m steps out of the cage among the lanterns at 250 m, and sees all of it below him.
import type { Mark } from '../../../pages/one/types';
import type { Box, Card } from '../../zone/city/district';
import { BRIDGE, FOOT, GAP, HEAD, over, SILL, STANDS, TOP, Y } from './where';

const spot = (x: number, z: number, facing: number, y: number = Y): Mark => ({ at: { x, y: y + .05, z }, facing: facing * Math.PI / 180 }), box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): Box => ({ min: { x: x0, y: y0, z: z0 }, max: { x: x1, y: y1, z: z1 } });
const on = (x: number, z: number, facing: number): Mark => { const [a, c] = over(x, z); return spot(a, c, facing); }, [ax, az] = over(BRIDGE.from, 0), MID = (GAP[0] + GAP[1]) / 2;
export const card: Card = {
  ...(STANDS ? { open: true as const } : {}), id: 'lantern-hoist', partOf: 'foundry', number: 11, name: 'The Foundry', stops: {},
  // (no higher than the bridge: with the cage's whole line in it, it claimed the street over the bridge at 250 m, and between the square and West Market the arrow turned back)
  box: box(-95.5, -43, 158, 171, 130, 162), floor: [[-95.5, 131.5], [-52, 147], [-43.5, 150.5], [-47, 161], [-55, 159], [-97, 139]],
  walk: [box(-95.5, -43, 162, 171, 130, 162), /* the cage, all the way, and the boards above */ box(HEAD.x - 2, HEAD.x + 2, Y - 1, TOP + 5, HEAD.z - 2, HEAD.z + 2), box(SILL.x0 - .2, SILL.x1, TOP - 1, TOP + 5, GAP[0] - .2, GAP[1] + .2)],
  // the shed and the barrels painted on the platform, where the cage comes down
  unpainted: [box(-54, -44.6, Y + .1, Y + 5, 150.4, 160)],
  joins: [{ at: { x: ax, y: Y, z: az }, to: 'round-tower' }, { at: { x: SILL.x1 - .2, y: TOP, z: MID }, to: 'lantern-terrace' }], rides: [[{ ...HEAD }, { ...FOOT }]],
  spots: {
    /** where he gets up after he was beaten */ rise: on(23.4, -1.6, 68), lift: spot(FOOT.x - 3, FOOT.z, 90), look: on(-2, 1.7, -22), sill: spot(SILL.x0 + 4, MID, -90, TOP), 'find 1': on(30.2, -2, -60),
  },
};

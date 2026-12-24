// The wheel makers' street, 400 m up behind the tower with the last roof: here they build and mend the wheels of Engine Row. A street at the edge, a yard under the tower's belly, a lane behind the
// houses and a square at its end make one round; under all of it, behind the sheds, runs the lower walk. What is made out of the kit's list (../quarter.ts); the houses are in rooms.ts.
import type { V3 } from '../../look/parts/shape';
import type { Trade } from '../../look/doors/fronts';
import type { Front } from '../../look/street/plan';
import { at, type Quarter } from '../quarter';
import { GAP, LOW, PLANKS, RIM, SHEDS, Y, YARD } from './where';

const shed = (i: number, sells: readonly Trade[] | null, doorAt: number): Front => { const s = SHEDS[i]!; return { id: `shed ${i}`, left: [s.x + .05, s.z1], right: [s.x + .05, s.z0], foot: [LOW, LOW], top: 401.6, deep: 2.6, walked: true, ground: sells ? 'shops' : 'homes', ...(sells && { sells }), doors: [{ id: `shed door ${i}`, at: doorAt, y: LOW, wide: 1.1, high: 2.3, open: false }] }; };
/** From the back of the shed on the great wheel's planks (one comes in beside it, 1.9 m wide) up the street to the yard, and from the street's middle down the city's own stair, two flights round a landing, to the lower walk's north end and along it */
const way: Quarter['plan']['way'] = ([[-186.4, Y, -96.3, 1], [-186.8, Y, -100, 2.6], [-186.4, Y, -112, 3], [-184.4, Y, -119, 3], [-184.4, Y, -130, 3], [-184.4, Y, -123.9, 1.6], [-179, Y, -123.9, 1.1, 11], [-179, 398, -129.5, 1.1], [-177.5, 398, -129.5, 1.1, 11], [-177.6, LOW, -123.9, 1.6], [-177.2, LOW, -122, 1.8], [-177.4, LOW, -96, 1.8]] as const)
  .map(([x, y, z, free, steps]) => ({ at: [x, y, z] as V3, free, ...(steps && { steps }) }));
export const BENCHES: Quarter['benches'] = [[-188.6, -124.6, 90], [-190.1, -104.1, 90], [-203.8, -119, 90], [-201.4, -112.4, -90]];
export const QUARTER: Quarter = {
  plan: { id: 'wheel-makers', seed: 2311, bare: true, way, yard: 2.6, fronts: [shed(0, null, 1), shed(1, ['hardware'], 5.6), shed(2, null, 4.8)] }, y: Y,
  ground: [[at(-187), at(-181.3), -131, YARD.z], [at(YARD.x0), at(-181.3), YARD.z, -116.2], [at(-206.7), at(-182.7), -116.2, -107.7], [at(-207.5), at(-183.1), -107.7, -97.1], [at(-208.3), at(PLANKS), -97.1, -88.4], [at(PLANKS), at(-184.2), -97.1, GAP.z], [at(-210.9), at(-208.3), -95.1, -88.4], [at(-196.5), at(-191.5), -88.4, -84.8]],
  // the edge over the lower walk; the yard's north and its corner; the square's south
  rails: [...RIM.map(([x, z0, z1]) => [x, z0, x, z1] as const), [YARD.x0, -120.5, YARD.x0, YARD.z], [YARD.x0, YARD.z, YARD.x1, YARD.z], [-202.8, -88.4, -210.8, -88.4], [-184.2, -95.3, -183.6, -95.3]],
  ends: [], lamps: [[-181.9, -128.4, -90], [-181.9, -118, -90], [-184.4, -98, -90], [-206.3, -122.4, 90], [-206, -89.2, 180], [-192.2, -89.4, 180], [-201.2, -104.2, -90]],
  lines: [[-189.4, -116.4, -182.7, -116.4, 5], [-189.4, -106, -183.2, -106, 4.4], [-190.6, -96, -184, -96, 4.8], [-206.7, -106.4, -199.9, -106.4, 3.7], [-207.5, -96.4, -202.1, -96.4, 3.8], [-206.6, -122, -190, -119, 5.4]],
  goods: [
    ['stall', -204.4, -125.6, 0, 21], ['stall', -200.6, -118.2, 180, 34], ['cart', -190, -125.8, 100, 9], ['crates', -189.9, -118.3, 180, 12], ['crates', -205.9, -119, 90, 15], ['gas', -189.2, -117.6, 90, 6], ['basket', -198.4, -118, 0, 16], ['carton', -197.4, -118, 20, 7],
    ['pot', -188.9, -112.8, 0, 61], ['pot', -188.9, -109.4, 0, 66], ['crates', -190.1, -99.2, 90, 20], ['pot', -190.2, -95.9, 0, 70], ['pot', -199.4, -104.6, 0, 74], ['crates', -200.6, -108.6, -90, 23], ['pot', -206.2, -112.6, 0, 79], ['gas', -207, -99.7, 90, 8], ['crates', -207.4, -93.8, 90, 27], ['pot', -208.4, -89.2, 0, 83], ['carton', -199.6, -93.9, 10, 11],
  ],
  benches: BENCHES,
  things: [['porters-board', -188.9, -119.8, 90], ['rope-coils', -203, -109.4, 90], ['rope-coils', -205.8, -106.2, 80], ['jute-sack', -200.8, -110, -90], ['hamper', -191.6, -118.1, 180], ['loading-basket', -194.6, -93.6, 0], ['back-basket', -202.8, -100.6, -90]],
};

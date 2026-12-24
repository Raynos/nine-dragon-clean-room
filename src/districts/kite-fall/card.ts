// D18, Kite Roofs: where the cut kites come down, 65 m under the roofs they were flown from. (The ten lines of the district are in ../kite-roofs.)
// What is true only here: all evening a kite comes down every few seconds, somebody mends it, and from the far end of the long bridge it is let go again.
import type { Mark } from '../../../pages/one/types';
import type { Card } from '../../zone/city/district';
import { BRIDGE, OUT, PLATFORM, STANDS, Y, span } from './where';

const RAD = Math.PI / 180, spot = (x: number, z: number, facing: number, y: number = Y): Mark => ({ at: { x, y: y + .05, z }, facing: facing * RAD }), out = (s: number, q: number, facing: number): Mark => { const [x, z] = span(s, q); return spot(x, z, facing, BRIDGE); };
export const card: Card = {
  ...(STANDS ? { open: true as const } : {}), id: 'kite-fall', partOf: 'kite-roofs', number: 18, name: 'Kite Roofs', stops: {},
  box: { min: { x: 167.4, y: Y - 1.6, z: -71 }, max: { x: 233, y: 343, z: 81.6 } },
  // (the yard, the bridge and its platform: north of them it is Goodnight Bridge's ball court)
  floor: [[176.4, -70.9], [233, -70.9], [233, 41], [221, 41], [184, 81.4], [167.6, 81.4], [167.6, 60], [186, 58], [204, 40], [176.4, -48]],
  walk: [{ min: { x: 176, y: Y - 1.2, z: -71 }, max: { x: 194, y: 341, z: -57 } }, { min: { x: 186, y: Y - 1.2, z: -60 }, max: { x: 232.6, y: 342, z: 40 } }, /* the long bridge and its platform */ { min: { x: 167.6, y: Y - 1.2, z: 36 }, max: { x: 220, y: 341, z: 81.4 } }],
  // (only while it stands) the city's rough chairs along the rim and its slanting boards over the stalls: our masts, benches and racks stand there now
  ...(STANDS ? { gone: [{ min: { x: 192.2, y: Y + .02, z: -46.6 }, max: { x: 197, y: Y + 2.6, z: -27 } }, { min: { x: 176.4, y: Y + .02, z: -70.8 }, max: { x: 186.4, y: Y + 2.6, z: -57.6 } }, /* a booth that is always shut: it stood across the way, and only its awning is left, over his head */ { min: { x: 215.3, y: Y - .1, z: 17.6 }, max: { x: 219.4, y: Y + 2.85, z: 22.1 } }, /* crates where the stall stands */ { min: { x: 215.4, y: Y - .1, z: -30 }, max: { x: 220, y: Y + 1.7, z: -26 } },
    // (and short sticks that hang in the air over the way, knee high)
    ...[[190.6, 196.6, -61.4, -51.4], [207, 216.6, -12.4, -2.8]].map(([x0, x1, z0, z1]) => ({ min: { x: x0!, y: Y + .6, z: z0! }, max: { x: x1!, y: Y + 1.3, z: z1! } })),
    // (and what is left of old chairs, before the bridge: there one fights)
    ...[[212.6, 217.7, 13.6, 31], [218, 221.8, 27, 31], [215.6, 218.4, 33.4, 34.8]].map(([x0, x1, z0, z1]) => ({ min: { x: x0!, y: Y + .1, z: z0! }, max: { x: x1!, y: Y + 1.35, z: z1! } }))] } : {}),
  joins: [{ at: { x: 181.4, y: Y, z: -70.6 }, to: 'goodnight-bridge-end' }],
  spots: {
    /** where he gets up after he was beaten */ rise: spot(184.4, -61.4, 40), yard: spot(201, -37, 180), camp: spot(224.6, 32.6, 180), end: spot(PLATFORM.x, PLATFORM.z, PLATFORM.turn, BRIDGE), view: spot(178.4, 76.4, -47, BRIDGE),
    'find 1': spot(213.6, -21.4, 40), 'find 2': spot(186.6, -57.2, 150), 'find 3': out(30, -1, OUT + 90),
  },
};

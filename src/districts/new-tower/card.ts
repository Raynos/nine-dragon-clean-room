// D21, The New Tower. Its card, so that no two districts are alike:
//   shape      a ring: a round house, hollow, open to the sky
//   moves      over one bridge, through a gate in the ring, round and up its inner wall; never across
//   light      warm windows of frosted glass, a line of light under every door, no neon. All of it goes out at nine
//   landmark   the tower itself, seen from everywhere
//   trade      none: it is furnished and waits. The only work is doors
//   runs it    Mak, who hung all ten thousand of them, with four fitters
//   only here  wedge doors shut, and so choose where the fight is
//   sounds     hush; a cough that comes again after forty seconds; three taps of a mallet
//   next to    Dragon Gate Square, Station Road
//   opens with mission 18. Until then one stands on the bridge before a clean, silent tower and a lock
// So far there is its foot: the bridge, the west gate, and Mak's round room in the east gate.
import type { Card } from '../../zone/city/district';
import { ALL, BRIDGE, SILL, TOWER, Y, face } from './plan';

const spot = (x: number, z: number, degrees: number): { at: { x: number; y: number; z: number }; facing: number } => ({ at: { x, y: Y + .05, z }, facing: degrees * Math.PI / 180 });
export const card: Card = {
  open: true,
  id: 'new-tower', number: 21, name: 'The New Tower',
  // (it begins where the square's ends, so that no metre between them is nobody's)
  box: { min: { x: 32.2, y: Y - 6, z: 118 }, max: { x: TOWER.x - TOWER.inner, y: Y + 40, z: 162 } },
  // the strip of light the city has under the homes, which the slit under the cornice stands for. The homes over it stay: near by one shall see the ones one saw from afar
  covers: ALL.map((n) => { const { x, z } = (([a, , b]) => ({ x: a, z: b }))(face(n, 1.7).at); return { min: { x: x - 6.3, y: Y + 4.5, z: z - 6.3 }, max: { x: x + 6.3, y: SILL[1] + .6, z: z + 6.3 } }; }),
  // the slanted slab, the bridge and the platform before the gate
  walk: [{ min: { x: 32, y: Y - 1, z: 139 }, max: { x: 51.6, y: Y + 6, z: 157 } }, { min: { x: 48, y: Y - 1, z: 139.3 }, max: { x: 76.5, y: Y + 6, z: 147.9 } }, { min: { x: 73.8, y: Y - 1, z: 132.6 }, max: { x: 76.5, y: Y + 6, z: 147.9 } }],
  ways: [
    // back over the slanted slab to the square
    { at: { x: 34.6, y: Y, z: 152.4 }, facing: -1.026, wide: 8, high: 5, to: 'dragon-gate' },
    // the gate: its four leaves and their lock are this district's own (foot.ts)
    { at: { x: 76.5, y: Y, z: 140 }, facing: Math.PI / 2, wide: 13, high: 5, to: 'new-tower', until: 'm18' },
  ],
  spots: { bridge: spot(BRIDGE.x[0] + 4, 143.6, 90), gate: spot(72, 141.5, 90), lock: spot(74.6, 140, 90), 'gate-in': spot(82, 140, 90), 'look-down': spot(61.6, 140.6, 0) },
};

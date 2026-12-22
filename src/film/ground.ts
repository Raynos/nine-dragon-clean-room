// Plain test ground for scenes in grey: a block that rides along a cable, seventy metres up, and a still yard with something
// to hook on to. No city, and nothing here is anybody's look.
import type { PlaceGeo, Solid, Tone } from '../core/place';
import type { RideSpec } from '../core/rides';

/** the roof: half sizes, and how fast it rides (m, m/s) */
export const ROOF = { id: 'roof', hx: 2.5, hz: 8, speed: 4 } as const;
/** the tops of the roof and of the yard, and the ground under them */
export const HIGH = 100, LOW = 30;
const FAR = 2400;

const cable: RideSpec = {
  id: ROOF.id, kind: 'rail', loop: false, speed: ROOF.speed, radius: 1,
  corners: [{ x: 0, y: HIGH, z: 0 }, { x: 0, y: HIGH, z: FAR }],
  stops: [{ id: 'near', at: { x: 0, y: HIGH, z: 40 } }, { id: 'far', at: { x: 0, y: HIGH, z: FAR - 40 } }],
  car: { boxes: [{ x: 0, y: -1.45, z: 0, hx: ROOF.hx, hy: 1.45, hz: ROOF.hz }], doors: [], hx: ROOF.hx, hz: ROOF.hz },
};

/** the middle of the yard's floor */
export const YARD = { x: -120, y: HIGH, z: 0 } as const;
/** what the hook takes in the yard, and where it puts him down: a ledge across a gap */
export const BRACKET = { x: YARD.x, y: HIGH + 6.4, z: YARD.z + 6.2 } as const;

const box = (tone: Tone, x: number, y: number, z: number, hx: number, hy: number, hz: number): Solid => ({ tone, x, y, z, hx, hy, hz });
export function filmGround(): PlaceGeo {
  const Y = YARD;
  return {
    solids: [
      box('floor', 0, LOW - 1, FAR / 2, 260, 1, FAR / 2 + 200),
      // the near side, where he starts; the far side, lower than the bracket
      box('floor', Y.x, HIGH - 2, Y.z - 10, 7, 2, 7), box('floor', Y.x, HIGH - 2, Y.z + 13, 8, 2, 10),
      // (its posts well out to the sides: the lens stands behind him here)
      box('wall', Y.x - 7.4, HIGH + 3.2, Y.z + 6.6, 0.18, 3.2, 0.18), box('wall', Y.x + 7.4, HIGH + 3.2, Y.z + 6.6, 0.18, 3.2, 0.18), box('wall', Y.x, HIGH + 6.6, Y.z + 6.6, 7.6, 0.18, 0.18),
    ],
    anchors: [{ id: 'bracket', ...BRACKET, land: { x: Y.x, y: HIGH, z: Y.z + 9.5 } }],
    updrafts: [], labels: [], rides: [cable], spawn: { x: 0, y: HIGH + 0.05, z: 40 },
  };
}
export const YARD_START = { x: YARD.x, y: HIGH + 0.05, z: YARD.z - 5 } as const;

// Plan for the laundry derrick above the Goods Yard. As with the street,
// all named places use metres relative to Dragon Gate Square.
import type { Mover } from '../../actors/mover';
import type { Anchor } from '../../core/hook';
import type { Ride, RideSpec } from '../../core/rides';
import { SQUARE_Y } from '../../ground/atlas';
import type { Build, P3 } from '../build';

export const RACK = {
  id: 'laundry-rack',
  hookId: 'rack-ring',
  ring: [-1.66, 2.97, 1.86],
  stops: ['Goods Yard', 'Pigeon Roofs'],
  crank: [-90, 0, -41],
  low: [-86.5, 0.12, -48.5],
  high: [-79.3, 14, -40],
  landing: [-79.3, 14, -36.8],
  radio: [-88, 14, -32],
  ladder: [-83, 14, -37],
  foot: [-83, 0, -39.2],
} as const;
const pos = ([x, y, z]: P3) => ({ x, y: SQUARE_Y + y, z });

export function rackRide(): RideSpec & { hoist: P3 } {
  const [a, b] = [pos(RACK.low), pos(RACK.high)];
  // Run out from under the end of the stair gallery before rising past
  // its parapet, then arrive level with the radio terrace.
  return {
    id: RACK.id, hoist: RACK.ring, kind: 'lift', corners: [
      a, pos([-84, 6, -48.5]), pos([-80.7, 11.4, -45.15]), b,
    ], radius: 1.5,
    stops: [{ id: RACK.stops[0], at: a, doors: [0] }, { id: RACK.stops[1], at: b, doors: [1] }],
    car: {
      hx: 1.6, hz: 1.8,
      boxes: [
        { x: 0, y: -0.11, z: 0, hx: 1.6, hy: 0.11, hz: 1.8 },
        { x: 0, y: 0.47, z: -1.75, hx: 1.6, hy: 0.47, hz: 0.05 },
        { x: 1.55, y: 0.47, z: 0, hx: 0.05, hy: 0.47, hz: 1.8 },
      ],
      doors: [
        { x: -1.55, y: 0.47, z: 0, hx: 0.05, hy: 0.47, hz: 1.8 },
        { x: 0, y: 0.47, z: 1.75, hx: 1.6, hy: 0.47, hz: 0.05 },
      ],
    },
  };
}

// A live target for both the pull and its final vault. Register this after
// combat has installed its own targets so both feed the normal aim picker.
export function rackHook(hero: Mover, ride: Ride): Anchor {
  const car = ride.cars[0], other = hero.moreHooks;
  const [dx, dy, dz] = RACK.ring;
  const hold: Anchor = {
    id: RACK.hookId,
    get x() { return car.pose.x + dx; },
    get y() { return car.pose.y + dy; },
    get z() { return car.pose.z + dz; },
    land: {
      get x() { return car.pose.x - 0.21; },
      get y() { return car.pose.y; },
      get z() { return car.pose.z + 0.25; },
    },
  };
  hero.moreHooks = (eye) => {
    const prior = other(eye);
    return ride.aboard === null && eye.x > -96 && eye.x < -70 && eye.z > -58 && eye.z < -32
      ? [...prior, hold] : prior;
  };
  return hold;
}

export function goodsYard(b: Build) {
  // Real guards keep a walking player out of both moving mechanisms.
  b.box('metal', [-92, -90.96], [SQUARE_Y, SQUARE_Y + 3.6], [-42.95, -39.05], { ghost: true });
  b.box('metal', [-76.08, -74.42], [SQUARE_Y, SQUARE_Y + 20.67], [-48.51, -46.79], { ghost: true });
  b.hook('rack-landing', [-79.3, SQUARE_Y + 14.22, -38.36], [-79.3, SQUARE_Y + 14, -36.8]);
}

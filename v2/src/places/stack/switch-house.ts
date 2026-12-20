// The maintenance circuit below Mei's street. Public coordinates are local
// to the Square, just like the stack plan. Physics takes absolute heights.
import type { Physics } from '../../core/physics';
import type { RideSpec } from '../../core/rides';
import { world, SQUARE_Y } from '../../ground/atlas';
import type { Build, P3 } from '../build';

export const SWITCH = {
  entrance: [-55, -8, -43],
  selector: [-73, -8, -33],
  liftId: 'switch-lift',
  liftStops: ['Feeder Room', 'Fan Gallery'],
  // Above the static slab so a boarded rider stands on the lift collider.
  liftBase: [-75.35, -7.92, -28.8],
  liftTop: [-75.35, -4.75, -28.8],
  westLip: [-71.5, -4.75, -28.8],
  fan: [-67.4, -8, -28.8],
  fanRadius: 1.89,
  hookId: 'switch-vent',
  hook: [-64.1, -4.55, -28.8],
  land: [-62.2, -4.75, -28.8],
  vent: [-59.4, -4.75, -28.8],
  shutter: [-58, -4.75, -28.8],
  breaker: [-53.4, -4.75, -28.8],
  groundBreaker: [-43, -8, -30.9],
  rail: { x: [-55.75, -41.75], z: [-35.05, -33.95], y: -8 },
  guard: [-49, -8, -32],
  ladder: [-61.6, -8, -34.6],
  exit: [-61.6, 0, -31.2],
} as const;

export interface SwitchState {
  lift: boolean;
  vent: boolean;
  isolated: boolean;
  charged: boolean;
  shortcut: boolean;
  braked?: boolean;
  warning?: boolean;
}

const point = ([x, y, z]: P3) => ({ x, y: y + SQUARE_Y, z });
export function switchLift(): RideSpec {
  const corners = [point(SWITCH.liftBase), point(SWITCH.liftTop)];
  return {
    id: SWITCH.liftId, kind: 'lift', corners,
    stops: corners.map((at, i) => ({ id: SWITCH.liftStops[i], at, doors: [i] })),
    car: {
      hx: 1.8, hz: 1.7,
      boxes: [
        { x: 0, y: -0.1, z: 0, hx: 1.8, hy: 0.1, hz: 1.7 },
        { x: -1.75, y: 0.55, z: 0, hx: 0.05, hy: 0.55, hz: 1.7 },
        { x: 0, y: 0.55, z: 1.65, hx: 1.8, hy: 0.55, hz: 0.05 },
      ],
      doors: [
        { x: 0, y: 0.55, z: -1.65, hx: 1.8, hy: 0.55, hz: 0.05 },
        { x: 1.75, y: 0.55, z: 0, hx: 0.05, hy: 0.55, hz: 1.7 },
      ],
    },
  };
}

/** One gate per physics world. Call the returned function with the vent's
 * open state, including on restore. The lower walkback is always clear. */
export function switchGate(phys: Physics): (open: boolean) => void {
  const [x, y, z] = world(SWITCH.shutter);
  const body = phys.addStatic([{ x, y: y + 1.35, z, hx: 0.11, hy: 1.35, hz: 1.73 }]);
  return (open) => {
    const c = body.collider(0);
    if (c.isEnabled() === open) c.setEnabled(!open);
  };
}

export function switchHouse(b: Build): void {
  const high = SQUARE_Y + SWITCH.land[1];
  for (const [l, r] of [[-73.51, -71.5], [-63.5, -51.5]] as const) {
    b.box('metal', [l, r], [high - 0.19, high], [-30.5, -27.1]);
  }
  b.hook(SWITCH.hookId, world(SWITCH.hook), world(SWITCH.land));
}

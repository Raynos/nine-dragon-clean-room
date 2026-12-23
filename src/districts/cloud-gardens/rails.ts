// Over every railing with the drop behind it an unseen edge holds him on foot, and him alone (src/core/physics.ts, `edge`): a leap at a run took him over.
// The upper landing's west and south sides have none: from there he jumps down into the garden, and that is meant.
import type { Solid } from '../../core/place';
import { WICKET } from './climb';
import { GATE, STAIR, TOP, Y } from './where';

/** m: so high over the railing he is held */ const HOLDS = 8, /** a railing's height */ HIGH = 1.05, EAST = STAIR.rail[1] + .1;
/** `out`: the way to the drop. `y`: where the edge begins */
export const DROPS: readonly { from: readonly [number, number]; to: readonly [number, number]; out: 'east' | 'west' | 'north' | 'south'; y: number; top: number }[] = [
  // the garden's own balustrades, on both sides of the round gate and along the south
  { from: [206.3, -143.3], to: [206.3, WICKET.z0], out: 'west', y: Y + HIGH, top: Y + HIGH + HOLDS }, { from: [206.3, GATE.z1], to: [206.3, -115.6], out: 'west', y: Y + HIGH, top: Y + HIGH + HOLDS }, { from: [206.2, -143.2], to: [235.3, -143.2], out: 'south', y: Y + HIGH, top: Y + HIGH + HOLDS },
  // behind the white wall and the pier, up to the footbridge: by kicks one gets over the wall, and the strip of floor there ends over the drop
  { from: [206.2, -115.56], to: [235.45, -115.56], out: 'north', y: Y, top: TOP - .7 }, { from: [235.4, -117.8], to: [235.4, -115.5], out: 'east', y: Y, top: TOP - .7 },
  // the whole east side, with both flights and the half landing: their railings climb, so it begins at the garden's floor
  { from: [EAST, -143.3], to: [EAST, -122.6], out: 'east', y: Y, top: TOP + HOLDS },
  // the upper landing: the corner beside the stair's head, its east side, and the north on both sides of the footbridge
  { from: [EAST, -122.65], to: [235.85, -122.65], out: 'south', y: TOP, top: TOP + HOLDS }, { from: [235.75, -122.75], to: [235.75, -117.8], out: 'east', y: TOP + HIGH, top: TOP + HIGH + HOLDS }, { from: [230.85, -117.9], to: [235.85, -117.9], out: 'north', y: TOP + HIGH, top: TOP + HIGH + HOLDS }, { from: [227.75, -117.8], to: [228.6, -117.8], out: 'north', y: TOP, top: TOP + HOLDS },
];
export const guards = (): Solid[] => DROPS.map(({ from: [a, b], to: [c, d], out, y, top }) => { const x = out === 'east' || out === 'west'; return { tone: 'wall', x: (a + c) / 2, y: (y + top) / 2, z: (b + d) / 2, hx: Math.hypot(c - a, d - b) / 2, hy: (top - y) / 2, hz: .05, rot: { x: 0, y: x ? Math.SQRT1_2 : 0, z: 0, w: x ? Math.SQRT1_2 : 1 }, edge: out === 'east' || out === 'north' ? 1 : -1 }; });

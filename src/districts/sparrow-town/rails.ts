// Over every railing of the street with the drop behind it an unseen edge holds him on foot, and him alone (src/core/physics.ts, `edge`): a leap at a run
// would take him over. The steps down from the street in the north have one on both sides too.
import type { Solid } from '../../core/place';
import { OPEN } from './way-down';
import { HALF, LONG, NORTH, OUT, ROCK, SOUTH, spot } from './where';

/** m: so high over the floor he is held */ const HOLDS = 9;
/** `s`, `q`: its middle, metres along the street and out to the drop. `long`: its length. `to`: the way to the drop, degrees. `y`: where it begins */
export const DROPS: readonly { id: string; s: number; q: number; long: number; to: number; y: number }[] = [
  { id: 'rail', s: OPEN.from / 2, q: HALF - .08, long: OPEN.from, to: OUT, y: 1.1 }, { id: 'rail, south of the steel stair', s: (OPEN.to + LONG) / 2, q: HALF - .08, long: LONG - OPEN.to, to: OUT, y: 1.1 }, { id: 'south wall', s: LONG - .45, q: 0, long: 5.4, to: SOUTH, y: 0 }, { id: 'north rail', s: .1, q: -.95, long: 3.4, to: NORTH, y: 1 },
  { id: 'steps, outside', s: -2, q: 2.83, long: 4.7, to: OUT, y: 1.1 }, { id: 'steps, inside', s: -2, q: .83, long: 4.3, to: ROCK, y: 1.1 }, { id: 'foot of the steps', s: .3, q: 2.64, long: .5, to: SOUTH, y: 0 },
];
export const guards = (): Solid[] => DROPS.map(({ s, q, long, to, y }) => { const [x, Y, z] = spot(s, q, (y + HOLDS) / 2), half = to * Math.PI / 360; return { tone: 'wall', x, y: Y, z, hx: long / 2, hy: (HOLDS - y) / 2, hz: .05, rot: { x: 0, y: Math.sin(half), z: 0, w: Math.cos(half) }, edge: 1 }; });

// Nobody falls off Engine Row by a jump: over every rail and parapet stands an unseen edge that holds him on foot, and him alone (src/core/physics.ts, `edge`).
// With the umbrella open, or on a rope, he leaves as he likes: that is how one goes down from up here.
import type { Solid } from '../../core/place';
import { lastStair } from '../last-stair/open';
import { PLATE } from './plate';
import { BACK, GATE, LIP, MOUTH, ROAD, SHELF, STAIR, type V2 } from './where';

/** m over the street: so high it holds him, two jumps and a stall under his feet */ const HIGH = 8, /** m that neighbours overlap */ OVER = .06;
/** along a line from a to b; `side`: 1 if the drop lies to the right of whoever goes that way, -1 to the left */
export const over = (a: V2, b: V2, low: number, side: 1 | -1, high = ROAD + HIGH): Solid => { const yaw = Math.atan2(-(b[1] - a[1]), b[0] - a[0]); return { tone: 'wall', x: (a[0] + b[0]) / 2, y: (low + high) / 2, z: (a[1] + b[1]) / 2, hx: Math.hypot(b[0] - a[0], b[1] - a[1]) / 2 + OVER, hy: (high - low) / 2, hz: .06, rot: { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) }, edge: side }; };
/** the city's gangway to the Last Stair climbs 20 degrees between two rails of three pieces each: their middles' x and height, and half their length */
export const GANGWAY = { pieces: [[-222, 451.1, 1.12], [-219.7, 451.94, 1.27], [-217.25, 452.83, 1.27]], sides: [[-126.1, -1], [-124.8, 1]] } as const;
/** round the deck behind the sixth engine, on its three open sides: under it is the cliff, and the end of the world */
const deckGuards = (): Solid[] => [over([PLATE.x0, PLATE.z0], [PLATE.x0, PLATE.z1], ROAD + 1.12, 1), over([PLATE.x0, PLATE.z0], [PLATE.x1, PLATE.z0], ROAD + 1.12, -1), over([PLATE.x0, PLATE.z1], [PLATE.x1, PLATE.z1], ROAD + 1.12, 1)];
/** the bolted gate, as long as it is one */
export const bolted = (): Solid[] => [{ tone: 'wall', x: GATE.x, y: SHELF + 1.3, z: GATE.z, hx: .1, hy: 1.3, hz: GATE.wide / 2 }, over([GATE.x, GATE.z - GATE.wide / 2], [GATE.x, GATE.z + GATE.wide / 2], SHELF + 2.6, 1)];
export const guards = (): Solid[] => [
  ...LIP.flatMap((l) => l.slice(1).map((b, i) => over(l[i]!, b, ROAD + 1.1, -1))),
  ...BACK.flatMap((l) => l.slice(1).map((b, i) => over(l[i]!, b, SHELF + 1.32, 1))), ...deckGuards(),
  over([MOUTH.x, MOUTH.north], [MOUTH.x, MOUTH.south], ROAD + MOUTH.high, -1),
  // over the gate at the stair's head, over the wind reader's hut, and on the stair's landing to the north
  ...(lastStair() ? [] : [over([STAIR.x, STAIR.north], [STAIR.x, STAIR.south], ROAD + STAIR.high, -1)]), over([-230.3, -216.4], [-229.3, -213.6], ROAD + 2.2, -1), over([-219.3, -188.1], [-213.4, -188.4], SHELF + 1.4, -1),
  // from the row's own rail to the gangway's, and up along it
  over([-223, -126.4], [-223, -126.1], ROAD + 1.1, -1), over([-223, -124.8], [-223, -124.6], ROAD + 1.1, -1),
  ...GANGWAY.sides.flatMap(([z, side]) => GANGWAY.pieces.map(([x, y, half]) => over([x - half, z], [x + half, z], y - half * .36, side, y + 7))),
];

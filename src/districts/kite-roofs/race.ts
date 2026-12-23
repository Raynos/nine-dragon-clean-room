// The race over the Kite Roofs: from the street to the engine house without touching the ground, by the five rising winds (air.ts). A hoop hangs between
// each two of them, on two kites, where whoever leaves the top of one and holds straight on to the next comes by.
import type { DashData, Gate } from '../../life/dash';
import type { RaceAt } from '../../life/race-posts';
import { ENGINE, STREET, middle } from './where';

const STANDS = 1.45, START = -157;
const flown = (x: number, y: number, z: number, r: number, yaw: number): Gate => ({ at: { x, y: y + .95, z }, r, yaw, flown: true });
export const COURSE: DashData = {
  id: 'kite-roofs-winds', name: 'Roof race', start: { x: middle(START) + .9, y: STREET + .05, z: START }, facing: -Math.PI / 2,
  gates: [
    flown(187.7, 412, -146.9, 3.2, 1.4), flown(184.8, 422.5, -128, 3.2, -.06), flown(179, 423.5, -117.4, 3, -1.87), flown(170.9, 425.8, -144.7, 3.4, -3.1), flown(172.6, 431.8, -170, 3, 1.7),
    // the last one stands between the engine's legs
    { at: { x: ENGINE.x, y: ENGINE.deck + STANDS, z: ENGINE.z }, r: 2.6, yaw: Math.PI / 2 },
  ],
  medals: { gold: 30, silver: 38, bronze: 55 },
};
export const RACE: RaceAt = { course: COURSE, stands: STANDS, posts: [], by: COURSE.gates.map(() => null), prize: 'roof-boots' };

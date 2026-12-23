// Sparrow Town's shapes, without a picture, for the worker (src/zone/city/shapes.ts). The same street in two states behind one switch: once he has finished
// mission 9 the lamps and windows are out, and only what people make burns.
import type { Solid } from '../../core/place';
import { streetShapes, type Yawed } from '../../look/street/look';
import { settledBy } from '../../zone/city/district';
import type { Shapes } from '../../zone/city/shapes';
import { STOPS, byHand, paving } from './dressing';
import { BACK, CEILING, FLOOR, HALF, LONG, OUT, spot } from './where';
import { DARK, PLAN } from './plan';
import { propStops } from './props';
import states from './states.json';

const TURN = OUT * Math.PI / 180;
const box = (x: number, y: number, z: number, hx: number, hy: number, hz: number, turn = 0): Yawed => { const [X, Y, Z] = spot(x, z, y); return { x: X, y: Y + hy, z: Z, hx, hy, hz, yaw: TURN + turn * Math.PI / 180 }; };
/** what of ours one bumps into, stands on or hides behind */
export const solidsOf = (): Yawed[] => [...STOPS.map((b) => box(...b)), ...propStops().map(({ at, half, turn }) => box(at[0], at[1], at[2], half[0], half[1], half[2], turn))];
/** What keeps the light out in place of the city's plain pieces: floor, ceiling and the homes behind the fronts */
const shade = (): Yawed[] => [box(LONG / 2, -.8, (HALF + BACK) / 2, LONG / 2, .4, (HALF - BACK) / 2), box(LONG / 2, CEILING - FLOOR, (HALF + BACK) / 2, LONG / 2, .4, (HALF - BACK) / 2), box(LONG / 2, 0, BACK - 2.4, LONG / 2, 5.1, 2.2), box(4, 0, -4.6, 4, 5.1, 1.8), box(46.2, 0, -4.6, 12.3, 5.1, 1.8)];
/** the power went with the riverside's, at the end of mission 9 */
export const isDark = (): boolean => settledBy().includes(states.dark);
const solid = ({ yaw, ...b }: Yawed): Solid => ({ tone: 'wall', ...b, rot: { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) } });
export const shapes: Shapes = () => {
  const dark = isDark(), { look, lamps, prints, solids } = streetShapes(dark ? DARK : PLAN, byHand(dark)), own = solidsOf(); paving(look.wet);
  return { look, lamps, prints, solids: [...solids, ...shade(), ...own.filter((q) => q.hx * q.hz > .2)], ground: { solids: own.map(solid) } };
};

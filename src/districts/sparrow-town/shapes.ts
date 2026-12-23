// Sparrow Town's shapes, without a picture, for the worker (src/zone/city/shapes.ts). The same street in two states behind one switch: once he has finished
// mission 9 the lamps and windows are out, and only what people make burns.
import type { Solid } from '../../core/place';
import { streetShapes, type Yawed } from '../../look/street/look';
import { settledBy } from '../../zone/city/district';
import type { Shapes } from '../../zone/city/shapes';
import type { Lamp } from '../../look/parts/shape';
import { STOPS, byHand, paving } from './dressing';
import { BACK, CEILING, FLOOR, HALF, LONG, OUT, spot } from './where';
import { DARK, PLAN } from './plan';
import { propStops } from './props';
import { guards } from './rails';
import { solidsOfWay, wayDown } from './way-down';
import { gantryOfSzeto, lampsOfSzeto, shadeOfSzeto, solidsOfSzeto } from './szeto';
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
/** The lamps the street kit hangs up by its seed, as this street wants them: the cold one close to the tiles at the arrival warm, weak and further off the
 *  wall, and the signs over the bays no more than a small pool of brick red or amber each */
const tamed = (l: Lamp): Lamp => {
  const [ox, , oz] = spot(0, 0), [ax, , az] = spot(1, 0), [qx, , qz] = spot(0, 1), x = l.at[0] - ox, z = l.at[2] - oz, s = x * (ax - ox) + z * (az - oz), q = x * (qx - ox) + z * (qz - oz);
  if (l.kind === 'lamp' && s < 8 && q < -1.9) return { ...l, at: spot(s, q + .3, l.at[1] - FLOOR), colour: [1, .7, .4], power: l.power * .21 };
  return l.kind === 'sign' && s < 34 ? { ...l, colour: l.colour[1] > .5 ? [1, .6, .24] : [1, .32, .16], power: l.power * .4 } : l;
};
export const shapes: Shapes = () => {
  const dark = isDark(), { look, lamps, prints, solids } = streetShapes(dark ? DARK : PLAN, (b) => { byHand(dark)(b); gantryOfSzeto(b.walls); b.walls.at(spot(0, 0), OUT, () => { wayDown(b.walls); }); }), own = solidsOf(); paving(look.wet);
  return { look: { ...look, /* her cloths and tin hold the lens in with him */ lens: [...look.lens, ...shadeOfSzeto().map((b) => ({ ...b, yaw: TURN }))] }, /* (hers come last: `carries` in look.ts calls them by their place) */ lamps: [...lamps.map(tamed), ...lampsOfSzeto()], prints, solids: [...solids, ...shade(), ...own.filter((q) => q.hx * q.hz > .2), ...shadeOfSzeto()], ground: { solids: [...own.map(solid), ...guards(), ...solidsOfWay(), ...solidsOfSzeto()] } };
};

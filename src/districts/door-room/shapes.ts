// Where the things in the east gate's passage stand, for a worker (src/zone/city/shapes.ts): Mak's bench, his tools on it, and the doors he hasn't hung yet. They come out of a catalogue
// (look.ts puts them there), so nothing is drawn here: only what is firm of them.
import type { Solid } from '../../core/place';
import { NEW_TOWER, type NewTowerName } from '../../look/catalogue/new-tower';
import type { Shapes } from '../../zone/city/shapes';
import { Y } from '../new-tower/plan';

/** what, x, z, turn (its front: 0 south, 90 east), and how high it stands: on the floor, or on his bench */
const BENCH = [161.6, 145.35, 180] as const, ON = NEW_TOWER['joiners-bench'].size[1]!;
export const THINGS: readonly (readonly [name: NewTowerName, x: number, z: number, turn: number, up?: number])[] = [
  ['joiners-bench', ...BENCH], ['mallet', BENCH[0] - .4, BENCH[1] - .05, 20, ON], ['long-chisel', BENCH[0] + .25, BENCH[1] - .12, -12, ON], ['wedge', BENCH[0] + .62, BENCH[1] + .1, 40, ON], ['wedge', BENCH[0] + .7, BENCH[1] - .06, -25, ON], ['soy-milk', BENCH[0] - .78, BENCH[1] + .14, 0, ON],
  ['stacked-doors', 160.9, 134.3, 0], ['slippers', 163.2, 145.7, 190],
];
/** what one can bump into */
export const solids = (): Solid[] => THINGS.flatMap(([name, x, z, turn, up]): Solid[] => { const [w, h, d] = NEW_TOWER[name].size as unknown as readonly [number, number, number], t = turn * Math.PI / 360; return up !== undefined || h < .3 ? [] : [{ tone: 'wall', x, y: Y + h / 2, z, hx: w * .47, hy: h / 2, hz: d * .47, rot: { x: 0, y: Math.sin(t), z: 0, w: Math.cos(t) } }]; });
export const shapes: Shapes = () => ({ look: { shapes: {} }, prints: [], solids: [], lamps: [], ground: { solids: solids() } });

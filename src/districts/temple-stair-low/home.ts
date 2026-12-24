// What people have put on the streets of the western stair's lower half, at their northern ends where nobody has to pass: the fish woman's crates in the lowest, chairs in the middle one, and the cats' own corner in the upper
// one, with a big bowl, saucers and boxes to sleep in.
import type { Solid } from '../../core/place';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { bowl, dyed, ENAMEL, laid, plain, STEEL, turned as round } from '../../look/things/make';
import { basket, heapOf, plasticCrate, stack } from '../../look/things/market';
import type { People, Stands } from '../../zone/people';
import { BOWL, FISH, on, turned } from './cats';

type Street = 0 | 1 | 2;
const deg = (a: number): number => a * 180 / Math.PI, RIM: Paint = plain([.03, .07, .24], { wet: .9 }), WATER: Paint = plain([.05, .08, .09], { wet: 1 });
const put = (s: Shape, street: Street, u: number, v: number, to: readonly [number, number], draw: () => void): void => { const { x, y, z } = on(street, u, v); s.at([x, y, z], deg(turned(u, v, ...to)), draw); };
/** her crates: where, how high it begins, colour, and whether fish lie in it */
const CRATES: readonly (readonly [u: number, v: number, up: number, colour: 'blue' | 'red' | 'yellow', full: boolean])[] = [[-4.25, .15, 0, 'blue', false], [-4.25, .15, .28, 'blue', true], [-4.25, .7, 0, 'red', false], [-4.25, .7, .28, 'blue', true], [-4.3, 1.25, 0, 'yellow', true]];
/** the boxes the cats sleep in: where, and the cloth in it */ const BOXES: readonly (readonly [u: number, v: number, r: number, g: number, b: number])[] = [[-6.3, -1.7, .5, .12, .08], [-6.4, -1.05, .1, .2, .38], [-6.4, 1.2, .46, .34, .1]];
/** a wooden box on its side, open to the front, with a cushion */
function bed(s: Shape, cushion: V3): void { const W: Paint = { scan: 'wood-planks', tint: [1.2, .95, .7], grime: .6 }; s.box([-.3, 0, -.22], [.3, .03, .22], W); s.box([-.3, .37, -.22], [.3, .4, .22], W, { bevel: .008 }); for (const x of [-.3, .27]) s.box([x, .03, -.22], [x + .03, .37, .22], W); s.box([-.27, .03, -.22], [.27, .37, -.19], W); s.at([0, .03, .01], 0, () => laid(s, .5, .36, .05, .02, dyed([...cushion]), 3, .02)); }
export function home(s: Shape): void {
  CRATES.forEach(([u, v, up, colour, full], i) => put(s, 0, u, v, [u + 1, v], () => s.at([0, up, 0], 90, () => plasticCrate(s, { seed: 31 + i, colour, ...(full ? { full: 'fish' as const } : {}) }))));
  put(s, 0, -5.6, 1.6, [-4, 1], () => basket(s, { seed: 4, full: 'lid' }));
  put(s, 2, BOWL.u, BOWL.v, [0, 0], () => { bowl(s, [0, 0, 0], .27, .1, ENAMEL, ENAMEL, 20); round(s, [0, .092, 0], [[.262, 0], [.275, .008], [.262, .016]], RIM, 20); s.at([0, .03, 0], 0, () => heapOf(s, 'fish', { seed: 12, wide: .36, deep: .34 })); });
  for (const [u, v, water] of [[-5.9, .1, 1], [-5.75, -.5, 0]] as const) put(s, 2, u, v, [0, 0], () => { bowl(s, [0, 0, 0], .11, .045, ENAMEL, ENAMEL, 14); if (water) round(s, [0, .034, 0], [[.095, 0], [0, .001]], WATER, 14); });
  for (const [u, v, r, g, b] of BOXES) put(s, 2, u, v, [-3, v * .6], () => bed(s, [r, g, b]));
  put(s, 2, -6.2, .55, [-3, 0], () => { round(s, [0, 0, 0], [[.13, 0], [.15, .28], [.14, .28], [.12, .04], [0, .04]], STEEL, 14); }); put(s, 1, -5.6, -1.7, [0, 0], () => stack(s, 'crates', { seed: 6, count: 2 }));
}
const wall = (street: Street, u: number, v: number, hx: number, hy: number, hz: number): Solid => { const { x, y, z } = on(street, u, v), a = turned(0, 0, 0, 1) / 2; return { tone: 'wall', x, y: y + hy, z, hx, hy, hz, rot: { x: 0, y: Math.sin(a), z: 0, w: Math.cos(a) } }; };
/** what is in his way of it: the crates of fish, and the boxes at the end wall (hx along the street, hz across) */
export const homeSolids = (): Solid[] => [wall(0, -4.27, .7, .2, .28, .85), wall(2, -6.4, -1.4, .28, .2, .65), wall(2, -6.4, 1.2, .28, .2, .32), wall(1, -5.6, -1.7, .3, .35, .3)];

const who = (id: string, street: Street, u: number, v: number, to: readonly [number, number], does: Stands['does'], more: Partial<Stands> = {}): Stands => ({ id, at: on(street, u, v, .03), facing: turned(u, v, ...to), does, role: 'watcher', dry: true, ...more });
const ate: [number, number] = [BOWL.u, BOWL.v];
export const people: People = { rounds: [], stands: [
  who('fish', 0, -5.05, .5, [FISH.u, FISH.v], 'sell', { role: 'vendor', voice: 'granny', name: 'Fish from below' }), who('feeds', 2, -5.1, .3, ate, 'over', { voice: 'granny' }), who('child', 2, -3.2, 1.9, ate, 'over', { child: true }), who('buys', 0, -3.1, 1.75, [-4.3, 1.2], 'bag', { role: 'customer', voice: 'shop' }),
  who('fans', 1, -4.4, .9, [-3.2, 1.6], 'fan', { voice: 'tiles' }), who('tells', 1, -3.2, 1.7, [-4.4, .9], 'tells', { voice: 'porter' }), who('rail', 1, 5.9, .3, [6.4, 3], 'rail', { voice: 'bun' }), who('laughs', 2, -1.9, 1.95, [-3.2, .4], 'laughs', { voice: 'tiles' }), who('evening', 2, 6, .2, [6.6, 3], 'cup', { voice: 'porter' }),
] };

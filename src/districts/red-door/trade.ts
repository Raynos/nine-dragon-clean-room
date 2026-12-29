// Who sells on the terrace. The theatre's wardrobe sews for whoever pays: a table, a rail of coats and a screen before the tall house, under an awning, as long
// as the theatre stands and afterwards. And the noodle cart: once the theatre lies there it has moved to the terrace's south end, to those who search the heap.
// It stands side on there, the cook with his back to the drop: the wide place by the rail stays free, for what the street has to play on it.
import type { Block } from '../../look/kit/block';
import { binding, tapes } from './binding';
import type { Paint, V3 } from '../../look/parts/shape';
import type { Placed } from '../../look/street/by-hand';
import { ALONG, spot } from '../../look/street/where';
import type { Card } from '../../zone/city/district';
import type { People } from '../../zone/people';
import { at, IN, NORTH, OUT, SOUTH } from './frame';

/** metres along the terrace and out from its wall: his table, close to the house's foot (it stood a metre farther out, in the middle of the only way from the swallow walk, and mission 3 stuck there), and the cart */
const TABLE = { s: 33.7, q: 5.45 } as const, CART = { s: 31.3, q: 10.5 } as const, WALL = 4.9;
const FACES_OUT = ALONG.turn, FACES_NORTH = ALONG.turn + 270;
/** a place at the cart: m to its right as the cook's guests see it from behind him, and m before it */
const by = (right: number, front: number): readonly [number, number] => [CART.s - front, CART.q - right];
const IRON: Paint = { scan: 'metal-flaking', tint: [.5, .46, .42], wet: .8, grime: .8 }, SHADE: Paint = { scan: 'metal-green', tint: [.9, 1, .9], grime: .5, wet: .5 };

export const TAILOR_SPOTS = { tailor: at(TABLE.s, TABLE.q + 1.1, IN), /* (before his coats) */ 'tailor-keeper': at(TABLE.s - 1.1, TABLE.q + .6, OUT) } as const satisfies Card['spots'];
export const CART_SPOTS = { noodles: at(...by(0, 1.75), SOUTH), /* (at its end, by the pot: behind the cart the terrace is over) */ 'noodles-keeper': at(...by(1.6, .1), OUT) } as const satisfies Card['spots'];

/** the lists' names in by-hand.ts */
export const TAILOR = 'red-door-tailor', CARTS = 'red-door-cart';
export const tailorThings = (): Placed[] => [
  { name: 'square-table', at: spot(TABLE.s, TABLE.q), turn: FACES_OUT }, { name: 'quilt', at: spot(TABLE.s + .02, TABLE.q + .05, .821), turn: FACES_OUT + 5, small: true },
  /* (coats and chest close up to the table: in any gap between them one is caught) */ { name: 'coat-rail', at: spot(TABLE.s - 1.5, WALL + .42), turn: FACES_OUT }, { name: 'folding-screen', at: spot(TABLE.s + 1.2, WALL + .2), turn: FACES_OUT, small: true },
  { name: 'costume-chest', at: spot(TABLE.s - 2.8, WALL + .4), turn: FACES_OUT + 5 }, { name: 'red-robe', at: spot(TABLE.s + 1.18, WALL + .36, .52), turn: FACES_OUT, small: true },
  // (his stock, in the corner behind the rail: there the enemies had a floor that no way leads to, and Red Thread leapt on to it)
  { name: 'costume-chest', at: spot(34.76, 8.38), turn: FACES_OUT - 39 },
];
export const cartThings = (): Placed[] => [
  { name: 'noodle-cart', at: spot(CART.s, CART.q), turn: FACES_NORTH }, { name: 'soup-boiler', at: spot(...by(.65, -.02), 1), turn: FACES_NORTH + 10, small: true },
  { name: 'stool', at: spot(...by(-.5, 1.1)), turn: 20, small: true }, { name: 'stool', at: spot(...by(.4, 1.2)), turn: -35, small: true },
];
/** a bulb under an enamel shade on a bent iron: `o` is its middle in the frame that is on */
function lamp(b: Block, line: readonly V3[], [x, y, z]: V3, power: number): void {
  const w = b.walls; w.tube(line, .016, IRON, 6); w.tube([[x, y - .15, z], [x, y, z]], .15, SHADE, 12, true); w.tube([[x, y - .23, z], [x, y - .15, z]], .045, { scan: 'plain', tint: [1, .75, .44], glow: .9 }, 8, true); w.lamp({ at: [x, y - .3, z], colour: [1, .74, .46], power, reach: 6, kind: 'lamp' });
}
export const rack = () => binding(TABLE);
export function trade(b: Block, down: boolean): void {
  tapes(b.walls, TABLE);
  b.draw('awning', spot(TABLE.s - .2, WALL + .02, 2.85), ALONG.turn, { seed: 31, wide: 3.7, reach: 1.7 });
  b.walls.at(spot(TABLE.s, WALL), ALONG.turn, () => lamp(b, [[-.1, 2.72, .02], [-.1, 2.8, .7], [-.1, 2.5, .95], [-.1, 2.3, .95]], [-.1, 2.3, .95], 30));
  if (down) b.walls.at(spot(CART.s, CART.q), FACES_NORTH, () => lamp(b, [[-1, .9, -.3], [-1, 2.15, -.3], [-.8, 2.3, -.2], [-.35, 2.3, 0], [-.35, 2.2, 0]], [-.35, 2.2, 0], 30));
}
/** at the cart: the cook, in the rain too, and two who eat */
const on = (s: number, q: number): { x: number; y: number; z: number } => { const [x, y, z] = spot(s, q); return { x, y, z }; };
export const eaters: People['stands'] = [
  { id: 'cook', at: on(...by(1.6, .1)), facing: OUT, does: 'pot', role: 'vendor', voice: 'bun' },
  { id: 'eats', at: on(...by(-.5, 1.1)), facing: SOUTH, does: 'eat', role: 'sitter', voice: 'porter', seat: .45, dry: true },
  { id: 'eats-too', at: on(...by(.4, 1.2)), facing: SOUTH - .4, does: 'bowl', role: 'sitter', voice: 'tiles', seat: .45, dry: true, hours: [17, 2] },
];

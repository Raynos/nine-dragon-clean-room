// Small things that more than one side story puts into the street.
import type { Shape } from '../../look/parts/shape';
import { plate } from '../../look/doors/doors';
import { dyed, INOX, plain, RED_WOOD, WOOD, worn, BARE, type RGB } from '../../look/things/make';

/** a kitchen chair: the seat 0.46 m high, its back to -z */
export function chair(s: Shape, paint = RED_WOOD): void {
  s.box([-0.2, 0.43, -0.19], [0.2, 0.46, 0.2], paint, { bevel: 0.01 }); for (const x of [-0.17, 0.17]) { s.box([x - 0.018, 0, 0.15], [x + 0.018, 0.43, 0.186], paint, { bevel: 0.004 }); s.box([x - 0.018, 0, -0.19], [x + 0.018, 0.9, -0.155], paint, { bevel: 0.004 }); s.box([x - 0.01, 0.17, -0.16], [x + 0.01, 0.2, 0.16], paint); }
  for (const y of [0.6, 0.74, 0.86]) s.box([-0.17, y, -0.185], [0.17, y + 0.05, -0.165], paint, { bevel: 0.004 });
}
/** a low stool, 0.42 m high */
export function stool(s: Shape, paint = WOOD): void { s.box([-0.17, 0.39, -0.14], [0.17, 0.42, 0.14], paint, { bevel: 0.008 }); for (const x of [-0.13, 0.13]) for (const z of [-0.1, 0.1]) s.box([x - 0.016, 0, z - 0.016], [x + 0.016, 0.39, z + 0.016], paint, { bevel: 0.003 }); }
/** a card table, 0.74 m high */
export function table(s: Shape, w = 0.84): void {
  const h = w / 2; worn(s, [-h, 0.7, -h], [h, 0.74, h], RED_WOOD, BARE, 0.012); for (const x of [-h + 0.05, h - 0.05]) for (const z of [-h + 0.05, h - 0.05]) s.box([x - 0.022, 0, z - 0.022], [x + 0.022, 0.7, z + 0.022], WOOD, { bevel: 0.004 });
  s.box([-h + 0.05, 0.62, h - 0.06], [h - 0.05, 0.7, h - 0.04], WOOD); s.box([-h + 0.05, 0.62, -h + 0.04], [h - 0.05, 0.7, -h + 0.06], WOOD);
}
/** a sack of rice lying on its side: 0.62 by 0.4, 0.2 m high */
export const sack = (s: Shape, tint: RGB = [0.3, 0.26, 0.19]): void => { s.box([-0.31, 0, -0.2], [0.31, 0.2, 0.2], dyed(tint, { grime: 0.4 }), { bevel: 0.075 }); s.box([-0.36, 0.075, -0.07], [-0.29, 0.125, 0.07], dyed(tint), { bevel: 0.015 }); };
/** a bag of cloth with a number in chalk: whose place in the queue it holds. Its lower middle at the origin, the number to +z */
export function bag(s: Shape, n: number, tint: RGB): void {
  const c = dyed(tint, { grime: 0.3 }); s.box([-0.24, 0, -0.12], [0.24, 0.36, 0.12], c, { bevel: 0.07 }); s.box([-0.09, 0.34, -0.05], [0.09, 0.44, 0.05], c, { bevel: 0.03 }); s.tube([[-0.05, 0.4, 0], [-0.08, 0.5, 0], [0.08, 0.5, 0], [0.05, 0.4, 0]], 0.008, INOX, 6);
  plate(s, n, 0, 0.19, 0.118, c, plain([0.75, 0.74, 0.7]));
}

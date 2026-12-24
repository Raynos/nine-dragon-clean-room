// The night fishers' cormorants: on the rafts (rafts.ts) and on two posts at their landing (landing.ts).
import type { Shape } from '../../look/parts/shape';
import { ball, cloth, plain, soft } from '../../look/things/make';

const INK = plain([.03, .034, .04], { wet: .9 }), THROAT = plain([.75, .6, .4], { wet: .3 }), BILL = plain([.7, .46, .14], { wet: .5 }), SILVER = plain([.7, .76, .8], { metal: .5, wet: 1 });
/** a cormorant, its feet at 0, looking along +z. `wide`: it dries its wings; `low`: it swims, and only the back, the neck and the head are out of the water */
export function bird(s: Shape, o: { wide?: boolean; low?: boolean; fish?: boolean } = {}): void {
  const y = o.low ? -.13 : 0; if (o.low) soft(s, [0, y + .04, 0], [.17, .17, .46], INK, 1, 10, 2.1); else { s.tube([[0, y + .1, -.08], [0, y + .27, .02], [0, y + .4, .06]], .085, INK, 9, true); ball(s, [0, y + .2, -.02], .1, INK, 9, 1.35); for (const x of [-1, 1]) s.tube([[x * .04, y, .02], [x * .04, y + .12, -.02]], .012, INK, 5); }
  const h = o.low ? y + .16 : y + .4, z = o.low ? .2 : .06; s.tube([[0, h - .04, z - .01], [0, h + .1, z + .07], [0, h + .21, z + .03], [0, h + .27, z + .06]], .034, INK, 7); s.tube([[0, h + .2, z + .062], [0, h + .25, z + .085]], .026, THROAT, 6); ball(s, [0, h + .29, z + .08], .042, INK, 8); s.tube([[0, h + .29, z + .11], [0, h + .285, z + .2], [0, h + .265, z + .215]], .012, BILL, 5, true);
  for (const x of [-1, 1]) {
    if (o.wide) cloth(s, (u, v) => [x * (.06 + u * .52), h - .04 - v * (.34 - u * .12) + Math.sin(u * 3) * .07, z - .06 - v * .1 - u * .08], 5, 3, INK);
    else if (!o.low) cloth(s, (u, v) => [x * (.088 + .02 * Math.sin(v * 3)), h - .06 - v * .34, z + .04 - v * .14 - u * .13], 2, 4, INK);
  }
  if (!o.low) cloth(s, (u, v) => [(u - .5) * .12, y + .1 - v * .1, -.1 - v * .16], 2, 2, INK);
  if (o.fish) { soft(s, [0, h + .27, z + .22], [.22, .06, .035], SILVER, 4, 8); cloth(s, (u, v) => [.1 + u * .07, h + .27 + (v - .5) * .08 * u, z + .22], 2, 2, SILVER); }
}

// What the story of the hat street brings along (src/one/stories/hatless-street): hats with a piece cut from the brim, a sack of other people's things, blankets, a door leaf.
import { bowl, can, cloth, dyed, plain, soft, turned, WOOD } from '../../look/things/make';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { p } from '../../look/things/make';

const STRAW: readonly Paint[] = [p('wood-planks', [1.5, 1.05, .55], { grime: .5 }), p('wood-planks', [1.15, .8, .42], { grime: .6 })], IRON = p('metal-flaking', [.4, .38, .36], { grime: .7, wet: .4 }), TIN = plain([.42, .43, .42], { metal: 1, wet: .5, grime: .5 });
/** a straw hat hung by its cord, its inside to the wall: at the origin its nail, +z out of the wall. A hand's width is cut out of the brim, at the bottom and a little to the left */
export function hat(s: Shape): void {
  const R = .3, H = .15, n = 30, y = -.17, at = (r: number, i: number, back = 0): V3 => { const a = -Math.PI / 2 - .2 + (.17 + i / n * (Math.PI * 2 - .34)); return [Math.cos(a) * r, y + Math.sin(a) * r, .045 + H * (1 - (r / R) ** .92) - back + (1 - Math.sin(a)) * .012]; };
  for (let j = 0; j < 6; j++) for (let i = 0; i < n; i++) { const a = R * j / 6 + .002, b = R * (j + 1) / 6; s.quad(at(b, i), at(b, i + 1), at(a, i + 1), at(a, i), STRAW[(j + (i >> 2)) % 2]!); s.quad(at(a, i, .006), at(a, i + 1, .006), at(b, i + 1, .006), at(b, i, .006), STRAW[1]!); }
  s.tube(Array.from({ length: n + 1 }, (_, i) => at(R, i)), .006, WOOD, 5); s.tube([[-.1, y + .1, .07], [0, 0, .035], [.1, y + .1, .07]], .004, dyed([.2, .05, .04]), 4);
}
/** the same hat held before somebody: at the origin its middle, the crown up */ export const held = (s: Shape): void => { turned(s, [0, 0, 0], [[.3, 0], [.302, .008], [.2, .062], [.1, .112], [0, .15]], STRAW[0]!, 26); turned(s, [0, 0, 0], [[0, .14], [.19, .055], [.295, .002]], STRAW[1]!, 26); };
/** what is over his shoulder: jute, tied at the neck, with corners of things in it. The origin is its middle */
export function sack(s: Shape): void { const jute = dyed([.27, .22, .14], { grime: .7 }); soft(s, [0, -.27, 0], [.44, .56, .4], jute, 3, 14, 2.4); s.tube([[0, .26, 0], [0, .36, .02]], .06, jute, 9, true); s.tube([[0, .29, 0], [0, .31, 0]], .07, WOOD, 9, true); s.tube([[.1, .16, .14], [.17, .25, .16]], .01, TIN, 6, true); }
/** the pan that falls out of it: number four's */ export const pan = (s: Shape): void => { bowl(s, [0, 0, 0], .15, .07, TIN, IRON, 18); s.tube([[.14, .055, 0], [.34, .075, 0]], .012, WOOD, 7, true); };
const CLOTHS = [[.36, .1, .07], [.09, .14, .25], [.34, .29, .2], [.1, .2, .15], [.3, .19, .09]] as const;
/** folded blankets, one on the other */
export const pile = (n: number) => (s: Shape): void => { for (let i = 0; i < n; i++) soft(s, [Math.sin(i * 2.1) * .015, i * .085, Math.cos(i * 1.7) * .012], [.46, .094, .32], dyed(CLOTHS[i % 5]!, { grime: .35 }), i, 14, 5); };
/** a kettle, its handle at the origin */
export const kettle = (s: Shape): void => { can(s, [0, -.3, 0], .1, .13, TIN, 16, IRON); turned(s, [0, -.17, 0], [[.1, 0], [.07, .03], [.015, .045], [.012, .07], [0, .072]], TIN, 16); s.tube([[-.09, -.16, 0], [-.07, -.03, 0], [0, 0, 0], [.07, -.03, 0], [.09, -.16, 0]], .008, IRON, 6); s.tube([[.09, -.26, 0], [.16, -.2, 0], [.19, -.14, 0]], .014, TIN, 7, true); };
/** boards on two ledges: the tenth home's door, hinge at the origin, going to +x, its outside to +z */
export function leaf(s: Shape): void { for (let i = 0; i < 5; i++) s.box([.015 + i * .213, .015, -.02], [.015 + (i + 1) * .213 - .006, 2.07, .02], p('wood-dark', [.95 + (i % 2) * .14, .66, .5], { grime: .6, wet: .2 }), { bevel: .006 }); for (const y of [.35, 1.6]) s.box([.04, y, -.045], [1.05, y + .11, -.02], WOOD, { bevel: .008 }); s.box([.95, .98, .02], [1, 1.14, .05], IRON, { bevel: .006 }); }
/** a step taken up, what it is laid in, and what it is laid with */
export function mending(s: Shape): void { can(s, [.5, 0, .1], .13, .24, IRON, 14, plain([.3, .29, .27])); s.box([.1, 0, -.2], [.4, .06, .02], p('concrete-cast', [.9, .86, .78], { grime: .5 }), { bevel: .01 }); s.box([-.25, 0, .16], [-.05, .012, .27], TIN, { bevel: .004 }); s.tube([[-.05, .02, .215], [.07, .04, .215]], .014, WOOD, 7, true); cloth(s, (u, v) => [.34 + u * .3, .012 + Math.sin(u * 7 + v * 5) * .006, -.45 + v * .24], 6, 5, dyed([.34, .3, .22]), { wide: .3, tall: .24 }); }

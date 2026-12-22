// Irons on the roofs round the square, so that he gets up there with his line: from the deck to the low roofs, and from roof to roof up to the two highest.
// Data only; the ring hangs out over the edge it is bolted to. City metres. Every landing is about a metre behind the edge and clear of the kit's sheds.
import type { Hook } from '../../zone/hooks';
import { HOUSES } from './plan';

type Side = 'n' | 's' | 'e' | 'w';
/** on that side of the house, so far along it (x, or z); he lands on its roof */
function on(id: string, side: Side, along: number, behind = 1.05): Hook {
  const [x0, x1, z0, z1, top] = HOUSES[id]!, out = .3, high = top + 1.35, flat = side === 'n' || side === 's', turn = { n: 0, s: 180, e: 270, w: 90 }[side];
  return { id: `${id}-${side}`, at: flat ? [along, high, side === 'n' ? z0 - out : z1 + out] : [side === 'e' ? x1 + out : x0 - out, high, along], turn, floor: top, in: out + behind };
}
export const hooks: readonly Hook[] = [
  // from the deck: the tea house, the two low houses in the north, and the one that stands free in the east
  on('tea', 'e', 94.4, .65), on('tea', 's', -16.6), on('w1', 'e', 91.6), on('e2', 'w', 98.4), on('e1', 'w', 89.2), on('corner', 'w', 98.4),
  // west, from roof to roof: w1 (6.6 m), w2 (12.6), w3 (18.6), w4 (15.6), w5 (21.6)
  on('w2', 'n', -23.6), on('w3', 'n', -23.6), on('w4', 'n', -23.6), on('w5', 'n', -23.6), on('w6', 'n', -23.6),
  // east: e2 (6.6 m), e3 (15.6), e4 (21.6), and down again over e5 (12.6)
  on('e3', 'n', 25.6), on('e4', 'n', 25.6), on('e5', 'n', 25.6), on('e6', 'n', 25.6),
];
/** the ring of beams in the opening, a metre under the deck and behind its railing */
export const without = [{ min: { x: -10, y: 248, z: 103 }, max: { x: 12, y: 251, z: 125 } }];

// The shop's apron is worn brick, boiled oil on the wood and ferric red primer on exposed edges.
// The blue-green tin is the old skin of the roof. New repairs have not lost their zinc yet.
import type { Shape, V3 } from '../../look/parts/shape';
import { BRASS, can, p, painted, plain, turned } from '../../look/things/make';

export const STEEL = painted([.049, .078, .094], { wet: .6, grime: .65 });
export const OXIDE = p('metal-flaking', [1.23, .39, .21], { wet: .24, grime: .65 });
export const TIN = p('metal-green', [.65, .96, .87], { wet: .49, grime: .63 });
export const ZINC = p('metal-sheet', [.85, .81, .71], { wet: .36 });
export const SLATE = p('paving-blocks', [.79, .785, .72], { wet: .55, grime: .57 });
export const PLANK = p('wood-planks', [1.12, .91, .68], { wet: .2, grime: .51 });
export const POST = p('wood-dark', [1.21, .83, .58], { wet: .22, grime: .75 });
export const WALL = p('plaster-teal', [1.12, 1.11, .89], { grime: .48 });
export const TILE = p('tile-brown', [1.02, .84, .63], { wet: .35, grime: .6 });
export const PAPER = plain([.79, .68, .43]);
export const TEAL = plain([.056, .209, .235]);
export const RED = plain([.62, .073, .025], { wet: .22 });
export const ROPE = plain([.27, .17, .07]);
export const COPPER = plain([.66, .245, .079], { metal: .79, wet: .53 });
export const SOOT = plain([.059, .04, .026]);

/** Folded iron shade over an enamelled bulb. The glass and its pool share the district's feed. */
export function lamp(s: Shape, at: V3, indoor = false, reach = 4.2): void {
  s.at(at, 0, () => {
    const glass = plain([1, .63, .34], { glow: .36 });
    turned(s, [0, 0, 0], [[0, -.17], [.074, -.163], [.102, -.114], [.102, .09], [.06, .12], [0, .12]], glass, 10);
    turned(s, [0, 0, 0], [[.194, -.02], [.2, 0], [.107, .14], [.057, .151], [.05, .2], [0, .2]], TIN, 12,
      { paints: [BRASS, TIN, TIN, STEEL, STEEL] });
    can(s, [0, -.173, 0], .077, .025, STEEL, 8);
    for (let k = 0; k < 4; ++k) s.at([0, 0, 0], k * 90, () =>
      s.tube([[0, .06, .116], [0, -.12, .116], [0, -.163, .067]], .009, STEEL, 5));
    s.lamp({ at: [0, -.23, 0], kind: 'lamp', colour: [1, .63, .34], power: 15, reach, ...(indoor && { inside: true }) });
  });
}

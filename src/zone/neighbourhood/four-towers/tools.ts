// The house allows polished brass on the road. A split red cloth means
// kitchen staff. Two blue stripes are for the hands that press the linen.
import type { Vec } from '../../../core/hook';
import type { Paint, Shape, V3 } from '../../../look/parts/shape';
import { BRASS, CHINA, DARK, INOX, RED_WOOD, WOOD, bowl, can, cloth, plain, turned } from '../../../look/things/make';
import { bronze, china, trim } from '../../../districts/linen-walk/silk';
import type { Scenery } from '../scenery';

export const RED = plain([.72, .052, .023], { wet: .23, glow: .086 });
export const INDIGO = plain([.046, .234, .38], { wet: .33 });
export const FELT = plain([.086, .196, .16], { grime: .38 });
export const GOLD = plain([.82, .46, .114], { wet: .76, metal: .73, glow: .094 });
export const road = 'four-towers', court = 'linen-walk';

export function put(street: Scenery, area: string, name: string, at: Vec, draw: (s: Shape) => void,
  options: Parameters<Scenery['add']>[3] = {}) {
  const g = street.add(area, at, draw, options);
  g.name = 'Supper / ' + name;
  for (const child of g.children) child.castShadow = false;
  return g;
}

/** A mast with a cloth caught over its crossbar. The notch is a real
 * split in the hem. The flag can be read side-on by its pale lining. */
export function flag(s: Shape, y: number, dye: Paint, n: number): void {
  can(s, [0, y, 0], .029, .89, bronze, 6, BRASS);
  s.tube([[-.07, y + .82, 0], [.41, y + .82, 0]], .02, GOLD, 6, true);
  can(s, [0, y + .87, 0], .047, .048, GOLD, 6);
  const hem = (u: number, v: number): V3 => [
    .043 + .324 * u + .041 * (1 - v),
    y + .21 + .59 * v + .132 * (1 - v) * (1 - Math.abs(u * 2 - 1)),
    .035 * Math.sin(8 * u + v) + .093 * (1 - v),
  ];
  cloth(s, hem, 6, 4, dye);
  for (let k = 0; k < n; k++) {
    const v = .56 - k * .17;
    cloth(s, (u, j) => {
      const [x, h, z] = hem(.085 + .83 * u, v + .081 * j);
      return [x, h, z + .012];
    }, 6, 1, china);
  }
}

export function serving(s: Shape, empty = false): void {
  s.box([-.208, 0, -.166], [.208, .022, .166], RED_WOOD, { top: INOX, bevel: .007 });
  for (const k of [-1, 1]) {
    const z = .154 * k, x = .202 * k;
    s.box([-.208, .022, z - .011], [.208, .047, z + .011], bronze, { top: BRASS });
    s.box([x - .009, .022, -.148], [x + .009, .044, .148], BRASS);
    s.tube([[x, .023, -.091], [k * .246, .057, -.095], [k * .246, .057, .095], [x, .023, .091]], .013, GOLD, 6);
    const a = k * .097, b = -.03 * k;
    if (empty) {
      // Pale water rings remain on a returned tray.
      turned(s, [a, .022, b], [[.048, .001], [.044, .002]], CHINA, 10);
      continue;
    }
    bowl(s, [a, .022, b], .089, .082, CHINA, INOX, 9);
    turned(s, [a, .1, b], [[.091, 0], [.092, .014], [.06, .041], [0, .044]], k > 0 ? BRASS : FELT, 9);
    can(s, [a, .139, b], .017, .026, k > 0 ? RED : GOLD, 6);
  }
  s.tube([[-.178, .052, .135], [.19, .052, .133]], .008, WOOD, 4);
  s.tube([[-.167, .053, .12], [.18, .054, .116]], .007, BRASS, 4);
}

export function wheels(s: Shape): void {
  for (const x of [-.23, .23]) {
    s.tube([[x, .14, -.28], [x, .987, -.365]], .021, INOX, 6);
    s.tube([[x, .142, .276], [x, .809, .28]], .019, BRASS, 6);
    for (const z of [-.246, .247]) {
      s.tube([[x - .034, .097, z], [x + .034, .097, z]], .096, DARK, 9, true);
      s.tube([[x - .041, .097, z], [x + .041, .097, z]], .061, INOX, 8, true);
      s.tube([[x, .097, z], [x, .22, z]], .022, BRASS, 6);
    }
  }
  s.tube([[-.256, .968, -.366], [.256, .968, -.366]], .031, RED_WOOD, 7, true);
  for (const y of [.198, .782]) {
    s.box([-.249, y - .038, -.304], [.249, y, .306], bronze, { top: INOX, bevel: .014 });
    for (const z of [-.288, .29]) s.box([-.229, y, z - .012], [.229, y + .048, z + .012], trim, { top: GOLD });
  }
  for (const x of [-.106, .109]) {
    for (let k = 0; k < 3; k++) can(s, [x, .782 + k * .033, .065], .103, .024, INOX, 7, k === 2 ? BRASS : INOX);
    can(s, [x, .2, -.094], .095, .225, x < 0 ? RED : FELT, 7);
  }
}

export function cover(s: Shape): void {
  cloth(s, (u, v) => [u * .513 - .256, .906 - .358 * Math.max(0, (Math.abs(v - .5) - .265) * 4)
    + .019 * Math.cos(u * Math.PI * 5), .315 * Math.sin((v - .5) * Math.PI)], 7, 8, INDIGO, { stripes: CHINA });
}

export function foldSeat(s: Shape): void {
  s.box([-.29, .418, 0], [.29, .459, .36], WOOD, { bevel: .014 });
  s.box([-.274, .453, .014], [.274, .502, .343], FELT, { bevel: .021 });
  for (const x of [-.22, .22]) {
    s.tube([[x, .161, 0], [x, .422, .295], [x, .424, 0]], .018, BRASS, 5);
    s.tube([[x, .151, 0], [x, .754, 0]], .027, bronze, 5);
  }
  s.tube([[-.286, .653, .017], [.286, .653, .017]], .035, RED_WOOD, 6, true);
}

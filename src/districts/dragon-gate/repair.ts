// The old crown is tall enough to catch the lintel. Its profile on the silk uses the same
// five points, including the height of the centre point, as the crown above the jaw.
import { Shape, type Paint, type V3 } from '../../look/parts/shape';
import { ball, cloth, plain, turned } from '../../look/things/make';
import { CROWN, LINTEL } from '../../zone/neighbourhood/dragon-gate/day';

const GOLD = plain([.9, .51, .12], { metal: .72, wet: .43, glow: .05 });
const JADE = plain([.04, .46, .32], { wet: .5, glow: .09 });
const SILK = plain([.88, .24, .045], { glow: .06 });
const PAPER = plain([1, .75, .49], { glow: .16 });
const INK = plain([.053, .019, .021]);
const CANE = plain([.51, .29, .1], { wet: .24 });
const TEAL = plain([.05, .27, .23], { grime: .25, wet: .31 });
const THREAD = plain([1, .69, .22], { glow: .41 });
const WOOD: Paint = { scan: 'wood-dark', tint: [.78, .46, .34], wet: .2, grime: .5 };
const RUST: Paint = { scan: 'metal-flaking', tint: [.82, .28, .19], wet: .52, grime: .36 };

// A tied broom, not part of the optional crowd luggage on a phone. The handle
// runs through the two grips used by Shift, from above her shoulder to the binding.
export function broom(): Shape {
  const s = new Shape();
  s.tube([[-.126,1.36,.03],[.233,.203,.862]],.022,CANE,7,true);
  s.tube([[.216,.26,.821],[.245,.164,.891]],.043,TEAL,7,true);
  for(let i=-5;i<=5;i++) {
    const x=.24+i*.03;
    s.tube([[.237+i*.003,.203,.86],[x,.012,.971-.022*Math.abs(i)]],.018,i%3?CANE:GOLD,4,true);
  }
  s.tube([[.142,.104,.891],[.24,.097,.918],[.339,.104,.891]],.019,RUST,6,true);
  return s;
}

export function crown(shadow = false): Shape {
  const s = new Shape(), dye = shadow ? INK : JADE;
  for (const i of [-2, -1, 0, 1, 2]) {
    const x = i * .19, peak = CROWN - Math.abs(i) * .21;
    const left: V3 = [x - .105, .54, 0], right: V3 = [x + .105, .54, 0];
    const p: V3 = [x * 1.38, peak, 0], tail: V3 = [x * .94, .43, 0];
    s.quad(left, p, right, tail, dye);
    if (!shadow) {
      s.quad(tail, right, p, left, dye);
      s.tube([left, [p[0], peak - .02, 0], right], .018, GOLD, 5);
      ball(s, [p[0], peak - .073, 0], .05, THREAD, 6);
      for (let j = 0; j < 4; j++) {
        const y = .63 + j * .054;
        s.tube([[x - .018, y, .018], [x + .022, y + .018, .018]], .008, PAPER, 4);
      }
    }
  }
  if (shadow) {
    s.box([-.49, .4, -.01], [.49, .54, .01], INK, { skip: 'xyXYZ' });
  } else {
    for (const y of [.43, .54]) s.tube([[-.5, y, 0], [.5, y, 0]], .029, GOLD, 6, true);
    for (const side of [-1, 1]) {
      s.tube([[side * .48, .53, 0], [side * .44, .04, 0]], .017, SILK, 5);
      ball(s, [side * .44, .05, 0], .045, GOLD, 6);
    }
  }
  return s;
}

/** At the front wall, just left of the red couplet. Brass line level with the head of the door. */
export function screen(): Shape {
  const s = new Shape();
  s.box([-.72, 1.8, .01], [.72, 4.08, .028], plain([.67, .39, .22], { glow: .04 }));
  for (const y of [1.82, 4.07]) s.tube([[-.85, y, 0], [.85, y, 0]], .035, CANE, 6, true);
  for (const x of [-.65, .65]) s.tube([[x, 4.07, 0], [x, 4.68, .13]], .012, CANE, 4);
  s.box([-.72, LINTEL - .056, -.006], [.72, LINTEL + .056, .01], INK);
  s.box([-.72, LINTEL - .032, -.011], [.72, LINTEL + .032, -.006], THREAD);
  for (const x of [-.68, .68]) s.box([x - .02, 1.87, 0], [x + .02, 4.03, .01], SILK);
  return s;
}

/** A low handrail runs across both bearers. The jaw swings from a cane above its centre. */
export function pole(): Shape {
  const s = new Shape();
  s.tube([[-.94, 0, 0], [.94, 0, 0]], .045, CANE, 7, true);
  for (const x of [-.76, 0, .76]) {
    for (let i = -2; i <= 2; i++) s.tube([[x + .024 * i - .008, 0, 0], [x + .024 * i + .008, 0, 0]], .05, TEAL, 6);
  }
  return s;
}
export function upright(): Shape {
  const s = new Shape();
  s.tube([[0, 0, 0], [0, 1, 0]], .04, CANE, 6);
  for (const y of [.02, .72, .82]) s.tube([[0, y, 0], [0, y + .06, 0]], .046, RUST, 6);
  return s;
}
export function trestles(): Shape {
  const s = new Shape();
  for (const x of [-.72, .72]) {
    for (const e of [-1, 1]) {
      s.tube([[x, 0, .32 * e], [x, .98, -.085 * e]], .044, WOOD, 5, true);
      s.tube([[x, .85, .18 * e], [0, .42, 0]], .025, CANE, 5);
    }
    s.tube([[x, .37, -.2], [x, .37, .2]], .027, CANE, 5);
    s.tube([[x - .05, .78, 0], [x + .05, .78, 0]], .05, GOLD, 6, true);
  }
  return s;
}

export function orange(s: Shape, at: V3, paper = false): void {
  const [x, y, z] = at;
  ball(s, at, .092, paper ? THREAD : SILK, paper ? 5 : 7);
  s.tube([[x, y + .08, z], [x + .046, y + .12, z + .03]], .019, JADE, 4);
}
export function fruit(rows: number, inTray = false): Shape {
  const s = new Shape();
  if (inTray) turned(s, [0, -.06, 0], [[0, 0], [.23, 0], [.27, .1], [.245, .11], [.19, .034], [0, .034]], CANE, 10);
  for (let k = 0; k < rows; k++) {
    for (let i = k; i < rows; i++) for (let j = k; j < rows; j++)
      orange(s, [(2 * i - k - rows + 1) * .09, .068 + .14 * k, (2 * j - k - rows + 1) * .09], rows === 1);
  }
  return s;
}

/** The stall is hung on the last net post, beside the runner and clear of the stairs. */
export function hatch(): Shape {
  const s = new Shape();
  s.box([-3.54, -.054, -2], [.02, .009, 0], TEAL);
  for (const x of [-3.51, -1.46, -.08]) s.tube([[x, .012, -1.99], [x, .012, -.01]], .018, CANE, 5);
  s.tube([[-3.46, -.1, .025], [-3.46, 2.49, .025], [0, 2.49, .025]], .046, RUST, 6, true);
  for (const x of [-3.46, -.12]) s.tube([[x, 2.04, 0], [x, 2.34, -.86]], .028, CANE, 6);
  for (let i = 0; i < 7; i++) {
    cloth(s, (u, v) => [-3.46 + (i + u) * .49, 2.49 - v * .16 - Math.sin(v * Math.PI) * .085, .02 - v * .91], 2, 3, i % 2 ? SILK : PAPER);
    s.box([-3.46 + i * .49, 2.14 + (i % 2) * .035, -.88], [-2.97 + i * .49, 2.34, -.85], i % 2 ? SILK : PAPER);
  }
  s.box([-2.62, .83, -.19], [-1.12, .91, .24], WOOD, { top: CANE });
  for (const x of [-2.5, -1.23]) s.tube([[x, .82, .19], [x, 2.42, .02]], .026, CANE, 5);
  for (const x of [-2.27, -1.58]) turned(s, [x, .91, 0], [[.2, 0], [.27, .12], [.23, .12], [.18, .02]], CANE, 9);
  return s;
}

export function copies(): Shape {
  const s = new Shape();
  for (const x of [-.35, 0, .35]) {
    ball(s, [x, .18, 0], .132, SILK, 7);
    for (const side of [-1, 1]) {
      ball(s, [x + side * .07, .22, .086], .041, PAPER, 6);
      ball(s, [x + side * .07, .22, .119], .018, INK, 5);
    }
    for (const i of [-1, 0, 1]) s.tube([[x + i * .04, .27, 0], [x + i * .1, .46 - Math.abs(i) * .055, 0]], .026, JADE, 4);
    ball(s, [x, .13, .117], .055, THREAD, 5);
  }
  return s;
}

export function stand(): Shape {
  const s = new Shape();
  s.box([-.67, .82, -.28], [.67, .91, .28], TEAL, { top: WOOD });
  for (const x of [-.56, .56]) for (const z of [-.2, .2]) s.tube([[x, 0, z], [x, .82, z]], .041, WOOD, 5);
  s.tube([[-.58, .68, .28], [.58, .68, .28]], .022, GOLD, 6);
  return s;
}

export function handle(): Shape {
  const s = new Shape();
  s.tube([[-.19, 0, 0], [-.13, 0, .19], [.12, 0, .2], [.17, 0, .08]], .033, RUST, 5, true);
  for (const x of [-.054, .054]) s.tube([[x, .032, .17], [x + .045, .032, .17], [x, .032, .22]], .009, THREAD, 4);
  return s;
}

export function tabs(): Shape {
  const s = new Shape();
  for (let i = 0; i < 7; i++) {
    const y = i * .91;
    cloth(s, (u, v) => [-.065 + .21 * Math.sin(v * 2.35), y + v * .42, (u - .5) * .26 + v * .14], 2, 4, SILK);
    for (const z of [-.024, .021]) for (let k = 0; k < 4; k++)
      s.tube([[.21 * Math.sin(k * .5) - .05, y + k * .09, z + k * .031],
        [.21 * Math.sin(k * .5 + .28) - .05, y + k * .09 + .05, z + k * .031]], .009, THREAD, 4);
  }
  return s;
}

export function sleeve(): Shape {
  const s = new Shape();
  const fold = (u: number, v: number): V3 => [.038 * Math.sin(u * 7.5 + v * 2), v * .61, (u - .5) * (.47 - v * .19)];
  cloth(s, fold, 7, 4, SILK);
  for (const k of [.37, .51]) for (let i = 0; i < 9; i++) {
    const a = fold(k, i / 9), b = fold(k, (i + .54) / 9);
    s.tube([[a[0] + .01, a[1], a[2]], [b[0] + .01, b[1], b[2]]], .009, THREAD, 4);
  }
  return s;
}

/** A wheel of nine red strokes and a pencilled extra one on the unfolded programme. */
export function programme(): Shape {
  const s = new Shape();
  for (const k of [-1, 0, 1]) s.at([k * .21, 0, 0], 0, () => {
    s.box([-.104, 0, -.2], [.104, .01, .2], PAPER);
    for (let i = 0; i < 3; i++) s.box([-.078 + .055 * i, .01, -.15], [-.051 + .055 * i, .015, .12 - i * .043], SILK);
    if (k === 1) s.tube([[.064, .016, -.09], [.068, .016, .12]], .008, INK, 4);
  });
  return s;
}

export function suspension(): Shape {
  const s = new Shape();
  for (const x of [-1, 1]) s.tube([[x * .25, 1.9, 0], [x * .47, .54, 0]], .01, GOLD, 5);
  return s;
}

export function stool(): Shape {
  const s = new Shape();
  turned(s, [0, 0, 0], [[.19, 0], [.145, .035], [.085, .16], [.1, .34], [.22, .37], [.225, .43], [0, .43]], SILK, 10);
  turned(s, [0, .155, 0], [[.093, 0], [.093, .024]], GOLD, 10);
  return s;
}

export function kettle(): Shape {
  const s = new Shape();
  turned(s, [0, 0, 0], [[.1, 0], [.13, .04], [.13, .12], [.087, .167], [.052, .18], [.024, .205], [0, .208]], TEAL, 10);
  s.tube([[.09, .066, 0], [.18, .1, 0], [.24, .18, 0]], .021, TEAL, 6, true);
  s.tube([[-.112, .11, 0], [-.123, .232, 0], [-.054, .28, 0], [.054, .28, 0], [.119, .23, 0], [.102, .11, 0]], .011, GOLD, 5);
  return s;
}

export function cart(): Shape {
  const s = new Shape();
  s.box([-.4, .37, -.5], [.4, .82, .5], RUST, { top: WOOD });
  for (const x of [-.34, .34]) s.tube([[x, .76, -.38], [x, .95, -.92]], .032, CANE, 5);
  s.tube([[-.36, .95, -.92], [.36, .95, -.92]], .029, TEAL, 6);
  for (const y of [.82, .94]) turned(s, [0, y, .08], [[.3, 0], [.34, .013], [.34, .099], [.32, .116], [0, .116]], CANE, 10);
  return s;
}
export function wheels(): Shape {
  const s = new Shape();
  for (const x of [-.435, .435]) {
    const rim = (i: number): V3 => [x, .322 * Math.cos(i * Math.PI / 6), .322 * Math.sin(i * Math.PI / 6)];
    s.tube(Array.from({ length: 13 }, (_, i) => rim(i)), .026, WOOD, 5);
    for (let j = 0; j < 6; j++) s.tube([rim(j), rim(j + 6)], .014, GOLD, 4);
  }
  s.tube([[-.48, 0, 0], [.48, 0, 0]], .041, RUST, 5, true);
  return s;
}
export function buns(count: number): Shape {
  const s = new Shape();
  for (let i = 0; i < count; i++) ball(s, [Math.cos(i * Math.PI / 3) * .186, 1.12, .08 + Math.sin(i * Math.PI / 3) * .186], .093, PAPER, 7);
  return s;
}

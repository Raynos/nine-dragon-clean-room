// The potter cuts a damaged firing into little drain covers. Follow the
// colour of the sail from the quay to the press, then around the back
// to the next whole tile under the spiral.
import type { Shape, V3 } from '../../look/parts/shape';
import { DARK, STEEL, dye, p, painted } from '../../look/things/make';
import { imprint, tarnished } from '../../things/potters-shade';

const baked = p('tile-brown', [1.2, .61, .37], { wet: .53, grime: .41 });
const pale = p('tile-worn', [1.24, 1.19, .91], { wet: .42, grime: .24 });
const glaze = painted([.043, .258, .26], { wet: .69, grime: .26 });
const seam = p('concrete-stained', [.48, .39, .35], { wet: .81, grime: .81 });
const lip = 12.376, deck = 64.2;
type Stop = readonly [number, number];
const seams: Stop[][] = [
  [[-lip, -145.36], [-9.18, -143.64], [-6.09, -141.96], [-4.44, -140.92]],
  [[-2.52, -140.91], [-1.815, -141]],
  [[-1.22, -141.12], [-.476, -142.026], [.53, -143], [2.56, -143.128]],
  [[-6.13, -142.14], [-5.99, -144.442], [-5.39, -148.08], [-5.37, -150.74],
    [-4.96, -151.78], [-4, -151.96], [-3.74, -140 - lip]],
];

// These are inserts in the same pavement. No edge of the repair stands
// more than 20 mm proud, even where one of the old fasteners is left.
function repair(s: Shape, path: Stop[], phone: boolean) {
  for (let k = 1; k < path.length; k++) {
    const [x, z] = path[k - 1]!, [u, v] = path[k]!;
    const length = Math.hypot(u - x, v - z), count = Math.max(1, Math.round(length / .34));
    s.at([x, deck, z], Math.atan2(z - v, u - x) * 180 / Math.PI, () => {
      const step = (length - .10) / count;
      s.box([.05, -.004, -.09], [length - .05, .005, .09], seam, { skip: 'y' });
      for (let i = 0; i < count; i++) {
        const a = .06 + step * i, b = a + step - .021;
        const wear = (Math.round(Math.abs(x * 7 + z * 5)) + i * 23) % 13;
        const colour = wear % 5 ? baked : wear ? glaze : pale;
        s.box([a, .004, -.078], [b, .011, .071], dye(colour, .7 + .04 * wear), { shift: a + z, skip: 'y' });
        if (wear < 2) {
          // Held together with a staple, or just the two old holes.
          for (const side of [-1, 1]) {
            const q = (a + b) / 2 + side * .046;
            s.box([q - .01, .01, -.017], [q + .01, .015, .017], DARK, { skip: 'y' });
          }
          if (wear) s.box([a + step * .23, .012, -.007], [b - step * .23, .017, .006], tarnished, { skip: 'y' });
        } else if (!phone && wear > 7) {
          s.tube([[a + .046, .012, -.075], [a + .087, .012, -.018], [a + .072, .012, .021]], .004, seam, 3);
        }
      }
    });
  }
}

function outlet(s: Shape, x: number, z: number, turn: number) {
  s.at([x, deck, z], turn, () => {
    s.box([-.376, -.185, -.018], [.376, -.012, .008], STEEL, { bevel: .006 });
    s.box([-.337, -.146, .007], [.337, -.044, .011], DARK);
    for (let i = -4; i <= 4; i++) s.box([i * .073 - .009, -.176, .009], [i * .073 + .009, -.03, .019], tarnished);
    for (const d of [-1, 1]) {
      const u = .273 * d;
      s.box([u - .088, -.005, -.227], [u + .088, .011, .006], pale, { skip: 'y' });
    }
  });
}

// Made with the same stamp as the weight. Use inlaid ridges on both
// faces, including the tile held upside down under the return landing.
function seal(s: Shape, at: V3, turn: number, down = false): void {
  s.at(at, turn, () => {
    const k = down ? -1 : 1, r = down ? .45 : 1;
    s.box([-.221*r, down ? -.009 : -.002, -.221*r], [.221*r, down ? .002 : .009, .221*r], pale);
    const line = (points: Stop[]) =>
      s.tube(points.map(([x, z]) => [x*r, .012 * k, z*r] as V3), .007*r, glaze, 5);
    line([[-.183, .052], [-.114, .138], [.118, .138], [.18, .052], [-.183, .052]]);
    line([[-.114, .012], [.027, -.17], [.027, .049]]);
    line([[.027, -.131], [.128, .013], [.027, .013]]);
    for (const d of [-1, 1]) {
      const a = .194 * d * r;
      s.tube([[a, k * .009, a], [a, k * .016, a]], .014*r, tarnished, 6, true);
    }
  });
}

// Original landings 54841 and 54843, both 1.50 by 2.60 m. The
// stringer below each blocks its centre. Keep the stamp on the actual
// open side. The rolled edge returns to the same slab on the way up.
export const returns = [
  [0, 67.346, -154.95, 0],
  [7.475, 70.893, -152.947, -30],
] as const;

export function ferries(s: Shape, phone: boolean): void {
  for (const path of seams) repair(s, path, phone);
  outlet(s, -lip, -145.36, -90);
  outlet(s, -3.74, -140 - lip, 180);
  seal(s, [-1.5, deck, -141], -37);
  seal(s, [2.89, deck, -143.139], 90);
  for (const [x, y, z, turn] of returns) {
    s.at([x, y, z], turn, () => {
      for (let i = 0; i < 7; i++) {
        const u = i * .207 - .724;
        s.box([u, -.179, 1.295], [u + .197, .142, 1.316], i % 2 ? baked : glaze);
      }
      imprint(s, [0, -.017, 1.331], 0, .155);
      for (const k of [.505, .72]) {
        s.box([k - .023, -.228, .219], [k + .023, -.198, 1.321], STEEL);
        s.box([k - .024, -.228, 1.314], [k + .024, .144, 1.335], tarnished);
      }
      seal(s, [.61, -.2, .705], 180, true);
      // Leave clear space at the top and bottom tread.
      for (const k of [-1, 1])
        s.box([k * .51 - .079, .195, -.52], [k * .51 + .079, .211, .52], glaze, { skip: 'y' });
    });
  }
}

// From the cot to the return crank. Ferrules sit above the existing rail.
// Each run ends at a clip on the next door, 23/24 m higher up the spiral.
import type { Vec } from '../../../core/hook';
import { CRATES, H } from '../../../districts/ring-above/where';
import { W } from '../../../districts/white-wards/paint';
import { turnOf } from '../../../districts/white-wards/where';
import type { Paint, Shape, V3 } from '../../../look/parts/shape';
import { BRASS, CORD, PAPER, number } from './chair';
import { post } from './places';

export const WARDS = 'white-wards';
export const local = (p: Vec): V3 => [p.x, p.y, p.z];
const blue: Paint = { scan: 'metal-green', tint: [.32, .77, 1.48], grime: .31, wet: .38 };
export const anchor = (bay: number, back = false) => post(bay, -1.36, back ? 4.26 : 4.15, back ? 1.42 : 1.62);
export function ticket(t: number, back = false) {
  const b = Math.floor(t), a = anchor(b, back), c = anchor(b + 1, back), u = t - b;
  return { x: a.x + u * (c.x - a.x), y: a.y + u * (c.y - a.y), z: a.z + u * (c.z - a.z), face: turnOf(t) + 180 };
}

export function rope(s: Shape, back: boolean): void {
  const first = back ? 3 : 5, last = back ? 7 : 10;
  for (let i = first; i <= last; i++) {
    const at = anchor(i, back);
    if (i < last) s.tube([local(at), local(anchor(i + 1, back))], .013, back ? blue : CORD, 5);
    s.at(local(at), turnOf(i), () => {
      s.box([-.041, -.59, -.036], [.041, .082, .041], W.iron);
      s.tube([[0, -.19, .03], [0, -.19, back ? .14 : .25]], .042, W.chrome, 6, true);
      s.tube([[0, 0, -.036], [0, 0, .04]], .086, BRASS, 9, true);
      s.tube([[0, 0, -.053], [0, 0, .044]], .034, W.rubber, 6, true);
    });
  }
}

export function slips(s: Shape): void {
  s.tube([[-.044, 0, 0], [.044, 0, 0]], .036, BRASS, 6, true);
  s.box([-.023, -.111, -.021], [.023, -.018, .028], BRASS);
  s.at([0, -.279, .016], 0, () => number(s, 62, .279));
  s.at([0, -.279, -.016], 180, () => number(s, 62, .279));
}

/** Worn glaze and a brass drip over two navy petals. The lever stands
 * for the steady-light setting even in a darkened street. */
export function latch(s: Shape): void {
  s.box([-.37, .48, -.049], [.37, 1.145, .118], W.iron, { bevel: .032 });
  s.box([-.349, .505, -.111], [.349, 1.123, -.045], W.jade, { bevel: .02 });
  for (const x of [-.179, .179]) {
    s.box([x - .13, .638, -.126], [x + .13, .994, -.106], blue);
    const wave: V3[] = Array.from({ length: 11 }, (_, i) => [x - .103 + i * .0206, .806 + (x > 0 ? 0 : .091 * Math.sin(i * Math.PI / 5)), -.143]);
    s.tube(wave, .016, PAPER, 5, true);
  }
  s.tube([[-.27, .566, -.147], [.27, .566, -.147]], .022, W.chrome, 6, true);
  for (const k of [-1, 1]) {
    const x = k * .288;
    s.tube([[x, .46, .081], [x, 1.16, .081]], .032, W.chrome, 7, true);
    s.tube([[x, 1.16, .081], [x, 1.16, -.176]], .024, BRASS, 6, true);
  }
  s.box([-.37, 1.152, -.168], [.37, 1.185, .122], BRASS);
}

export function valve(s: Shape): void {
  s.tube([[0, 0, -.043], [0, 0, .109]], .059, BRASS, 8, true);
  for (const i of [0, 1, 2, 3]) {
    const a = i * Math.PI / 2;
    s.tube([[0, 0, .08], [.176 * Math.cos(a), .176 * Math.sin(a), .08]], .016, W.chrome, 5);
  }
  const points: V3[] = Array.from({ length: 15 }, (_, i) => [.176 * Math.sin(i * Math.PI / 7), .176 * Math.cos(i * Math.PI / 7), .08]);
  s.tube(points, .019, CORD, 6);
  s.tube([[.175, 0, .067], [.175, 0, .195]], .033, BRASS, 6, true);
}

export function gaskets(s: Shape): void {
  for (const [bay, colour] of [[7, blue], [9, CORD], [10, W.jade]] as const) {
    s.at(local(post(bay, 1.5, 0, 0)), turnOf(bay), () => {
      // The risers, hood and the signs already exist. Follow the real air
      // line at 3.82 m, bolted into its chase above the mouth of the shop.
      s.tube([[.63, 3.81, .142], [.63, 2.76, .142], [.38, 2.52, .142], [.38, 1.7, .14]], .052, W.chrome, 7);
      for (const y of [1.74, 2.354, 3.379]) {
        const x = y > 2.6 ? .63 : .38;
        s.box([x - .138, y, -.01], [x + .138, y + .074, .217], BRASS);
      }
      s.box([.19, 1.416, -.005], [.57, 1.96, .149], colour, { bevel: .025 });
      for (const y of [1.439, 1.912]) s.box([.216, y, .14], [.545, y + .026, .18], W.chrome);
    });
  }
}

/** The sign changers work from the existing boxes at door 34. Leave the
 * separate contract board, route to the next house and the M14 ledge alone. */
export function crown(s: Shape): void {
  for (const [x, w, top, z0, z1] of CRATES) {
    for (const k of [-1, 1]) s.at([x, H, k > 0 ? z1 + .027 : z0 - .027], k < 0 ? 180 : 0, () => {
      for (const u of [-w * .84, w * .84]) s.box([u - .024, .14, -.032], [u + .024, top - .04, .014], BRASS);
      for (let n = 0; n < Math.floor(top / .37); n++) {
        const y = n * .365 + .099;
        s.tube([[-w * .87, y + .263, .012], [w * .87, y + .263, .012]], .013, CORD, 4);
        for (const j of [-1, 0, 1]) {
          if ((j + 2 * n + Math.floor(top)) % 7 === 0) continue;
          const a = w * j * .51;
          s.box([a - .109, y, .013], [a + .109, y + .293, .023], n % 4 ? PAPER : W.sheet);
          s.box([a - .031, y + .25, .015], [a + .031, y + .31, .037], BRASS);
          s.box([a - .076, y + .08, .023], [a + .046, y + .098, .027], j ? W.iron : CORD);
          if (j === 0 && n % 3 === 1) s.tube([[a, y + .181, .021], [a, y + .181, .036]], .042, CORD, 7, true);
        }
      }
    });
  }
  const [x, , top, , z] = CRATES[2]!;
  // The previous bay's roof overhangs the low corner of the box.
  // Rivet two triangular outriggers to the front and hang the sign
  // beyond that eave, looking into the hollow.
  const lintel = H + top, middle = x + .78, front = z + 1.85;
  for (const k of [-1, 1]) {
    const u = x + .329 + k * .168, v = middle + k * .429;
    s.box([u - .08, lintel - .83, z], [u + .08, lintel - .108, z + .04], W.iron);
    for (const h of [-.721, -.192]) {
      s.tube([[u, lintel + h, z + .02], [v, lintel - .097, front]], .041, W.iron, 7);
      s.tube([[u, lintel + h, z + .037], [u, lintel + h, z + .079]], .052, BRASS, 6, true);
    }
  }
  s.at([middle, lintel + 1.46, front], 0, () => {
    for (const k of [-1, 1]) {
      const u = k * .429;
      s.tube([[u, -1.57, 0], [u, .274, 0]], .039, W.iron, 7, true);
      const lid: V3[] = Array.from({ length: 13 }, (_, i) => [(i - 6) * .144, k * .395 * Math.sin(i * Math.PI / 12), 0]);
      s.tube(lid, .068, blue, 7, true);
      s.tube(lid.map(([a,b]) => [a, b, -.08]), .032, BRASS, 6);
    }
    const lens: V3[] = Array.from({ length: 19 }, (_, i) => [.274 * Math.sin(i * Math.PI / 9), .274 * Math.cos(i * Math.PI / 9), 0]);
    s.tube(lens, .063, W.enamel, 7);
  });
}

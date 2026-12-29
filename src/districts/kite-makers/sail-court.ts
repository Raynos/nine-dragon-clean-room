// The street ends at the iron rail. Outside it the old flying ground is
// bare rock, 13 cm below the paving. Nothing drawn here changes a footing.
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { BRASS, plain, wire } from '../../look/things/make';
import { GROUND, Y } from './plan';

export const STONE = 395;
export const RAIL = GROUND.z0 - .12;
export const REEL: V3 = [193.28, 396.08, -242.024];
export const GRIP: V3 = [REEL[0], 395.96, -242.273];
export const POST: V3 = [192.53, 396.37, RAIL - .1];
export const cane: Paint = { scan: 'wood-planks', tint: [1.56, 1.17, .66], wet: .35, grime: .47 };
export const red = plain([.67, .057, .021], { wet: .37 });
export const tea = plain([.95, .582, .14], { wet: .35 });
export const silk = plain([.97, .83, .53], { wet: .26 });
export const ink = plain([.014, .083, .13], { wet: .29 });
const chalk = plain([.88, .779, .524], { wet: .46, grime: .42 });
const dust = plain([.445, .366, .239], { wet: .67, grime: .94 });
const burnt = plain([.063, .031, .017], { wet: .39 });
const iron = plain([.067, .081, .079], { metal: .74, wet: .62 });
const dark = plain([.013, .009, .007], { wet: .21 });
type XZ = readonly [number, number];

// A line laid on the rock. Keep the broadest chalk strokes interrupted
// where shoes grind them away. The thinner lines stop at the peg holes.
function stroke(s: Shape, a: XZ, b: XZ, width: number, paint: Paint, up = .012, taper = 1): void {
  const [x, z] = a, [u, v] = b, d = width / (2 * Math.hypot(u - x, v - z));
  const dx = (v - z) * d, dz = (x - u) * d;
  s.quad([x - dx, up, z - dz], [u - dx * taper, up, v - dz * taper],
    [u + dx * taper, up, v + dz * taper], [x + dx, up, z + dz], paint);
}

function sockets(s: Shape, x: number, z: number, turn: number): void {
  s.at([x, 0, z], turn, () => {
    s.box([-.137, .001, -.071], [.137, .011, .071], iron, { skip: 'y' });
    for (const d of [-.072, .072]) {
      const disk = (up: number, r: number, paint: Paint) => {
        const rim = Array.from({ length: 8 }, (_, i) => {
          const a = i * Math.PI / 4;
          return s.point([d + r * Math.cos(a), up, -r * Math.sin(a)], [0, 1, 0], 0, 0, paint, 0, 0);
        });
        for (let i = 2; i < rim.length; i++) s.tri(rim[0], rim[i - 1], rim[i]);
      };
      disk(.014, .052, BRASS);
      disk(.017, .032, dark);
    }
  });
}

function measures(s: Shape): void {
  const arc = (r: number, a: number): XZ => [193.3 + r * Math.sin(a), -242.36 - r * Math.cos(a)];
  const radii = [1.14, 1.67, 2.39, 3.32, 4.53, 5.74, 6.44];
  for (const [i, radius] of radii.entries()) {
    const from = -1.42 + .24 / radius, to = 1.44 - .4 / radius;
    const n = Math.ceil(radius * 6.4);
    const major = i === 2 || i === 4 || i === 6;
    for (let k = 0; k < n; k++) {
      const a = from + k * (to - from) / n, b = a + (to - from) / n;
      const [x, z] = arc(radius, a);
      if (x > 194.7 && z > -244.6 || (i * 5 + k) % 17 === 6) continue;
      const worn = (k + i * 2) % 7 === 1 || z < -245.22 && z > -246.2;
      const r = radius + .014 * Math.sin(k * 7.25 + i * 2.1);
      const w = major ? .16 + .019 * Math.sin(k * 3.2) : .057;
      stroke(s, arc(r, a), arc(r, b - (worn ? .108 : .009) / radius), w,
        worn ? dust : chalk, .009, worn ? .32 : .93);
      if (major && k % 3 === 1) {
        stroke(s, arc(r + .115, a), arc(r + .276, a), .025, chalk, .01, .52);
        stroke(s, arc(r - .12, a + .04), arc(r - .12, b), .021, dust, .01, .24);
      }
    }
    if (major) sockets(s, ...arc(radius, from), from * 180 / Math.PI);
  }
  for (const a of [-1.06, -.39, .32]) {
    stroke(s, arc(.44, a), arc(6.2, a), .024, dust, .011, 1.5);
    sockets(s, ...arc(6.17, a), a * 180 / Math.PI);
  }
  // A second, failed setting. A snapped offcut lies across its two ends.
  for (const angle of [-1.21, -1.06, -.91, -.76]) {
    stroke(s, arc(4.13, angle), arc(4.13, angle + .107), .047, dust, .009);
  }
  stroke(s, arc(3.91, -.933), arc(4.34, -.849), .05, red, .014, .57);
  stroke(s, arc(3.91, -.841), arc(4.34, -.928), .046, red, .015, .68);
}

// An unfinished half-wing under the rail. Two pieces of the cane no
// longer meet. The same two ink strokes come back on the flying bird.
function cutPaper(s: Shape): void {
  const a: V3 = [194.94, .009, -242.59], b: V3 = [197.43, .009, -242.74];
  const c: V3 = [199.72, .009, -243.62], d: V3 = [196.41, .009, -244.33];
  s.quad(a, b, c, d, silk);
  s.quad([195.15, .012, -242.61], [195.88, .012, -242.65],
    [196.92, .012, -244.21], [196.44, .012, -244.31], red);
  s.quad([198.55, .012, -243.18], [199.71, .012, -243.62],
    [198.24, .012, -243.93], [197.63, .012, -243.66], ink);
  stroke(s, [197.93, -243.61], [199.46, -243.61], .094, silk, .014, .21);
  stroke(s, [198.23, -243.76], [199.37, -243.65], .045, tea, .014, .37);
  for (const [p, q] of [[a, b], [b, c], [c, d], [d, a]]) stroke(s, [p[0], p[2]], [q[0], q[2]], .041, ink, .013);
  stroke(s, [195.02, -242.63], [197.11, -243.04], .064, burnt, .015);
  stroke(s, [197.25, -243.32], [199.65, -243.62], .064, burnt, .015);
  stroke(s, [195.04, -242.64], [197.16, -243.05], .038, cane, .018, .47);
  stroke(s, [197.22, -243.31], [199.65, -243.62], .038, cane, .018);
  for (let i = 0; i < 7; i++) {
    const x = 196.84 + i * .09;
    stroke(s, [x, -243.47], [x + .045, -243.57], .025, ink, .018);
  }
}

// The worn path runs round the actual open end. Under the line the
// ground remains exactly level. Its last tie faces the bundle on the lee.
function home(s: Shape): void {
  const line: XZ[] = [[197.41, -246.44], [198.87, -246.22], [200.58, -245.81], [202.03, -245.31],
    [203.24, -244.68], [204.11, -243.94], [204.56, -243.06], [204.76, -241.93],
    [204.81, -240.88], [204.72, -239.88], [204.38, -239.32], [204.04, -239.18]];
  for (let i = 1; i < line.length; i++) {
    const [x, z] = line[i - 1], [u, v] = line[i];
    const to = (t: number): XZ => [x + t * (u - x), z + t * (v - z)];
    stroke(s, to(.02), to(.89), .143, i % 3 ? dust : chalk, .013, .53);
    stroke(s, to(.08), to(.68), .022, silk, .016, .34);
    if (i % 2) stroke(s, to(.9), to(.969), .168, red, .018);
  }
}

export function groundMarks(s: Shape): void {
  s.at([0, STONE, 0], 0, () => { measures(s); cutPaper(s); home(s); });
}

const plank = (r: number, g: number, b: number, wet: number): Paint =>
  ({ scan: 'wood-planks', tint: [r, g, b], wet, grime: .73 });
const slats = [
  plank(1.13, .81, .51, .44), plank(.82, .52, .28, .56), plank(.72, .41, .26, .62),
  plank(1.21, .9, .54, .47), plank(.88, .61, .39, .72), plank(1.01, .73, .49, .60),
];
const soaked = plank(.44, .41, .32, .92);

// The original top edge in 878defec, measured at each turn in the
// triangles. The stone recedes about 65 mm per metre below the edge.
const turns: readonly XZ[] = [
  [183.58064, -242], [184, -242.94307], [184.47097, -244], [185.06421, -245.06421],
  [185.58587, -246], [186, -246.92284], [186.47947, -248], [186.86963, -248.86963], [187.37294, -250],
];
export function lip(z: number, down = 0, inset = 0): V3 {
  const i = turns.findIndex(([, at]) => at <= z);
  const [a, u] = turns[i - 1], [b, v] = turns[i];
  return [a + (b - a) * (z - u) / (v - u) + inset - down * .065, STONE - down, z];
}
const near = -242.66, far = -249.43;

// The edge bends down at the seam. Cap it at both ends and return
// round the underside so the same repair can be read from the stairs.
export function spar(s: Shape): void {
  const n = 36, size = (near - far) / n;
  for (let i = 0; i < n; i++) {
    const z = near - i * size, end = z - size + .005;
    const length = .586 + .103 * Math.sin(i * 2.47);
    const a = lip(z, -.012, -.077), b = lip(z, -.012, length);
    const c = lip(end, -.012, length), d = lip(end, -.012, -.077);
    const e = lip(z, .235, -.077), f = lip(end, .235, -.077);
    const g = lip(z, .235, .045), h = lip(end, .235, .045);
    s.quad(a, b, c, d, slats[i % 6], { u0: i * .22, v0: -z });
    s.quad(a, d, f, e, i % 6 < 2 ? red : slats[(i + 2) % 6], { v0: i * .17 });
    s.quad(e, f, h, g, soaked);
    s.quad(e, g, b, a, burnt);
    s.quad(f, d, c, h, burnt);
    s.quad(lip(z, -.016, .028), lip(z, -.016, .143), lip(end, -.016, .143),
      lip(end, -.016, .028), i % 6 < 2 ? red : chalk);
    if (i % 3 === 1) {
      const at = z - size / 2;
      s.tube([lip(at, -.011, .35), lip(at, -.02, .35)], .034, iron, 6, true);
    }
  }
  const course = (from: number, to: number, drop: number, radius: number, paint: Paint): void => {
    const count = Math.ceil((from - to) / .48);
    s.tube(Array.from({ length: count + 1 }, (_, i) => lip(from + (to - from) * i / count, drop, -.099)),
      radius, paint, 7, true);
  };
  course(near, -245.71, .24, .111, soaked);
  course(-245.68, far, .24, .111, slats[4]);
  course(near - .03, far + .03, .46, .081, burnt);
  course(-244.41, -246.92, .355, .074, cane);
  for (let i = 0; i <= 6; i++) {
    const z = near - .183 - i * 1.07;
    const low = lip(z, 1.03);
    s.tube([low, lip(z, .51, -.177), lip(z, .042, -.104)], .046, iron, 6, true);
    s.tube([low, lip(z + (i === 6 ? .68 : -.68), .48, -.15)], .039, soaked, 5);
    s.tube([lip(z, .97, .04), lip(z, .97, -.09)], .071, BRASS, 6, true);
  }
  // Two split ends and a seized lap, criss-crossed with new binding.
  for (const z of [-244.65, -245.43, -245.67, -245.91, -246.69]) {
    for (const u of [0, -.057]) {
      s.tube([lip(z + u, .07, -.082), lip(z + u, .207, -.229),
        lip(z + u - .047, .49, -.19), lip(z + u - .052, .55, -.01)], .023, u ? red : silk, 5);
    }
  }
  wire(s, lip(-244.66, .43, -.182), lip(-245.43, .43, -.182), .39, .016, silk);
  wire(s, lip(-245.89, .43, -.182), lip(-246.69, .43, -.182), .19, .013, red);
}

// Removable chafe strips lashed to the ironwork. The narrow gap is
// the line's path over the old rail.
export function rub(s: Shape): void {
  const top = Y + 1.164;
  for (const [left, right] of [[189.26, 192.43], [192.65, 197.24], [201.48, 203.8]]) {
    const count = Math.round((right - left) / .58);
    const w = (right - left) / count;
    for (let i = 0; i < count; i++) {
      const x = left + w * i, v = x + w - .009;
      s.box([x, top - .133, RAIL - .112], [v, top, RAIL - .10], i % 3 ? slats[(i + 3) % 6] : soaked);
      s.box([x, top - .133, RAIL + .1], [v, top, RAIL + .112], slats[i % 6]);
      s.box([x, top, RAIL - .112], [v, top + .012, RAIL + .112], slats[(i + 1) % 6]);
    }
    for (const x of [left + .067, right - .066]) {
      for (const offset of [0, .044, -.044]) {
        const p = x + offset;
        s.tube([[p, top - .14, RAIL + .122], [p, top + .018, RAIL + .12],
          [p, top + .018, RAIL - .12], [p, top - .14, RAIL - .122], [p, top - .14, RAIL + .122]],
          .017, offset ? red : silk, 5);
      }
    }
  }
  const [x, y, z] = REEL;
  for (const u of [-.235, .235]) {
    s.tube([[x + u, top - .04, RAIL - .1], [x + u, y, z], [x + u, y - .34, RAIL]], .025, iron, 6);
    s.tube([[x + u, y, z], [x + u * .87, y, z]], .18, cane, 12, true);
  }
  s.tube([[x - .247, y, z], [x + .247, y, z]], .042, BRASS, 8, true);
  s.tube([[x - .21, y, z], [x + .21, y, z]], .111, red, 12);
  for (const u of [-.14, -.101, .009, .138])
    s.tube([[x + u, y, z], [x + u + .025, y, z]], .116, silk, 12);
  s.tube([[x - .261, y, z], [x - .261, y + .141, z], [x - .365, y + .141, z]], .023, burnt, 6, true);
  // The hands rest about 39 cm from the flyer’s feet, in front of
  // the winding drum. The pale grip has worn through at either end.
  const [, gy, gz] = GRIP;
  s.tube([[x - .312, gy, gz], [x + .312, gy, gz]], .034, cane, 8, true);
  s.tube([[x - .2, gy, gz], [x + .2, gy, gz]], .038, silk, 8);
  for (const u of [-.245, .245]) {
    s.tube([[x + u, gy, gz], [x + u, y, z]], .022, iron, 6);
    s.tube([[x + u - .025, gy, gz], [x + u + .025, gy, gz]], .036, red, 8);
  }
  s.tube([[POST[0], top - .14, RAIL], POST], .045, BRASS, 8, true);
  wire(s, POST, [x, y + .105, z], .056, .014, red);
  // The standing flyer holds the free end. Another wrap round a
  // belaying pin keeps it safe when the crowd goes home.
  s.tube([[192.6, top - .094, RAIL], [192.6, top - .094, RAIL + .228]], .027, cane, 6, true);
  s.tube([[192.6, top - .094, RAIL + .107], [192.6, top - .094, RAIL + .188]], .059, red, 8);
  wire(s, [192.6, top - .067, RAIL + .127], POST, .022, .011, silk);
}

export function sailCourt(s: Shape): void { groundMarks(s); spar(s); rub(s); }

// Glass-fronted dentists and the kitchen on the terrace. The red, cream
// and green shop fittings repeat on Water Gate and the lower arcades.
import * as THREE from 'three/webgpu';
import { Geo, S, V3 } from '../look/geo';
import { KITCHEN, TREATMENT } from '../places/stack/ward';
import { BOTH, CIRCLE, garment, JADE, LINEN, STEEL, TIMBER } from './hoist';
import { ivy } from './yard';
import { legends } from './plates';

const PI = Math.PI, RED = 0xa73119, BRASS = 0xb58c57, DARK = 0x242827, ROSE = 0x934138;
const WHITE = 0xefe7d5, MINT = 0x6ca39a, OAK = 0x614332, TILE = 0xb7cabb;

export function rowSigns(group: THREE.Group) {
  legends(group, [
    ['太平坊', 'Taiping Ward', 50, -15.914, 57.697, 6.391, 0, 'wine'],
    ['十八梯', 'Eighteen Steps', 50, -15.914, 56.826, 6.391, PI, 'jade'],
    ['診所', 'Clinic', 42, -25.739, -51.376, 5.456, 0, 'jade'],
    ['雲吞麵', 'Wonton noodles', KITCHEN.x, -26.882, -.618, 3.931, 0, 'wine'],
    ...TREATMENT.map(([x, z, d], i) => [
      ['牙科', '鑲牙補牙', '無痛脫牙', '洗牙'][i % 4], ['Dentistry', 'Dental repairs', 'Extractions', 'Hygiene'][i % 4],
      x + d * .736, -26.898, z, 3.679, d * PI / 2, (['jade','ink','wine','gold'] as const)[i % 4],
    ] as const),
  ]);
}

export function waterGate(g: Geo, lamp: Geo, phone: boolean) {
  for (const x of [45.51, 54.517]) {
    g.hex(RED).cyl(.238, .214, 5.412, 12, x, -20, 57.251);
    g.hex(STEEL).post(.562, .57, .582, x, -20, 57.251);
    for (const y of [-19.428, -19.21, -16.166, -15.542]) g.hex(BRASS).cyl(.261, .256, .098, 10, x, y, 57.251);
  }
  for (const [x, y, z, w] of [[50, -15.914, 57.251, 10.12], [42, -25.739, -51.832, 8.21]]) {
    g.at(x, y, z); lamp.at(x, y, z);
    g.hex(OAK).box(w, .483, .548, 0, .282);
    g.hex(RED).box(w * .696, 1.489, .831);
    g.hex(STEEL).box(w + .436, .157, 1.238, 0, .946);
    for (let i = -9; i <= 9; i++) {
      g.hex(BRASS).box(.159, .239, 1.393, i * w / 19, .938);
      g.hex(JADE).cyl(.131, .129, 1.452, 6, i * w / 19, 1.136, -.726, 'z');
    }
    for (const d of BOTH) {
      g.hex(BRASS).box(w * .742, .061, .951, 0, .81 * d);
      const u = d * w * .401;
      g.hex(OAK).tube([V3(u, .414, 0), V3(u, -.439, 0)], .024);
      g.hex(RED).cyl(.23, .23, .986, 9, u, -.947, 0);
      lamp.surf(S.gold).color(2.572, .376, .097).sphere(.392, u, -.456, 0, 12, 7, 1.12);
      if (y > -20) ivy(g, u, 1.071, .427, 1.874, 2.072, phone);
    }
    g.pop(); lamp.pop();
  }
  // Suspended water mains bend around the first row of shops.
  for (const d of BOTH) for (let j = 0; j < 3; j++) {
    const x = 50 + d * (3.427 + j * .31), y = -15.478 + j * .248;
    g.hex([RED, STEEL, JADE][j]).tube([V3(x, y, 61.82), V3(x, y, 44.843),
      V3(x - d * .741, y + .615, 43.681), V3(x - d * .741, y + .615, 23.87),
      V3(x, y, 22.683), V3(x, y, 13.097)], j ? .096 : .137, 8);
  }
}

export function dentistry(g: Geo, lamp: Geo, curtain: Geo, phone: boolean) {
  for (const [i, [x, z, d]] of TREATMENT.entries()) {
    const yaw = d * PI / 2, wall = i % 2 ? JADE : MINT, cover = i % 3 ? ROSE : 0x375363;
    g.at(x, -30, z, yaw); lamp.at(x, -30, z, yaw);
    g.hex(wall).box(6.08, 3.397, .191, 0, 1.671, -.582);
    g.hex(TILE).box(5.878, 1.73, .037, 0, 1.072, -.476);
    g.hex(WHITE).box(6.124, .183, 1.351, 0, 2.688);
    g.hex(wall).box(6.107, .787, 1.354, 0, 3.107);
    g.hex(STEEL).box(6.062, .326, 1.287, 0, .167);
    g.hex(wall).box(5.906, .396, .144, 0, .176, .604);
    g.hex(DARK).box(3.819, .993, .092, 0, 3.112, .642);
    for (const side of BOTH) {
      g.hex(STEEL).post(.152, 3.469, 1.329, side * 2.962);
      g.hex(BRASS).post(.049, 2.299, .087, side * 1.466, .291, .622);
      g.hex(WHITE).box(.901, 1.031, .319, side * 2.159, 1.739, -.277);
      g.hex(STEEL).box(.822, .843, .081, side * 2.159, 1.746, -.081);
      for (const n of [-1, 0, 1]) {
        g.hex(MINT).box(.843, .038, .244, side * 2.159, 1.638 + n * .263, -.019);
        if (phone && n < 1) continue;
        for (let k = -2; k <= 2; k++) {
          const u = side * 2.159 + k * .143;
          g.hex(k % 2 ? LINEN : 0xb17848).cyl(.047, .047, .123, 5, u, 1.661 + n * .263, .047);
          g.hex(BRASS).cyl(.038, .034, .043, 5, u, 1.784 + n * .263, .047);
        }
      }
      g.hex(wall).post(1.561, .564, .943, side * 2.124, .347);
      g.hex(WHITE).box(1.621, .089, .994, side * 2.124, .948);
      for (let j = 0; j < 4; j++) g.hex(BRASS).box(.223, .061, .047, side * 2.124, .438 + j * .117, .486);
    }
    // A reclining chair, heel stirrup, spittoon and articulated lamp.
    g.hex(STEEL).cyl(.387, .277, .093, 12, 0, .328);
    g.hex(BRASS).cyl(.171, .154, .402, 9, 0, .382);
    g.hex(cover).box(1.056, .166, .68, 0, .81);
    g.at(-.668, 1.194, 0, 0, 0, .414).hex(cover).box(.181, .934, .775);
    g.hex(STEEL).box(.117, .32, .164, 0, .512); g.hex(cover).box(.212, .229, .499, 0, .691).pop();
    g.at(.693, .694, 0, 0, 0, -.346).hex(cover).box(.573, .13, .682).pop();
    g.hex(WHITE).lathe([[.046, 0],[.067, .377],[.166, .431],[.209, .512],[.121, .452]], 9, .612, .653, .28);
    g.hex(STEEL).tube([V3(.932, 2.662, -.131), V3(.932, 2.186, -.131), V3(-.211, 2.376, .129), V3(-.485, 2.147, .119)], .047, 7);
    g.hex(MINT).cyl(.254, .131, .143, 9, -.478, 2.024, .117);
    lamp.surf(S.gold).color(.987, 2.263, 2.794).box(5.659, .043, .082, 0, 2.57, .41);
    lamp.color(2.44, 2.497, 1.867).cyl(.24, .226, .054, 10, -.478, 1.991, .117);
    // Gathered at the head of each window until the street blacks out.
    curtain.at(x, -27.384, z, yaw).surf(S.cloth).hex(i % 2 ? MINT : LINEN).grid(phone ? 20 : 34, 4, (u, v, out) =>
      out.set(5.853 * (u - .5), -2.234 * v, .516 + .068 * Math.sin(u * 61.1 + v)), 5.853, 2.234, true).pop();
    if (i % 3 === 0) ivy(g, 2.396, 3.718, .726, 1.231, 1.764, phone);
    g.pop(); lamp.pop();
  }
}

// The same counter and stockpot carry the physical stall, bowl sign and
// steam emitter in the city build. Ho hangs his menus on the bamboo frame.
export function kitchen(g: Geo, lamp: Geo, phone: boolean) {
  const { x, z, w, d } = KITCHEN;
  g.at(x, -30, z); lamp.at(x, -30, z).surf(S.gold);
  for (const h of BOTH) for (const s of BOTH) {
    const u = h * (w / 2 - .162), t = s * (d / 2 - .159);
    g.hex(RED).cyl(.127, .116, 3.264, 9, u, 0, t);
    for (const y of [.04, 1.141, 2.873, 3.093]) g.hex(BRASS).cyl(.142, .142, .083, 9, u, y, t);
    g.hex(STEEL).tube([V3(u, 3.198, t), V3(h * 1.476, 10.488, s * .781),
      V3(h * 3.348, 11.732, s * 2.053), V3(h > 0 ? 8.664 : -11.112, 13.186, s * 3.541)], .025, 5);
    g.hex(BRASS).tube([V3(u, 2.384, t), V3(u - h * .799, 3.183, t)], .042, 6);
  }
  for (const s of BOTH) {
    g.hex(OAK).box(7.128, .208, .232, 0, 3.152, s * 1.829);
    g.hex(BRASS).box(7.151, .046, .256, 0, 3.237, s * 1.829);
    g.hex(TIMBER).box(.186, .164, 4.071, s * 3.24, 3.158, 0);
    g.hex(BRASS).tube([V3(s * 3.455, 3.298, 1.884), V3(s * 3.455, 3.981, 0),
      V3(s * 3.455, 3.298, -1.884)], .046, 7);
    for (let j = -5; j <= 5; j++) {
      g.hex(j % 2 ? ROSE : LINEN).surf(S.cloth).grid(5, 6, (u,v,out) =>
        out.set(.648 * (j + u - .5), 4.062 - .771 * v - .031 * Math.sin(u * PI)
          - .075 * Math.sin(v * PI), s * 2.061 * v), .648, 2.2, true);
      if (s > 0) g.grid(5, 2, (u,v,out) => out.set(.648 * (j + u - .5),
        3.306 - (.194 + .052 * Math.sin(u * PI)) * v, 2.064 + .025 * Math.sin(u * CIRCLE)), .648, .254, true);
    }
    g.surf(S.bareMetal).hex(STEEL).cyl(.143, .131, .084, 8, s * 1.424, 3.017, .818);
    lamp.color(3.171, 1.651, .467).sphere(.143, s * 1.424, 2.972, .818, 8, 5, .85);
    for (let j = 0; j < 5; j++) {
      const u = s * (1.994 + .221 * j);
      g.hex(j === 1 ? RED : LINEN).post(.197, .741, .037, u, 2.193, 1.831);
      for (let n = 0; n < 5; n++) g.hex(j === 1 ? LINEN : DARK).box(n % 2 ? .073 : .108, .072, .011, u, 2.838 - n * .107, 1.854);
      g.hex(BRASS).cyl(.014, .014, .173, 5, u, 2.912, 1.832);
    }
  }
  g.hex(OAK).post(6.624, .923, .827, 0, 0, 1.306);
  for (let j = -6; j <= 6; j++) {
    g.hex(j % 2 ? TIMBER : 0x906138).post(.463, .688, .069, j * .496, .111, 1.737);
    g.hex(BRASS).box(.138, .036, .051, j * .496, .699, 1.782);
  }
  g.hex(LINEN).box(6.711, .076, .891, 0, .938, 1.319);
  g.hex(STEEL).lathe([[.772, 0], [.879, .316], [.886, 1.146], [.92, 1.198], [.89, 1.219], [.842, 1.219], [.831, 1.121]], 24, -.726, 0, -.451);
  g.hex(0xbb7727).cyl(.842, .84, .031, 24, -.726, 1.099, -.451);
  for (let i = 0; i < 9; i++) {
    const u = -2.842 + i * .697, t = 1.146 + .158 * Math.sin(i * 3.71);
    if (i === 3 || i === 7) {
      g.hex(RED).cyl(.094, .127, .174, 9, u, .983, t);
      for (let j = -4; j <= 4; j++) g.hex(TIMBER).tube([V3(u, 1.021, t), V3(u + j * .041, 1.456 - .039 * Math.cos(i + j), t + .048 * Math.sin(j))], .012, 4);
    } else if (i === 2 || i === 4) {
      for (const s of BOTH) {
        g.hex(s === 1 ? RED : JADE).cyl(.079, .079, .211, 9, u + s * .099, .984, t);
        g.hex(LINEN).cyl(.079, .024, .063, 8, u + s * .099, 1.195, t);
      }
    } else {
      const n = i % 3 === 0 ? 4 : 1;
      for (let j = 0; j < n; j++) {
        const y = .982 + j * .066;
        g.hex(WHITE).lathe([[.113, 0], [.132, .035], [.222, .124], [.239, .211], [.212, .211], [.18, .139], [.094, .061]], 11, u, y, t);
        g.hex(JADE).cyl(.235, .241, .016, 11, u, y + .183, t);
      }
      if (n > 1) continue;
      g.hex(0xc59839).cyl(.203, .205, .025, 10, u, 1.134, t);
      for (let j = -2; j <= 2; j++) g.hex(j === 0 ? 0x84984b : LINEN).sphere(.043, u + j * .056,
        1.161, t + Math.cos(j * 3.877) * .063, 7, 4, .674);
    }
  }
  if (!phone) {
    for (let j = 0; j < 3; j++) garment(g, -2.432 + .634 * j, 2.834, -1.754, .594, 1.239, j % 2 ? MINT : LINEN);
    ivy(g, 3.229, 3.314, -1.781, 1.047, 1.791, phone);
  }
  g.pop(); lamp.pop();
}

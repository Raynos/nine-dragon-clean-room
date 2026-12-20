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

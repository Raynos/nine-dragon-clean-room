// Walkable landings are measured in the same metres as the shops. Each
// set stays in Square-local coordinates until it is mounted in Steps.
import * as THREE from 'three/webgpu';
import { SQUARE_Y as F } from '../ground/atlas';
import { Geo, S, V3 } from '../look/geo';
import { COLUMNS, CONTROLS, PAPER_BENCH, PERCHES, TOWER, perchHold } from '../places/stack/steps';
import { trolleyPose } from '../places/stack/trolley';
import { BOTH, CIRCLE, JADE, LINEN, TIMBER } from './hoist';
import { hookEye, ivy } from './yard';
import { herbalists } from './herbalists';
import { legends } from './plates';

const DARK = 0x262523, OLD = 0x623728, RED = 0xa4331c, STEEL = 0x474d4c;
const GREEN = 0x30625a, BRASS = 0xb48449, GOLD = 0xe5b35e, SLATE = 0x615c57;
const PI = Math.PI;

export function signs(group: THREE.Group) {
  legends(group, [
    ['十八梯', 'Eighteen Steps', -68.297, 4.424, 79.06, 6.158, -PI / 2, 'wine'],
    ['十八梯', 'Eighteen Steps', -67.383, 4.424, 79.06, 6.158, PI / 2, 'wine'],
    ['修鞋', 'Fei · shoe repair', -85.913, 2.694, 89.483, 4.718, PI, 'gold'],
    ['送貨', 'Delivery rings', -80, 1.091, 76.078, 0.691, 0, 'jade'],
    ['放車', 'Release', -80, 1.091, 81.939, 0.691, PI, 'wine'],
    ['回程', 'Return', 56, -18.909, 73.031, 0.691, PI, 'jade'],
    ['水站', 'Fire buckets', -48, -3.026, 74.949, 1.571, 0, 'wine'],
    ['藥材', 'Medicinal herbs', -19.275, -7.519, 92.791, 2.501, PI/2, 'wine'],
    ['陳皮', 'Dried peel', -19.275, -7.519, 105.879, 2.501, PI/2, 'gold'],
    ['橋屋', 'Bridge House', -25.798, -6.362, 71, 4.203, PI/2, 'jade'],
    ['下梯', 'Lower flights', 5.92, -6.179, 68.96, 5.019, -PI / 2, 'wine'],
    ['上梯', 'Upper flights', 6.798, -6.179, 68.96, 5.019, PI / 2, 'jade'],
    ['十八梯', 'Eighteen Steps', 42.555, -14.905, 68.96, 5.708, PI / 2, 'wine'],
    ['蓄水池', 'Waterworks', 57.122, -13.117, 69.006, 4.061, -PI / 2, 'ink'],
  ]);
}

function boot(g: Geo, x: number, y: number, z: number, yaw: number, color: number) {
  g.at(x, y, z, yaw);
  g.hex(DARK).sphere(0.087, 0, 0.031, 0.067, 9, 4, 0.388, 1.096, 2.229);
  g.hex(color).sphere(0.089, 0, 0.091, 0.09, 9, 5, 0.821, 1.012, 1.91);
  g.cyl(0.098, 0.084, 0.286, 9, 0, 0.044, -0.043);
  g.hex(DARK).cyl(0.074, 0.074, 0.01, 9, 0, 0.325, -0.043);
  for (let i = 0; i < 4; i++) g.hex(GOLD).box(0.088, 0.019, 0.018, 0, 0.183 + i * 0.031, 0.043);
  g.pop();
}

function cobbler(g: Geo, phone: boolean) {
  g.at(-85.94, 0, 87.653, PI);
  g.hex(TIMBER).box(4.692, 0.151, 1.053, 0, 0.879);
  g.hex(OLD).box(4.544, 0.201, 1.036, 0, 0.687);
  for (const d of BOTH) {
    for (const e of BOTH) g.hex(OLD).post(0.137, 0.822, 0.141, 2.163 * d, 0, 0.426 * e);
    g.hex(STEEL).box(0.194, 0.053, 0.073, d * 0.858, 0.681, 0.535);
    g.hex(TIMBER).post(1.117, 0.577, 0.898, d * 1.517);
  }
  // Rows of repaired boots, paper tickets and the two metal lasts on
  // the customer's side of the bench. The counter faces Fei's queue.
  g.hex(OLD).post(5.018, 3.487, 0.187, 0, 0, -2.458);
  g.hex(RED).box(4.961, 1.378, 0.469, 0, 2.686, -2.136);
  for (let j = 0; j < 3; j++) {
    const y = 0.429 + 0.554 * j;
    g.hex(TIMBER).box(5.129, 0.107, 0.783, 0, y, -2.028);
    for (let k = -5; k <= 5; k++) {
      boot(g, k * 0.432 - 0.096, y + 0.053, -2.021, 0.316, [DARK, OLD, 0x83543f, 0x4f3e30][(j + k + 5) % 4]);
      if (!phone) boot(g, k * 0.432 + 0.102, y + 0.053, -2.057, 0.316, [DARK, OLD, 0x83543f, 0x4f3e30][(j + k + 5) % 4]);
      g.hex(LINEN).box(0.163, 0.066, 0.018, k * 0.432, y, -1.629);
    }
  }
  for (const d of BOTH) {
    const x = d * 2.331;
    g.hex(GREEN).post(0.103, 3.477, 0.103, x, 0, -1.7);
    g.hex(BRASS).cyl(0.13, 0.13, 0.08, 8, x, 2.317, -1.7);
    g.hex(LINEN).box(0.639, 0.064, 0.476, d * 1.729, 0.981, 0.121);
    for (let i = 0; i < 4; i++)
      g.hex(i ? OLD : RED).box(0.493, 0.061, 0.331, 1.769 * d, 1.059 + 0.066 * i);
    g.hex(STEEL).cyl(0.149, 0.115, 0.116, 10, d * 0.446, 0.956, 0.141);
    g.cyl(0.044, 0.042, 0.196, 7, d * 0.446, 1.057, 0.143);
    boot(g, d * 0.451, 1.213, 0.141, PI / 2 - d * 0.222, 0x98482b);
  }
  g.at(1.097, 0.991, 0.251, 0.561).hex(TIMBER).cyl(0.024, 0.031, 0.463, 8, -0.235, 0, 0, 'x');
  g.hex(STEEL).box(0.096, 0.082, 0.199, 0.21).pop();
  g.hex(DARK).tube([V3(-1.319, 0.977, -0.216), V3(-1.324, 1.89, -0.306), V3(-1.003, 2.101, 0.08)], 0.031);
  g.hex(JADE).cyl(0.234, 0.071, 0.18, 10, -1, 1.925, 0.086);
  g.surf(S.emissive).color(2.379, 1.698, 0.819).sphere(0.103, -1, 1.915, 0.086).surf(S.concrete);
  ivy(g, 2.432, 3.634, -1.327, 1.113, 2.15, phone);
  g.pop();
}

export function head(g: Geo, phone: boolean) {
  cobbler(g, phone);
  // The two levers and the ring ticket box face the trolley, leaving
  // the edge of the grade open when a cart is sent down without a rider.
  for (let j = 0; j < 3; j++) {
    const [x, y, z] = CONTROLS[j];
    g.at(x, y, z, j === 1 ? 0 : PI);
    g.hex(STEEL).post(0.639, 0.171, 0.541);
    g.hex(j === 0 ? RED : GREEN).post(0.514, 0.943, 0.424, 0, 0.171);
    g.hex(BRASS).box(0.718, 0.412, 0.596, 0, 1.137);
    g.hex(DARK).box(0.483, 0.41, 0.043, 0, 0.601, 0.219);
    if (j === 1) {
      for (let k = 0; k < 3; k++) g.hex(LINEN).box(0.31, 0.037, 0.027, 0, 0.53 + k * 0.073, 0.241);
    } else {
      g.hex(STEEL).tube([V3(0, 0.626, 0.219), V3(0, 0.839, 0.391)], 0.031, 7);
      g.hex(j === 0 ? RED : GOLD).cyl(0.053, 0.053, 0.343, 9, -0.172, 0.837, 0.391, 'x');
    }
    g.hex(DARK).cyl(0.139, 0.139, 0.101, 9, 0, 1.341);
    g.pop();
  }
}

export function bridges(g: Geo, phone: boolean) {
  for (const [i, [x, z]] of COLUMNS.entries()) {
    const y = trolleyPose(x, 'low').y - F;
    g.at(x, y, z);
    g.hex(RED).cyl(0.264, 0.226, 5.841, 12, 0, -0.162);
    g.hex(SLATE).post(0.636, 0.899, 0.646, 0, -0.143);
    g.hex(OLD).box(0.776, 0.362, 0.798, 0, 5.208);
    for (const h of [0.762, 0.938, 4.091, 4.188, 4.862]) g.hex(BRASS).cyl(0.294, 0.294, 0.093, 12, 0, h);
    for (const d of BOTH) {
      g.hex(RED).tube([V3(0, 4.517, 0), V3(0, 5.276, d * 1.119)], 0.131, 4);
      g.hex(GOLD).box(0.731, 0.16, 0.159, 0, 5.192, d * 0.552);
    }
    g.pop();
    if (i % 2) continue;
    const length = COLUMNS[i + 1][1] - z;
    g.at(x, y, z + length / 2);
    g.hex(GREEN).box(0.984, 0.387, length + 1.635, 0, 5.323);
    g.hex(OLD).box(1.429, 0.18, length + 2.068, 0, 5.539);
    g.hex(BRASS).box(1.544, 0.064, length + 2.172, 0, 5.671);
    if (i !== 2) {
      g.hex(RED).box(0.816, 1.551, length * 0.735, 0, 4.39);
      g.hex(OLD).box(0.861, 0.17, length * 0.768, 0, 3.572);
      g.hex(GOLD).box(0.823, 0.059, length * 0.762, 0, 3.452);
    }
    for (const d of BOTH) {
      for (const e of BOTH) {
        const u = d * 0.597, v = e * (length * .5 - .561);
        g.hex(STEEL).cyl(0.019, 0.019, 0.674, 6, u, 4.536, v);
        g.hex(BRASS).cyl(0.154, 0.154, 0.914, 9, u, 3.722, v);
        g.surf(S.emissive).color(2.883, 0.341, 0.089).sphere(0.336, u, 4.189, v, 10, 6, 1.198).surf(S.concrete);
        for (let k = -2; k <= 2; k++)
          g.hex(RED).cyl(0.342 - k * k * .017, 0.342 - k * k * .017, 0.023, 10, u, 4.177 + k * .084, v, 'y', false);
        if (i !== 2 && d * e > 0) ivy(g, u, 5.591, v + e * 0.939, 1.627, 2.093, phone, PI / 2 * d);
      }
    }
    for (let k = -5; k <= 5; k++) {
      const p = length / 11 * k;
      g.hex(RED).box(1.88, .113, .096, 0, 5.629, p);
      g.hex(JADE).box(1.867, 0.106, 0.106, 0, 5.753, p);
    }
    g.pop();
  }
  for (const [i, p] of PERCHES.entries()) {
    const [x, z, w, depth, y, side] = p, [ax, ay, az] = perchHold(p);
    hookEye(g, ax, ay - F, az, side < 0 ? PI : 0);
    g.at(x, y, z, side < 0 ? PI : 0);
    for (const d of BOTH) {
      g.hex(STEEL).box(w, 0.171, 0.103, 0, -0.229, d * depth * .5);
      g.hex(RED).box(w, 0.053, 0.119, 0, -0.153, d * depth * .5);
      g.hex(BRASS).box(0.151, 0.186, depth + 0.097, d * (w * .5 - .39), -.322);
      g.hex(OLD).tube([V3(d * (w * .5 - .39), -.328, depth * 0.463),
        V3(d * (w * .5 - .39), -1.917, -depth * .513)], 0.106, 5);
      g.hex(STEEL).box(0.101, 0.566, 0.087, d * 1.186, -0.526, depth * .49);
    }
    g.surf(S.emissive).color(1.766, 1.176, 0.58).box(2.494, 0.051, 0.067, 0, -0.461, depth * 0.477).surf(S.concrete);
    ivy(g, w * .37, -0.35, depth * .51, 1.15, i % 2 ? 1.856 : 1.46, phone);
    g.pop();
  }
}

export function waterworks(g: Geo, phone: boolean) {
  const cx = 60.653, cz = 69.006, y = -20;
  for (const [x, z] of TOWER) {
    g.at(x, y, z);
    g.hex(SLATE).post(0.434, 0.536, 0.45);
    g.hex(GREEN).post(0.319, 5.187, 0.29);
    for (const h of [0.541, 0.688, 3.78, 4.079, 4.891]) g.hex(BRASS).box(.431, .093, .451, 0, h);
    for (const [a, c] of [[(cx - x) * .741, 0], [0, (cz - z) * .668]])
      g.hex(OLD).tube([V3(0, 3.021, 0), V3(a, 5.12, c)], .094, 4);
    g.pop();
  }
  g.at(cx, y, cz);
  g.hex(STEEL).box(5.929, 0.27, 6.01, 0, 4.868);
  g.hex(0x92703c).lathe([[0.084, 4.97], [2.796, 4.972], [3.28, 5.459], [3.28, 8.689], [2.91, 9.086], [0.013, 9.176]], 44);
  for (let i = 0; i < 32; i++) {
    g.at(0, 0, 0, i * CIRCLE / 32);
    g.hex(i % 3 ? 0xa8793b : 0xb98648).box(0.623, 3.219, 0.081, 0, 7.054, 3.246);
    if (!phone || i % 2 === 0) for (const h of [5.439, 6.42, 7.474, 8.563])
      g.hex(BRASS).sphere(0.067, 0, h, 3.302, 6, 4);
    g.pop();
  }
  for (const h of [5.392, 6.362, 7.423, 8.514]) g.hex(STEEL).cyl(3.306, 3.306, 0.116, 44, 0, h, 0, 'y', false);
  g.hex(RED).box(0.148, 1.215, 4.319, -3.421, 6.883);
  for (const d of BOTH) {
    g.hex(BRASS).box(2.227, 0.118, 0.114, -2.626, 6.878, 1.696 * d);
    g.hex(STEEL).tube([V3(2.317, 8, 1.461 * d), V3(2.317, 8, d * 3.669),
      V3(2.317, 7.611, d * 4.028), V3(2.317, 4.961, d * 4.028), V3(2.317, 4.446, d * 3.15),
      V3(2.317, 4.012, d * 2.512), V3(2.317, 0.041, d * 2.512)], 0.156, 9);
  }
  g.pop();
  // The ceramic number and bowl are furnished by the chapter.
  g.at(59, -20, 77.833, PI);
  g.hex(DARK).post(3.111, 3.497, 0.271);
  for (const d of BOTH) {
    g.hex(RED).post(0.173, 3.572, 0.263, d * 1.438, 0, 0.156);
    g.hex(OLD).post(1.274, 3.182, 0.147, d * 0.647, 0, 0.119);
    g.hex(TIMBER).box(1.029, 1.263, 0.033, d * 0.65, 0.918, 0.2);
    for (const h of [0.339, 1.589, 2.951]) g.hex(BRASS).box(0.288, 0.103, 0.081, d * 1.177, h, 0.231);
    g.hex(BRASS).cyl(0.078, 0.078, 0.075, 8, d * 0.233, 1.346, 0.196, 'z');
  }
  g.hex(GREEN).box(3.672, 0.143, 0.84, 0, 3.436, 0.229);
  g.surf(S.emissive).color(2.317, 1.648, 0.752).box(2.593, 0.062, 0.091, 0, 3.31, 0.459).surf(S.concrete);
  g.pop();
}

// Narrow terraces at the edge of each flight. A door has a level sill
// on one step, longer shutters run back into the hill behind it.
// Stack all the deliveries below the working surface. Only the paste and
// a bundle of split cane touch the rear corners of the worn board.
function paperBench(g: Geo, phone: boolean) {
  const {x,y,z,h,w,d} = PAPER_BENCH;
  g.at(x,y,z,-PI/2);
  for (const side of BOTH) for (const end of BOTH) {
    g.hex(OLD).post(.102,h-.064,.096,end*.636,0,side*.556);
    g.hex(BRASS).post(.119,.127,.104,end*.636,0,side*.556);
  }
  g.hex(TIMBER).box(d-.031,.067,w-.079,0,.192);
  g.hex(GREEN).box(d-.073,.271,w-.143,0,.637);
  for (const side of BOTH) {
    g.hex(OLD).box(.674,.223,.063,.348*side,.641,.578);
    g.hex(GOLD).box(.179,.056,.041,.348*side,.669,.612);
    for(let j=0;j<4;j++) {
      g.hex(j%2 ? RED : LINEN).box(.527,.061,.697,.291*side,.257+j*.065,.183);
    }
    g.hex(BRASS).box(.044,.27,.721,.291*side,.347,.186);
  }
  g.hex(OLD).box(d,.083,w,0,h-.0415);
  for(const side of BOTH) g.hex(BRASS).box(.201,.091,.039,.612*side,h-.047,.621);
  g.hex(LINEN).cyl(.111,.114,.143,9,-.578,h,-.486);
  g.hex(GREEN).cyl(.118,.119,.031,9,-.578,h+.082,-.486);
  g.hex(OLD).tube([V3(-.58,h+.088,-.486),V3(-.633,h+.33,-.499)],.017,4);
  for(let j=0;j<(phone?3:7);j++) {
    g.hex(j%2?TIMBER:GOLD).cyl(.016,.014,.639,5,-.289,h+.018+(j%2)*.015,-.592+j*.019,'x');
  }
  g.pop();
}

export function terraces(g: Geo, phone: boolean) {
  paperBench(g, phone);
  herbalists(g, phone);
  for (const [n, z, direction, xs] of [
    [0, 74.081, 1, [-63.811, -59.252, -54.693, -50.134, -45.575, -41.016, -37.41, -28.62]],
    [1, 83.917, -1, [-54.401, -49.842, -45.283, -40.724, -36.165, -31.606]],
    [2, 64.091, 1, [8.957, 13.516, 18.075, 22.634, 27.193, 31.752, 36.311, 40.87]],
    [3, 73.914, -1, [8.958, 13.517, 18.076, 29.302, 33.861, 38.42]],
  ] as const) {
    for (const [j, x] of xs.entries()) {
      const y = trolleyPose(x, 'low').y - F;
      const c = [RED, 0x385c57, 0x705342, 0x544944, 0x746045][(j + n) % 5];
      g.at(x, y, z, direction > 0 ? 0 : PI);
      g.hex(DARK).box(3.959, 3.632, .11, 0, 1.119, .079);
      g.hex(c).box(3.591, 2.819, .083, 0, 1.235, .167);
      g.hex(OLD).box(4.181, .283, .407, 0, 2.981, .229);
      for (const d of BOTH) {
        g.hex(c).post(.157, 3.627, .251, 1.887 * d, -.576, .141);
        g.hex(BRASS).box(.199, .266, .298, 1.887 * d, .853, .143);
      }
      if ((j + n) % 3 === 0) {
        for (let k = 0; k < 13; k++)
          g.hex(k % 3 ? SLATE : STEEL).box(3.546, .181, .085, 0, .121 + k * .196, .209);
        g.hex(RED).box(.642, 1.119, .058, 1.093, 1.482, .259);
        for (let k = -2; k <= 2; k++) g.hex(LINEN).box(.328, .059, .011, 1.091, 1.491 + k * .181, .294);
      } else {
        g.hex(0x262e31).box(3.427, 1.746, .092, 0, 1.648, .189);
        for (let k = -3; k <= 3; k++) {
          g.hex(TIMBER).box(.06, 1.822, .084, .543 * k, 1.648, .274);
          if ((j + n + k) % 3) g.surf(S.emissive).color(.887, .496, .211).box(.458, .397, .056, .543 * k, 2.253, .218).surf(S.concrete);
        }
        for (const h of [.899, 2.007, 2.533]) g.hex(BRASS).box(3.573, .074, .116, 0, h, .273);
        for (let k = -2; k <= 2; k++) {
          const u = k * .624;
          g.hex(j % 2 ? OLD : GREEN).post(.574, .16, .304, u, .914, .314);
          g.hex(GREEN).leaves(.242, u, 1.211, .333, phone ? 6 : 12, .178, 1.124, 41 * j + 37 * n + k);
        }
        if (!phone) ivy(g, 1.418, 3.085, .37, .819, 1.041, false);
      }
      if ((j + n) % 4 === 1) {
        g.hex(STEEL).cyl(.031, .031, .754, 6, -.808, 2.092, .417);
        g.hex(RED).cyl(.193, .191, .779, 9, -.808, 1.741, .417);
        g.surf(S.emissive).color(2.339, .442, .133).sphere(.279, -.808, 2.136, .419, 9, 5, 1.26).surf(S.concrete);
      }
      g.pop();
    }
  }
  hookEye(g, -10, -5.776, 91.774);
  // Medicine balcony and the covered arcade past the family's queue.
  for (const x of [-19.64, 3.145]) {
    g.hex(RED).box(.217, .221, 19.27, x, -6.316, 100.618);
    for (let i = 0; i < 12; i++) g.hex(BRASS).box(2.79, .117, .129, x < 0 ? x - .688 : x + .864, -6.383, 92.47 + i * 1.474);
  }
  g.hex(OLD).box(27.109, .213, .231, -8, -6.318, 90.982);
  for (const x of [-18.377, -5.67, 1.388]) ivy(g, x, -6.273, 91.396, 2.116, 1.427, phone);
  // Lantern forms strung up to dry over the workshop.
  for (let i = 0; i < 7; i++) {
    const x = -.952 + .862 * i, z = 90.542 + (i % 2);
    const y = -7.109 + .213 * Math.cos(i * 4.651);
    g.hex(STEEL).cyl(.017, .017, -6.19 - y, 5, x, y, z);
    g.hex(RED).cyl(.172, .172, .849, 9, x, y - .422, z);
    if (i % 2) g.surf(S.emissive).color(1.911, .429, .173).sphere(.344, x, y, z, 10, 6, 1.073).surf(S.concrete);
    for (let k = 0; k < 9; k++) {
      const a = k * CIRCLE / 9;
      g.hex(BRASS).tube(Array.from({ length: 7 }, (_, j) => {
        const r = .162 + .192 * Math.sin(j * PI / 6);
        return V3(x + r * Math.cos(a), y - .397 + .132 * j, z + r * Math.sin(a));
      }), .012, 4);
    }
  }
}

// Each piece of stock is drawn on a level shelf, including the stands on
// the way down. Local +Z is the customer side of a stall.
import * as THREE from 'three/webgpu';
import { Geo, S, V3 } from '../look/geo';
import { BARROWS, BOLTS, clothY, rampY } from '../places/stack/market';
import { AMBER, BOTH, garment, JADE, LINEN, OXIDE, STEEL, TIMBER } from './hoist';
import { ivy } from './yard';

const PI = Math.PI, NIGHT = 0x202a2b, BRASS = 0xb49148, BLACK = 0x34231f;
const SILK = [0xcd5027, 0x347b80, 0xd3af7a, 0x9c212b, 0x334b6d, 0xf4bb50, 0x547b52, 0xe17758, 0x742c3f];
const rand = (i: number) => { const n = Math.sin(i * 31.784 + 0.427) * 839.207; return n - Math.floor(n); };

function shade(g: Geo, y: number, z: number, dye: number, phone: boolean) {
  const thread = (u: number, v: number, out: THREE.Vector3) => {
    const sag = Math.sin(PI * u), crease = Math.sin(v * 13.7 + u * 1.84 + z);
    out.set(-92 + u * 8, y + 4.997 - sag * (0.722 + 0.192 * crease + 0.109 * Math.sin(u * 4.761))
      + 0.047 * Math.sin(v * 23.35) - v * 0.229, z - 1.77 + 3.87 * v + sag * 0.317);
  };
  g.hex(SILK[dye]).surf(S.cloth).grid(phone ? 8 : 14, phone ? 10 : 20, thread, 8, 3.7, true);
  for (const v of [0, 1]) {
    const hem = Array.from({ length: 15 }, (_, i) => {
      const p = V3(0, 0, 0); thread(i / 14, v, p); return p;
    });
    g.hex(AMBER).tube(hem, 0.025, 4);
  }
  g.surf(S.concrete);
}

export function textiles(g: Geo, phone: boolean) {
  for (const [i, z] of BOLTS.entries()) {
    const y = clothY(z);
    shade(g, y, z - 2.13, [3, 4, 5, 1, 3, 6, 4, 7, 2][i], phone);
    for (const d of BOTH) {
      if (d < 0 && z > 47 && z < 55) continue;
      g.at(-88 - d * 3.31, y, z, d * PI / 2);
      const seed = 19 * i + d + 1;
      g.hex(BLACK).box(4.566, 3.09, 0.113, 0, 1.031, -0.531);
      g.hex(TIMBER).box(4.55, 1.024, 1.172, 0, 0.103);
      for (const x of [-2.211, 2.211]) {
        g.hex(BLACK).post(0.153, 3.096, 1.19, x, -0.456);
        g.hex(BRASS).post(0.056, 2.594, 0.032, x, 0.012, 0.609);
      }
      for (const h of [0.46, 1.837, 2.496]) {
        g.hex(BLACK).box(4.539, 0.102, 1.194, 0, h);
        g.hex(AMBER).box(4.523, 0.033, 0.049, 0, h, 0.582);
      }
      g.surf(S.emissive).color(1.99, 1.217, 0.451).box(3.951, 0.023, 0.063, 0, 2.427, 0.449).surf(S.concrete);
      // Standing wooden cores with paper twine, and folded stock above.
      for (let j = 0; j < 10; j++) {
        const u = seed + j, x = (j - 4.5) * 0.421, r = 0.147 + 0.047 * rand(u);
        const h = 0.817 + 0.352 * rand(u + 3), paint = SILK[u % SILK.length];
        g.at(x, 0.512, j % 2 ? 0.109 : 0.297, 0, -0.097 * rand(u), 0.088 * (rand(u + 10) - 0.5));
        g.hex(TIMBER).cyl(r * 0.51, r * 0.51, h + 0.067, 6);
        g.hex(paint).surf(S.cloth).cyl(r, r, h, phone ? 6 : 9);
        g.hex(j % 3 ? LINEN : BRASS).cyl(r + 0.004, r + 0.004, 0.069, phone ? 6 : 9, 0, h * 0.715, 0, 'y', false);
        g.hex(paint).box(r * 1.49, h * 0.48, 0.031, 0, h * 0.352, r);
        if (!phone) g.hex(LINEN).box(r * 1.49, 0.032, 0.039, 0, h * 0.183, r);
        g.pop();
        if (j % 2) continue;
        for (let k = 0; k < 4; k++)
          g.hex(SILK[(u + k * 2) % SILK.length]).box(0.757, 0.119, 0.851, x + 0.209, 1.956 + k * 0.124, rand(u + k) * 0.113);
        g.hex(LINEN).box(0.14, 0.129, 0.031, x + 0.29, 1.983, 0.553);
      }
      g.surf(S.concrete);
      g.hex(STEEL).cyl(0.034, 0.034, 4.552, 6, -2.276, 3.619, 0.476, 'x');
      for (const side of BOTH) g.cyl(0.034, 0.034, 1, 6, side * 2.168, 3.619, -0.524, 'z');
      for (let j = -2; j <= 2; j++) garment(g, j * 0.803, 3.597, 0.488, 0.789, 0.72 + 0.31 * rand(seed + j), SILK[(seed + j + 10) % SILK.length]);
      g.pop();
    }
  }
  // The turn towards Goldfish Landing is the only break in the racks.
  // Two climbing handrails throw a line of light up into the next street.
  for (const side of BOTH) {
    const z = 52.5 + 2.385 * side;
    for (const [offset, r] of [[0.733, 0.051], [0.471, 0.022], [2.797, 0.068]]) {
      g.hex(offset > 2 ? OXIDE : BRASS).tube([V3(-84, 2 + offset, z), V3(-76, 6 + offset, z)], r);
      for (let x = -83.8; x <= -76.12; x += 1.5)
        g.hex(STEEL).cyl(0.029, 0.029, 0.19, 6, x, 2 + (x + 84) * 0.5 + offset, z - 0.095, 'z');
    }
    for (let j = 0; j < 5; j++) {
      const x = -83.34 + j * 1.496, y = 2 + (x + 84) * 0.5;
      g.at(x, y + 1.874, z - side * 0.061, side < 0 ? 0 : PI);
      g.hex(OXIDE).box(1.041, 1.393, 0.059);
      g.hex(NIGHT).box(0.93, 1.29, 0.084);
      g.hex(BRASS).box(0.383, 0.736, 0.151);
      g.surf(S.emissive).color(1.79, 0.877, 0.186).box(0.216, 0.609, 0.066, 0, 0, 0.08).surf(S.concrete);
      for (let k = -1; k < 2; k++) g.box(0.28, 0.029, 0.019, 0, k * 0.169, 0.12);
      g.pop();
    }
  }
}

function stock(g: Geo, phone: boolean, seed: number) {
  const fruit = [0xf19426, 0x71ac49, 0xd62c1c, 0xf0c34c, 0xba603f, 0xa8d092][seed % 6];
  g.hex(TIMBER).box(0.908, 0.179, 0.798, 0, 0.084);
  for (const d of BOTH) g.hex(0xc49a5b).box(0.959, 0.069, 0.051, 0, 0.201, d * 0.386).box(0.056, 0.104, 0.809, d * 0.45, 0.202);
  g.hex(BLACK).box(0.332, 0.154, 0.039, 0, 0.159, 0.42);
  for (let j = 0; j < 3; j++) g.hex(LINEN).box(0.043, 0.073 + j * 0.011, 0.014, j * 0.079 - 0.08, 0.174, 0.444);
  for (let j = 0; j < (phone ? 7 : 11); j++) {
    const r = 0.108 + 0.038 * rand(seed + j), x = j >= 8 ? (j - 9) * 0.232 : (j % 4 - 1.5) * 0.195;
    const y = 0.231 + r * 0.31 + (j >= 8 ? 0.16 : 0), z = j >= 8 ? 0 : j < 4 ? -0.133 : 0.14;
    g.hex(fruit).sphere(r, x, y, z, phone ? 5 : 7, phone ? 3 : 4, seed % 3 ? 1 : 1.27, 0.917);
    if (j >= 6) g.hex(0x406e36).sphere(0.074, x + 0.027, y + r, z, 5, 3, 0.41, 1.17);
  }
}

export function barrows(g: Geo, phone: boolean) {
  for (const [i, x] of BARROWS.entries()) {
    g.at(x, rampY(x), 17.12, PI);
    g.hex(BLACK).box(5.184, 1.312, 1.615, 0, 0.191);
    for (let j = -6; j <= 6; j++)
      g.hex(j % 3 ? TIMBER : 0x73503b).box(0.381, 1.397, 0.05, j * 0.395, 0.16, 0.789);
    for (const d of BOTH) {
      g.hex(STEEL).cyl(0.381, 0.381, 0.089, 14, d * 1.74, 0.316 + d * 0.32, 0.755, 'z');
      g.hex(AMBER).cyl(0.288, 0.288, 0.061, 12, d * 1.74, 0.316 + d * 0.32, 0.814, 'z');
      g.hex(BLACK).cyl(0.114, 0.114, 0.072, 9, d * 1.74, 0.316 + d * 0.32, 0.847, 'z');
      for (const side of BOTH) {
        g.hex(0x743927).post(0.113, 2.713, 0.117, d * 2.479, 0.933, side * 0.721);
        g.hex(BRASS).post(0.173, 0.281, 0.179, d * 2.479, 1.04, side * 0.721);
      }
    }
    g.hex(LINEN).box(5.191, 0.188, 1.656, 0, 0.906);
    g.hex(NIGHT).box(5.19, 2.711, 0.132, 0, 2.327, -0.732);
    for (let j = -2; j <= 2; j++) {
      g.at(j * 0.961, 1.018, 0.371, 0, 0.229);
      stock(g, phone, i * 3 + j + 4);
      g.pop();
    }
    for (const h of [1.741, 2.579]) {
      g.hex(TIMBER).box(4.883, 0.097, 0.616, 0, h, -0.426);
      g.surf(S.emissive).color(2.314, 1.189, 0.472).box(4.509, 0.021, 0.078, 0, h - 0.062, -0.19).surf(S.concrete);
      for (let j = -5; j <= 5; j++) {
        const hue = [0x8a4830, 0x6d824d, 0xc1b58a, 0x677674, 0xb67141][(j + 5 + i) % 5];
        const r = 0.128 + rand(j + i * 9) * 0.042, b = 0.154 + rand(h * i + j) * 0.189;
        g.hex(hue).lathe([[r * 0.82, 0], [r, b], [r * 0.61, b + 0.113], [r * 0.61, b + 0.178]], phone ? 6 : 9, j * 0.421, h + 0.05, -0.414);
        g.hex(LINEN).box(0.117, 0.139, 0.031, j * 0.421, h + b, -0.414 + r);
        g.hex(BRASS).cyl(r * 0.77, r * 0.77, 0.062, 7, j * 0.421, h + b + 0.228, -0.414);
      }
    }
    g.hex(STEEL).cyl(0.034, 0.034, 5.194, 6, -2.597, 3.351, 0.714, 'x');
    for (let j = -3; j <= 3; j++) garment(g, j * 0.689, 3.346, 0.731, 0.675, 0.563 + rand(i + j) * 0.156, i % 2 ? JADE : OXIDE);
    if (i % 2) ivy(g, -1.83, 2.86, 0.589, 0.871, 0.91, phone);
    g.pop();
  }
}

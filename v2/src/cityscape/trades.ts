// Each piece of stock is drawn on a level shelf, including the stands on
// the way down. Local +Z is the customer side of a stall.
import * as THREE from 'three/webgpu';
import { Geo, S, V3 } from '../look/geo';
import { BARROWS, BOLTS, POSTS, clothY, rampY } from '../places/stack/market';
import { AMBER, BOTH, garment, JADE, LINEN, OXIDE, STEEL, TIMBER } from './hoist';
import { ivy } from './yard';
import { dining } from './dining';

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

// Glass benders' centre lines for 西市. Bend the long strokes around the
// drum as well as the short ones so they do not run back into the metal.
const letters = [
  [[0.04, 0.944, 0.955, 0.944], [0.129, 0.041, 0.129, 0.681, 0.881, 0.681, 0.881, 0.041],
    [0.148, 0.102, 0.859, 0.102], [0.403, 0.929, 0.403, 0.488, 0.364, 0.361, 0.241, 0.253],
    [0.612, 0.931, 0.612, 0.431, 0.635, 0.372, 0.789, 0.372]],
  [[0.466, 0.983, 0.551, 0.84], [0.038, 0.796, 0.962, 0.796], [0.51, 0.796, 0.51, 0.023],
    [0.168, 0.184, 0.168, 0.586, 0.849, 0.586, 0.849, 0.209, 0.714, 0.209]],
];

function drum(g: Geo, cx: number, cy: number, cz: number, phone: boolean) {
  // Suspended from a riveted channel, with a radial cage and chains.
  g.at(cx, cy, cz);
  g.hex(NIGHT).box(0.181, 0.427, 11.894, 0, 1.464);
  g.hex(0x6c5950).box(0.571, 0.092, 11.894, 0, 1.209).box(0.57, 0.091, 11.894, 0, 1.712);
  for (const d of BOTH) {
    g.hex(OXIDE).cyl(0.14, 0.14, 11.61, 9, d * 0.41, 1.46, -5.805, 'z');
    for (let j = -5; j <= 5; j++) g.hex(BRASS).cyl(0.166, 0.166, 0.07, 9, d * 0.41, 1.46, j, 'z');
    for (const e of BOTH) g.hex(NIGHT).tube([V3(d * 0.119, 1.241, e * 1.08), V3(d * 0.823, 0.606, e * 1.216)], 0.029);
  }
  g.hex(0x15513e).cyl(1.574, 1.574, 1.331, 48, 0, -0.666);
  g.hex(BRASS).cyl(1.31, 1.493, 0.128, 40, 0, -0.768);
  g.hex(NIGHT).cyl(1.268, 1.227, 0.127, 36, 0, -0.798);
  for (const d of BOTH) {
    g.hex(BRASS).cyl(1.628, 1.628, 0.068, 48, 0, -0.034 + d * 0.658);
    g.surf(S.emissive).color(0.046, 1.16, 0.533).cyl(1.592, 1.592, 0.018, 48, 0, d * 0.588, 0, 'y', false).surf(S.concrete);
  }
  for (let j = 0; j < 16; j++) {
    g.at(0, 0, 0, j * PI / 8 + PI / 4);
    g.hex(BRASS).box(0.051, 0.064, 1.344, 0, -0.81, 0.724);
    g.hex(0x46352c).cyl(0.074, 0.074, 0.153, 7, 0, -0.896, 1.318);
    g.surf(S.emissive).color(3.21, 1.651, 0.547).sphere(0.081, 0, -0.901, 1.318, 6, 4).surf(S.concrete);
    if (j % 4 === 0) g.hex(BRASS).box(0.085, 1.27, 0.081, 0, 0, 1.578);
    g.pop();
  }
  g.surf(S.emissive).color(0.542, 4.8, 2.12);
  for (let side = 0; side < 4; side++) for (const [j, letter] of letters.entries()) {
    for (const line of letter) {
      const path: THREE.Vector3[] = [];
      for (let i = 0; i + 2 < line.length; i += 2) {
        const n = Math.max(1, Math.ceil(Math.abs(line[i + 2] - line[i]) * 5));
        for (let k = i ? 1 : 0; k <= n; k++) {
          const u = line[i] + (line[i + 2] - line[i]) * k / n;
          const v = line[i + 1] + (line[i + 3] - line[i + 1]) * k / n;
          const a = side * PI / 2 + (u + 1.143 * j - 1.07) * 0.629;
          path.push(V3(Math.sin(a) * 1.631, (v - 0.5) * 1.029, Math.cos(a) * 1.631));
        }
      }
      g.tube(path, 0.032, phone ? 5 : 7, true);
    }
  }
  g.surf(S.concrete).pop();
}

function post(g: Geo, x: number, y: number, z: number, h: number) {
  g.at(x, y, z);
  g.hex(OXIDE).cyl(0.198, 0.179, h, 12);
  g.hex(NIGHT).box(0.553, 0.416, 0.557, 0, 0.211);
  g.hex(TIMBER).box(0.527, 0.213, 0.571, 0, h - 0.177);
  for (const y of [0.414, 0.583, h - 0.738, h - 0.493]) g.hex(BRASS).cyl(0.238, 0.238, 0.093, 10, 0, y);
  for (const d of BOTH) g.hex(0x7b241a).tube([V3(0, h - 0.893, 0), V3(d * 0.696, h - 0.124, 0)], 0.103, 4);
  g.pop();
}

export function gate(g: Geo, phone: boolean) {
  drum(g, -76.763, 9.427, 14.971, phone);
  drum(g, -35.267, rampY(-35.267) + 5.172, 12.974, phone);
  for (let i = 0; i < 6; i++) {
    const x = -94.532 + 6.437 * i;
    if (i < 5) {
      g.hex(TIMBER).box(6.461, 0.321, 0.323, x + 3.218, 8.697, 11.28);
      g.hex(AMBER).box(6.447, 0.046, 0.358, x + 3.218, 8.719, 11.28);
    }
    if (i % 2) ivy(g, x + 0.764, 9.013, 11.48, 1.748, 1.703, phone);
  }
  for (const [x, z, h] of POSTS) post(g, x, 5, z, h);
  g.hex(0x702a1d).box(34.565, 0.478, 0.422, -75.164, 9.169, 19.671);
  for (const offset of [0, 0.15, 0.34])
    g.hex(offset ? NIGHT : BRASS).cyl(0.066, 0.066, 34.113, 7, -92.01, 8.973 - offset, 19.432, 'x');
  for (const x of [-91.8, -84.46, -82.91, -77.261, -71.244, -69.721, -64.251, -58.821]) {
    g.hex(BRASS).cyl(0.016, 0.016, 0.688, 5, x, 8.332, 19.119);
    g.hex(OXIDE).cyl(0.204, 0.214, 0.613, 12, x, 7.719, 19.119);
    g.surf(S.emissive).color(2.659, 0.449, 0.063).sphere(0.344, x, 8.032, 19.119, 12, 6).surf(S.concrete);
  }
  // A lacquer rail runs down beside the broken grating. The far side
  // of the ramp stays open to the station across the canyon.
  for (const y of [0.471, 0.873, 1.086]) {
    g.hex(y === 1.086 ? OXIDE : BRASS).tube([V3(-58, y + 5, 8.09), V3(-20, y - 2, 8.09)], y === 1.086 ? 0.067 : 0.043);
  }
  for (let i = 0; i <= 14; i++) {
    const x = -57.86 + 2.668 * i, y = rampY(x);
    g.hex(STEEL).post(0.128, 1.17, 0.143, x, y, 8.083);
    g.hex(BRASS).box(0.179, 0.106, 0.173, x, y + 1.088, 8.083);
    if (!(i % 2)) g.surf(S.emissive).color(1.896, 0.723, 0.23).sphere(0.105, x, y + 1.202, 8.083, 7, 4).surf(S.concrete);
  }
}

// Two wall eyes in the noodle-house lintels and two masts bolted through
// Train Street's edge carry the great lantern. All four lines meet the cap
// on the paper drum drawn by the street kit.
function lanternRig(g: Geo, phone: boolean) {
  const cap = V3(-5.59, 5.318, 23.9);
  for (const [y, z] of [[6.57, 19.68], [7.183, 36.43]]) {
    g.hex(NIGHT).box(0.464, 1.143, 0.509, -20.096, y - .395, z);
    g.hex(STEEL).box(1.55, .211, .244, -19.483, y, z);
    g.hex(NIGHT).tube([V3(-20.001, y - .817, z), V3(-18.97, y, z)], .092, 5);
    g.hex(BRASS).cyl(.193, .193, .34, 8, -18.907, y, z - .17, 'z');
    g.hex(NIGHT).tube([V3(-18.907, y, z), cap], .061, 5);
  }
  for (const [floor, y, z] of [[0, 7.63, 14.81], [5, 9.19, 31.68]]) {
    const x = 7.719;
    g.hex(NIGHT).box(.836, .384, .706, 7.995, floor - .246, z);
    g.hex(STEEL).cyl(.193, .115, y - floor + .746, 8, x, floor - .447, z);
    for (const v of [floor + .02, floor + .846, y - .57, y + .112])
      g.hex(OXIDE).cyl(.212, .212, .136, 8, x, v, z);
    for (const d of BOTH) {
      g.hex(STEEL).tube([V3(x, floor + .8, z), V3(7.969, floor - .253, z + 1.088 * d)], .062, 5);
      g.hex(NIGHT).box(.278, .286, .224, 8.005, floor - .253, z + 1.088 * d);
    }
    const eye = V3(x - .33, y, z);
    g.hex(NIGHT).box(.726, .323, .126, x - .212, y, z);
    g.hex(BRASS).cyl(.191, .191, .258, 8, eye.x, y, z - .129, 'z');
    g.hex(NIGHT).tube([eye, cap], .061, 5);
    // Porcelain sockets are spliced directly onto the cable.
    for (let j = 1; j <= 6; j++) {
      const p = eye.clone().lerp(cap, j / 8);
      if (!phone) g.hex(OXIDE).cyl(.089, .072, .186, 6, p.x, p.y - .179, p.z);
      g.surf(S.emissive).color(2.61, 1.13, .256)
        .sphere(.099, p.x, p.y - (phone ? .107 : .221), p.z, 5, 3, 1, 1.16)
        .surf(S.concrete);
    }
  }
  g.hex(BRASS).cyl(.337, .296, .342, 12, cap.x, 5.014, cap.z);
  for (let j = 0; j < 12; j++) {
    g.at(cap.x, 0, cap.z, j * PI / 6);
    g.hex(BRASS).tube([V3(0, 5.301, .21), V3(0, 5.103, 1.416), V3(0, 4.951, 1.658)], .041);
    g.pop();
  }
}

export function foodDeck(g: Geo, lit: Geo, phone: boolean) {
  g.at(-19.539, -2, 28.435, PI / 2);
  g.hex(0x276065).box(5.532, 0.98, 0.842, 0, 0.471);
  g.hex(LINEN).box(5.586, 0.109, 0.901, 0, 0.996);
  for (let j = -5; j <= 5; j++) {
    g.hex(j % 2 ? JADE : STEEL).box(0.419, 0.68, 0.051, j * 0.491, 0.491, 0.413);
    g.hex(BRASS).box(0.171, 0.056, 0.051, j * 0.491, 0.723, 0.452);
  }
  for (let j = -3; j <= 3; j++) {
    const x = j * 0.787;
    if (j % 2) {
      g.hex(STEEL).lathe([[0.21, 0], [0.297, 0.103], [0.326, 0.429], [0.367, 0.473], [0.296, 0.498], [0.143, 0.511]], 14, x, 1.046);
      g.hex(BLACK).cyl(0.084, 0.082, 0.107, 8, x, 1.547);
      for (const d of BOTH) g.hex(BRASS).box(0.099, 0.061, 0.081, x + d * 0.336, 1.392);
    } else for (let k = 0; k < 5; k++) {
      g.hex(0xdba363).cyl(0.309, 0.31, 0.139, 12, x, 1.059 + 0.151 * k);
      g.hex(0x835031).cyl(0.317, 0.319, 0.034, 12, x, 1.159 + 0.151 * k);
    }
  }
  g.hex(STEEL).box(6.038, 0.083, 0.646, 0, 2.413, -0.055);
  g.surf(S.emissive).color(3.171, 1.96, 0.703).box(5.906, 0.054, 0.067, 0, 2.366, 0.237).surf(S.concrete);
  for (let j = -7; j <= 7; j++) {
    const x = j * 0.37;
    g.hex(j % 3 ? LINEN : JADE).cyl(0.123, 0.174, 0.292, 8, x, 2.459);
    g.hex(BRASS).cyl(0.18, 0.182, 0.024, 8, x, 2.743);
  }
  for (const x of [-2.787, 2.787]) {
    g.hex(OXIDE).post(0.12, 3.261, 0.123, x, 0.127, 0.462);
    ivy(g, x, 3.263, 0.663, 1.123, 1.709, phone);
  }
  g.pop();
  lanternRig(g, phone);
  dining(g, phone);
  // A double pilot above the stair down from the ice room. Ling turns
  // it green once the freezer opens, visible from either approach.
  g.at(-19.694, 1.436, 47, PI / 2);
  g.hex(OXIDE).box(5.11, 0.279, 0.4, 0, 0.668);
  g.hex(BRASS).box(5.16, 0.069, 0.446, 0, 0.573);
  g.hex(0x264440).box(3.897, 1.088, 0.419);
  for (const d of BOTH) {
    g.hex(NIGHT).box(0.934, 0.997, 0.471, d * 2.425, 0.075);
    g.hex(BRASS).cyl(0.398, 0.41, 0.319, 12, d * 2.425, 0.103, 0.071, 'z');
    g.hex(NIGHT).cyl(0.171, 0.171, 0.298, 10, d * 2.425, 0.658, 0.064, 'z');
    lit.surf(S.tile).color(0.166, 2.917, 1.518).sphere(0.33, -19.27, 1.539, 47 - d * 2.425, 10, 6, 1, 0.416);
    lit.surf(S.paper).color(3.269, 0.098, 0.013).sphere(0.143, -19.33, 2.094, 47 - d * 2.425, 10, 6, 1, 0.414);
  }
  g.pop();
}

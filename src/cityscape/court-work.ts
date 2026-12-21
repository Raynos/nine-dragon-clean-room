// Physical galleries step above the crowd at each re-entrant wall.
// Work in their own frame, facing the street down positive Z.
import type * as THREE from 'three/webgpu';
import { Geo, S, V3 } from '../look/geo';
import { DECKS, KITE_POSTS, KITE_SEATS } from '../places/stack/court';
import { AMBER, BOTH, CIRCLE, JADE, LINEN, OXIDE, STEEL, TIMBER } from './hoist';
import { hookEye, ivy, pigeon } from './yard';

const INK = 0x202727, CINNABAR = 0xb3341b, PALE = 0xead4ab, BRASS = 0xbf883f;
const LEAF = 0xd7b162, JADE_TILE = 0x305044, COPPER = 0x905229, WALNUT = 0x624831;

export function decks(g: Geo, id: keyof typeof DECKS) {
  const { x, y, z, w, d, rise: h, west } = DECKS[id];
  const red = id === 'gable' || id === 'shop', paint = red ? CINNABAR : JADE;
  g.at(x, y, z, west ? -Math.PI / 2 : 0);
  for (const side of BOTH) {
    for (const end of BOTH) {
      const a = side * (w * 0.5 - 0.215), c = end * (d * 0.5 - 0.215);
      g.hex(paint).post(0.248, h, 0.248, a, 0, c);
      g.hex(STEEL).post(0.39, 0.46, 0.39, a, 0, c);
      for (const level of [0.51, h - 0.47, h - 0.62]) g.hex(BRASS).box(0.277, 0.07, 0.278, a, level, c);
      g.hex(paint).tube([V3(a, h - 0.97, c), V3(a - side * 0.728, h - 0.181, c)], 0.093, 4);
    }
    g.hex(paint).box(w, 0.217, 0.181, 0, h - 0.137, side * (d / 2 - 0.08));
    g.hex(LEAF).box(w, 0.056, 0.193, 0, h - 0.224, side * (d / 2 - 0.08));
  }
  g.hex(red ? WALNUT : STEEL).box(w - 0.07, 0.17, d - 0.24, 0, h - 0.148);
  const n = Math.ceil(w / 0.32);
  for (let i = 0; i < n; i++) {
    const t = ((i + 0.5) / n - 0.5) * w;
    g.hex(red ? (i % 4 ? TIMBER : 0x986648) : (i % 3 ? STEEL : 0x566159))
      .box(w / n - 0.009, 0.081, d - 0.02, t, h - 0.041);
    if (i % 3 === 0) g.hex(red ? WALNUT : INK).box(0.09, 0.091, d, t, h - 0.25);
  }
  hookEye(g, 0, h + 0.21, d / 2 + 0.21);
  g.pop();
}

function parapet(g: Geo) {
  g.hex(TIMBER).box(3.48, 0.34, 1.09, 3.72, 6.17, -20.685);
  for (const d of BOTH) {
    g.hex(BRASS).post(0.076, 1.24, 0.066, 3.72 + d * 1.51, 6.14, -20.69);
    const x = d > 0 ? 6.09 : 0.03;
    for (const z of [-36.05, -21.13]) {
      g.hex(CINNABAR).post(0.169, 4.92, 0.171, x, 6, z);
      g.hex(LEAF).cyl(0.198, 0.182, 0.096, 8, x, 10.49, z);
      g.hex(BRASS).sphere(0.147, x, 10.99, z, 8, 4);
    }
  }
  for (let i = 0; i < 18; i++) {
    g.at(2.4 + i * 0.155, 7.21, -20.69, 0, 0.06 * Math.sin(i * 2.4), 0.103 * Math.cos(i));
    g.hex(BRASS).post(0.024, 0.18, 0.026, 0, -0.119, 0);
    g.hex(i % 3 ? OXIDE : BRASS).box(0.117, 0.37 + 0.139 * Math.sin(i * 1.14), 0.026, 0, -0.269, 0);
    g.pop();
  }
  g.hex(WALNUT).box(3.31, 0.074, 0.079, 3.72, 7.28, -20.69);
}

export function gable(g: Geo, phone: boolean) {
  decks(g, 'gable');
  parapet(g);
  const { x, z } = DECKS.gable;
  g.at(x, 6, z, -Math.PI / 2);
  // Supper offerings around a bronze incense brazier.
  // An old offering chest. Inset panels keep the feet and rails in silhouette.
  g.hex(0x39231c).box(4.31,.723,.723,0,.501,-1.424);
  for (const y of [.126,.765,.869]) g.hex(WALNUT).box(4.39,.067,.811,0,y,-1.42);
  for (let i=-2; i<=2; i++) {
    const u = i * 1.064;
    g.hex(WALNUT).post(.113,.946,.814,u,0,-1.42);
    g.hex(BRASS).post(.125,.097,.826,u,0,-1.42);
    if (i===2) continue;
    g.hex(0x7c3021).box(.858,.49,.052,u+.532,.45,-1.049);
    for (const y of [.218,.681]) g.hex(0xbb7842).box(.852,.012,.018,u+.532,y,-1.02);
    g.hex(BRASS).cyl(.061,.056,.028,10,u+.532,.588,-1.031,'z');
    g.hex(INK).tube([V3(u+.532,.59,-.986),V3(u+.484,.548,-.968),V3(u+.532,.489,-.966),
      V3(u+.58,.548,-.968),V3(u+.532,.59,-.986)],.009,5);
  }
  g.hex(CINNABAR).box(4.48,.082,.865,0,.938,-1.425);
  g.hex(BRASS).box(4.48,.011,.869,0,.925,-1.425);
  g.hex(0x8b2315).box(1.164,.004,.866,0,.981,-1.425).box(1.164,.32,.019,0,.822,-.99);
  for(const s of BOTH) g.hex(BRASS).box(.026,.31,.021,s*.533,.823,-.985);
  g.hex(0x42312b).cyl(.239,.238,.039,18,0,1.38,-1.39);
  for (let j = -2; j <= 2; j++) {
    g.at(j * 0.054, 1.41, -1.39, 0, j * 0.094, -j * 0.162);
    g.hex(BRASS).post(0.018, 0.57, 0.017);
    g.surf(S.emissive).color(2.86, 0.41, 0.11).box(0.025, 0.047, 0.026, 0, 0.57).surf(S.concrete).pop();
  }
  for (const side of BOTH) {
    g.hex(PALE).cyl(0.17, 0.307, 0.072, 12, side * 1.17, 0.991, -1.44);
    for (let i = -1; i <= 1; i++) g.hex(i === 1 ? OXIDE : AMBER).sphere(0.105,
      side * (1.17 + i * 0.169), i ? 1.17 : 1.29, -1.433, 8, 4);
    for (const depth of BOTH) g.hex(CINNABAR).post(0.162, 2.77, 0.16, side * 2.922, 3, depth * 1.431);
    g.hex(CINNABAR).post(0.126, 1.25, 0.111, 1.878 * side, 0.967, -1.441);
    g.hex(BRASS).cyl(0.134, 0.084, 0.224, 10, 1.879 * side, 1.074, -1.44);
    g.surf(S.emissive).color(2.04, 0.79, 0.093).sphere(0.04, 1.879 * side, 2.221, -1.44, 6, 5, 1.8).surf(S.concrete);
    g.hex(OXIDE).box(6.45, 0.174, 0.211, 0, 5.734, side * 1.47);
    // Curved, tiled verge with kicked corners and a gilt edge.
    const tile = (u: number, v: number, out: THREE.Vector3) => {
      const dx = (u - 0.5) * 7.26;
      return out.set(dx, 6.827 - 1.9 * v + 0.91 * v * v + 0.565 * (dx / 3.63) ** 8, v * 2.23 * side - 0.23);
    };
    g.hex(JADE_TILE).grid(20, 5, tile, 7.26, 2.23, true);
    const n = phone ? 19 : 31;
    for (let k = 0; k <= n; k++) g.hex(k % 3 ? 0x48746a : JADE_TILE)
      .tube(Array.from({ length: 6 }, (_, j) => tile(k / n, j / 5, V3(0, 0.01, 0))), 0.069, 5);
    g.hex(BRASS).tube(Array.from({ length: 19 }, (_, j) => tile(j / 18, 1, V3(0, 0, 0))), 0.076, 6);
  }
  g.hex(LEAF).cyl(0.107, 0.108, 7.37, 8, -3.685, 6.84, -0.23, 'x');
  g.hex(INK).box(2.71, 0.745, 0.144, 0, 5.266, 1.505);
  for (const d of BOTH) g.hex(BRASS).post(0.047, 0.35, 0.041, d * 1.042, 5.573, 1.52);
  ivy(g, -2.74, 5.69, 1.67, 0.91, 1.97, phone);
  g.pop();
}

export function sprocket(g: Geo, r: number, n: number, empty = false) {
  g.hex(BRASS).cyl(r, r, 0.069, n, 0, 0, -0.03, 'z');
  g.hex(INK).cyl(r * 0.826, r * 0.826, 0.034, n, 0, 0, 0.032, 'z');
  for (let i = 0; i < n; i++) {
    g.at(0, 0, 0, 0, 0, i * CIRCLE / n);
    g.hex(BRASS).box(3.18 * r / n, 0.189 * r, 0.072, 0, r);
    if (i % 3 === 0) g.hex(COPPER).box(0.113 * r, r * 0.94, 0.046, 0, r * 0.451, 0.065);
    g.pop();
  }
  g.hex(empty ? INK : LEAF).cyl(0.198 * r, 0.198 * r, 0.072, 10, 0, 0, 0.067, 'z');
}

function watch(g: Geo, x: number, y: number, z: number, r: number, hours: number) {
  g.at(x, y, z);
  g.hex(COPPER).cyl(r * 1.13, r * 1.09, 0.126, 24, 0, 0, -0.069, 'z');
  g.hex(PALE).cyl(r, r, 0.057, 24, 0, 0, 0.018, 'z');
  for (let i = 0; i < 12; i++) {
    g.at(0, 0, 0, 0, 0, i * CIRCLE / 12).hex(i % 3 ? INK : CINNABAR)
      .box(r * (i % 3 ? 0.048 : 0.086), r * 0.15, 0.028, 0, r * 0.858, 0.087).pop();
  }
  for (const [angle, l] of [[hours / 12, r * 0.59], [hours % 1, r * 0.793]]) {
    g.at(0, 0, 0.098, 0, 0, -angle * CIRCLE);
    g.hex(INK).box(r * 0.063, l, 0.023, 0, l / 2).pop();
  }
  g.pop();
}

export function clockShop(g: Geo, phone: boolean) {
  decks(g, 'shop');
  g.at(33.61, 0, -28.82, -Math.PI / 2);
  g.hex(WALNUT).post(9.52, 4.74, 0.32, 0, 0, -0.16);
  g.hex(JADE).post(7.08, 1.13, 1.16, 0, 0, 0.27);
  g.hex(TIMBER).box(7.23, 0.086, 1.3, 0, 1.115, 0.35);
  for (let i = -3; i <= 3; i++) {
    g.hex(TIMBER).box(0.976, 0.837, 0.072, i, 0.571, 0.838);
    for (let j = -1; j <= 1; j++) g.hex(BRASS).box(0.227, 0.052, 0.081, i, 0.572 + j * 0.223, 0.883);
    g.at(i * 0.985, 1.182, 0.552, 0, -Math.PI / 2);
    sprocket(g, 0.241 + Math.sin(i) * 0.104, 12, true);
    g.pop();
  }
  for (const side of BOTH) {
    g.hex(TIMBER).box(0.174, 4.46, 0.517, side * 3.77, 2.424, 0.12);
    g.hex(PALE).box(0.708, 0.069, 0.426, side * 4.258, 2.146, 0.181);
    g.hex(JADE).post(0.68, 2.75, 0.121, side * 4.222, 0.76, 0.015);
    g.hex(COPPER).post(0.11, 1.78, 0.079, side * 4.222, 0.82, 0.17);
    watch(g, side * 4.222, 3.03, 0.19, 0.418, 7.58);
    g.hex(BRASS).cyl(0.202, 0.21, 0.153, 8, side * 4.222, 0.93, 0.19, 'z');
    watch(g, side * 2.35, 2.751, 0.148, 0.761, side === 1 ? 9.17 : 3.14);
    for (let j = -1; j <= 1; j++) {
      const x = side * (2.36 + j * 0.843);
      watch(g, x, 1.59, 0.175, 0.279, j * 3.27 + 5.94);
    }
  }
  g.hex(INK).box(2.79, 2.38, 0.111, 0, 2.412, 0.053);
  g.hex(CINNABAR).box(3.78, 0.977, 0.153, 0, 4.098, 0.117);
  g.surf(S.emissive).color(2.34, 1.37, 0.48).box(3.73, 0.062, 0.131, 0, 4.62, 0.139).surf(S.concrete);
  g.pop();
  // Winding weights and the clock minder's pole. Leave the brass door
  // of the older signal tower visible between them.
  for (const d of BOTH) {
    g.hex(STEEL).post(0.091, 6.61, 0.081, 24 + d * 0.771, 0.88, -33.03);
    g.hex(BRASS).cyl(0.127, 0.124, 1.192, 10, 24 + d * 0.771, d > 0 ? 3.79 : 4.59, -33.03);
    g.hex(CINNABAR).box(0.22, 0.17, 0.91, 24 + d * 0.771, 6.746, -33.32);
  }
  ivy(g, 15.81, 3.329, -31.66, 1.23, 1.654, phone, Math.PI / 2);
  ivy(g, 30.024, 5.41, -33.28, 1.772, 2.27, phone, -Math.PI / 2);
  for (const z of [-34, -28.3, -22.66]) g.hex(COPPER).post(0.104, 8.806, 0.104, 14.338, 0, z);
  g.hex(STEEL).box(0.21, 0.282, 12.48, 14.338, 8.37, -28.348);
  for (const y of [6.2, 7.17, 8.08]) g.hex(INK).tube([V3(14.29, y, -36.46), V3(14.56, y - 0.52, -30.62),
    V3(14.29, y, -23.15)], 0.043, 4);
}

function door(g: Geo, i: number, phone: boolean) {
  g.at(0, 0, 0);
  g.hex(INK).post(3.89, 4.68, 0.62, 0, 0, -0.32);
  g.hex(BRASS).post(3.52, 3.68, 0.121);
  for (const d of BOTH) {
    g.hex(WALNUT).post(1.547, 3.14, 0.112, d * 0.794, 0.061, 0.048);
    for (let k = 0; k < 7; k++) g.hex(k % 2 ? COPPER : BRASS)
      .post(0.106, 2.93, 0.109, d * (k * 0.221 + 0.125), 0.148, 0.121);
    g.hex(INK).box(0.774, 1.074, 0.089, d * 0.816, 2.197, 0.173);
    for (let j = 0; j < 3; j++) g.surf(S.emissive).color(1.293, 0.583, 0.113)
      .box(0.082, 0.873, 0.036, d * (0.615 + 0.21 * j), 2.197, 0.215).surf(S.concrete);
    g.hex(LEAF).post(0.13, 4.33, 0.174, d * 1.781, 0.236, 0.082);
  }
  // Two interleaved sets of brass scissor links.
  const n = phone ? 5 : 7;
  for (const d of BOTH) for (let j = 0; j < n; j++) {
    let last = V3(-1.61 + (j + 0.5 + d * 0.44) * 3.22 / n, 0.12, 0.311);
    for (let k = 1; k <= 4; k++) {
      const p = V3(-1.61 + (j + 0.5 + (k % 2 ? -d : d) * 0.44) * 3.22 / n, 0.12 + k * 0.733, 0.311);
      g.hex(LEAF).tube([last, p], 0.031, 4);
      last = p;
    }
  }
  g.hex(STEEL).box(3.26, 0.59, 0.21, 0, 3.831, 0.102);
  for (let k = 0; k < 7; k++) {
    const at = -1.217 + k * 0.407;
    g.hex(INK).cyl(0.143, 0.143, 0.068, 8, at, 3.831, 0.186, 'z');
    if (k === i) g.surf(S.emissive).color(2.7, 0.69, 0.093).cyl(0.106, 0.112, 0.044, 10,
      at, 3.831, 0.245, 'z').surf(S.concrete);
  }
  g.hex(CINNABAR).box(3.84, 0.461, 0.117, 0, 4.381, 0.059);
  g.hex(LEAF).box(3.82, 0.081, 0.143, 0, 4.597, 0.085);
  g.pop();
}

export function lifts(g: Geo, phone: boolean) {
  decks(g, 'lift');
  g.at(59.59, 0, -17.31, -Math.PI / 2);
  for (const i of [-1, 0, 1]) {
    g.at(i * 4.18, 0, 0); door(g, [6, 2, 4][i + 1], phone); g.pop();
  }
  g.pop();
  // Guide rails and return wires in the shaft, with shaft numbers just
  // above the walk. All mechanical parts stay behind the moving hero.
  g.at(59.66, 5, -17.31, -Math.PI / 2);
  g.hex(INK).box(12.79, 4.83, 0.237, 0, 2.41, -0.18);
  for (let i = 0; i < 8; i++) {
    const x = i * 1.754 - 6.14;
    g.hex(STEEL).post(0.181, 4.81, 0.247, x, 0, 0.099);
    for (const d of BOTH) g.hex(COPPER).post(0.051, 4.72, 0.054, x + d * 0.161, 0, 0.122);
  }
  g.hex(OXIDE).box(5.09, 1.28, 0.243, 0, 2.84, 0.292);
  for (const x of [-5.29, 5.29]) {
    g.at(x, 2.72, 0.222); sprocket(g, 0.826, 18); g.pop();
  }
  g.pop();
  ivy(g, 56.627, 5.02, -22.4, 1.74, 2.62, phone, -Math.PI / 2);
  // Perforated steel service bridge and staggered chains above the arena.
  for (const z of [-18.69, -16.37]) {
    g.hex(STEEL).box(16.74, 0.316, 0.181, 50.38, 7.589, z);
    for (let i = 0; i < 12; i++) g.hex(COPPER).tube([V3(42 + 1.391 * i, 7.69, z),
      V3(43.391 + 1.391 * i, 8.536, z)], 0.076, 4);
    g.hex(STEEL).box(16.74, 0.164, 0.148, 50.38, 8.536, z);
  }
  for (let i = 0; i < 34; i++) g.hex(WALNUT).box(0.413, 0.151, 2.31, 42.39 + i * 0.491, 7.632, -17.53);
  for (const x of [43.58, 47.53, 51.48, 55.43]) {
    for (const z of [-18.66, -16.39]) g.hex(BRASS).post(0.061, 2.34, 0.081, x, 7.608, z);
    g.hex(STEEL).box(1.56, 0.286, 0.651, x, 7.38, -17.53);
    for (const d of BOTH) g.surf(S.emissive).color(1.388, 1.683, 1.374)
      .box(1.307, 0.071, 0.087, x, 7.195, -17.53 + d * 0.166).surf(S.concrete);
  }
  for (const d of BOTH) {
    const x = 54 + d * 2.277;
    for (const h of [2.61, 2.884]) g.hex(h > 2.8 ? BRASS : OXIDE)
      .tube([V3(x, h, -26.02), V3(x, h + 12, -49.98)], 0.091, 6);
    for (let j = 0; j < 10; j++) {
      const z = -26.9 - j * 2.44, y = -(z + 26) / 2;
      g.hex(STEEL).box(0.411, 0.13, 0.117, x, y + 2.737, z);
      g.surf(S.emissive).color(1.737, 1.113, 0.421).box(0.119, 0.052, 0.465, x, y + 1.036, z).surf(S.concrete);
    }
  }
  for (const t of [0.08, 0.41, 0.74]) g.hex(STEEL).box(5.231, 0.173, 0.271, 54, t * 12 + 4.38, -26 - t * 24);
  g.hex(CINNABAR).box(4.887, 1.29, 0.341, 54, 4.21, -26.071);
  g.hex(LEAF).box(5.03, 0.104, 0.356, 54, 4.88, -26.069);
  // A service grille instead of a raw end wall at the head of the stair.
  g.hex(JADE).box(0.119, 3.76, 2.242, 51.55, 13.778, -48.84);
  for (let j = 0; j < 9; j++) g.hex(BRASS).box(0.143, 0.091, 2.141, 51.55, 12.409 + 0.334 * j, -48.84);
}

// Split the sail on the bamboo spars. Its raised spine bends the paper
// into a shallow airfoil. Thin tails trail from the actual lower spar.
export function kite(r: number, paint: number, phone: boolean) {
  const g = new Geo();
  for (const d of BOTH) {
    const node = (u: number, v: number, out: THREE.Vector3) => {
      const taper = v < 0.648 ? (v / 0.648) : ((1 - v) / 0.352);
      return out.set(d * r * u * (0.015 + taper * 0.986), (v - 0.594) * r * 2.26,
        r * (0.24 * Math.sin(v * Math.PI) - 0.35 * u * taper));
    };
    g.surf(S.cloth).hex(d > 0 ? paint : LINEN).grid(4, 9, node, r, r * 2, true);
    for (let j = 0; j < 2; j++) g.hex(j ? LEAF : d < 0 ? paint : PALE).grid(2, 6, (u, v, p) => {
      node(0.43 + 0.312 * j + 0.121 * u, v * 0.891 + 0.063, p); p.z += 0.014;
    }, r * 0.21, r * 2, true);
    g.surf(S.concrete).hex(TIMBER).tube(Array.from({ length: 10 }, (_, i) =>
      node(1, i / 9, V3(0, 0, 0))), r * 0.016, 4);
    const p = node(0.28, 0.67, V3(0, 0, 0));
    g.hex(INK).sphere(r * 0.129, p.x, p.y, p.z + 0.01, phone ? 6 : 10, 4, 1.01, 1.04, 0.4);
    g.surf(S.emissive).color(1.664, 0.991, 0.238).sphere(r * 0.062, p.x, p.y, p.z + 0.052, 6, 4).surf(S.concrete);
    g.hex(LEAF).tube([V3(0, r * 0.117, r * 0.267), node(1, 0.648, V3(0, 0, 0))], r * 0.023, 4);
    g.hex(TIMBER).tube([node(0.34, 0.31, V3(0, 0, 0)), V3(0, 0, 0.46 * r),
      node(0.68, 0.68, V3(0, 0, 0))], r * 0.008, 4);
    g.hex(d > 0 ? BRASS : paint).surf(S.cloth).grid(1, phone ? 10 : 18, (u, v, p) => {
      const f = v * v;
      p.set((d * v * 0.32 + Math.sin(v * 9.66) * (0.163 + 0.26 * v) + u * 0.087) * r,
        (-1.322 - 2.082 * v + Math.cos(v * 11.58) * v * 0.107) * r, (-f * 1.36 - 0.23 * Math.sin(8.29 * v)) * r);
    }, r * 0.09, r * 2.55, true).surf(S.concrete);
  }
  g.hex(BRASS).tube([V3(0, -1.351 * r, 0), V3(0, -0.14 * r, 0.252 * r), V3(0, 0.919 * r, 0)], 0.019 * r, 5);
  return g;
}

export function ledge(g: Geo, phone: boolean) {
  decks(g, 'kite');
  const { x, z } = DECKS.kite;
  g.at(x, 12, z);
  for (const d of BOTH) {
    const u = 3.827 * d;
    g.hex(JADE).post(0.164, 5.18, 0.165, u, 4, 1.182);
    g.hex(OXIDE).post(0.16, 5.18, 0.171, u, 4, -1.183);
    for (let i = 0; i < 3; i++) g.hex(BRASS)
      .tube([V3(u, 4.123 + i * 1.58, -1.167), V3(u, 5.7 + i * 1.58, 1.175)], 0.086, 5);
    g.hex(STEEL).box(0.233, 0.232, 2.883, u, 9.198);
    g.hex(AMBER).cyl(0.38, 0.38, 0.179, 16, u, 8.816, 1.159, 'z');
    g.hex(INK).cyl(0.14, 0.139, 0.13, 8, u, 8.816, 1.316, 'z');
    g.hex(STEEL).box(8.31, 0.188, 0.161, 0, 9.13, d * 1.178);
    g.hex(BRASS).tube([V3(u, 9.164, 1.17), V3(d * 1.94, 8.109, 1.17), V3(d * 0.29, 8.091, 1.17)], 0.054);
  }
  g.hex(WALNUT).box(4.19, 1.1, 0.145, 0, 7.862, 1.194);
  g.hex(INK).box(7.68, 1.94, 0.141, 0, 1.953, -1.18);
  for (let i = 0; i < 19; i++) {
    const u = (i - 9) * 0.365;
    g.hex([CINNABAR, LEAF, PALE, JADE][i % 4]).box(0.153, 1.34 + 0.33 * Math.sin(i * 1.783), 0.14, u, 1.876, -1.053);
    g.hex(TIMBER).post(0.054, 2.58, 0.038, u, 0.449, -1.067);
  }
  ivy(g, 3.136, 4.32, 1.475, 1.06, 1.39, phone);
  g.pop();

  for (const x of KITE_SEATS) {
    for (const d of BOTH) {
      g.hex(JADE).post(0.082, 4.53, 0.113, x + d * 1.02, 12, -61.59);
      g.hex(BRASS).tube([V3(x + d * 1.02, 15.51, -61.59), V3(x + d * 1.02, 15.05, -60.286)], 0.051, 5);
    }
    g.hex(STEEL).box(2.266, 0.087, 0.079, x, 16.391, -61.591);
    g.hex(0xc98c44).at(x, 15.285, -60.97, 0, 0.35).box(2.423, 0.061, 1.45);
    for (let j = -2; j <= 2; j++) g.hex(PALE).box(0.185, 0.072, 1.442, j * 0.47);
    g.pop();
  }
  for (let j = 0; j <= 3; j++) pigeon(g, 38.8 + j * 0.327, 15.321, -60.863, 1.4 * j, j === 2);
}

export function scaffold(g: Geo, phone: boolean) {
  for (const [x, y, z, dx, dz] of KITE_POSTS) {
    const w = Math.hypot(dx, dz);
    g.at(x, y, z, Math.atan2(-dz, dx));
    g.hex(STEEL).post(.19, .46, .19);
    g.hex(JADE).cyl(.079, .056, 3.81, 7);
    g.hex(BRASS).cyl(.103, .103, .095, 7, 0, .39);
    g.hex(TIMBER).box(w + .36, .11, .106, w / 2 - .063, 3.72);
    g.hex(OXIDE).tube([V3(0, 2.87, 0), V3(.88, 3.72, 0)], .064, 5);
    g.hex(INK).tube([V3(w, 3.71, 0), V3(.85, 3.57, .07), V3(.08, 3.7, .05), V3(.074, .25, 0)], .021, 4);
    if (!phone) for (const h of [1.12, 1.38, 2.82, 3.6, 3.79]) g.hex(h < 2 ? PALE : BRASS).cyl(.092, .092, .064, 8, 0, h);
    g.pop();
  }
}

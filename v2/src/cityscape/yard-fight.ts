// Tower Yard. The coach is a climbable retired body with an open saloon.
// Keep the loading roof, the stair and the scales visible to one another.
import * as THREE from 'three/webgpu';
import type { Vec } from '../core/hook';
import { SQUARE_Y } from '../ground/atlas';
import { Geo, S, V3 } from '../look/geo';
import { bakeNoise } from '../look/noise';
import { abs, attribute, float, min, mix, normalWorldGeometry, positionGeometry, smoothstep, step, texture, uniform, vec2, vec3 } from '../look/tsl';
import { BRIDGE, SERVICE_DOORS } from '../places/stack/footbridge';
import { SCRAP, YARD } from '../places/stack/yard-fight';
import { AMBER, BOTH } from './hoist';
import { crate, hookEye, ivy } from './yard';
import { legends } from './plates';

const NIGHT = 0x242427, GRIP = 0x302b27, STEEL = 0x59615d, RAIL = 0x8d877c;
const BARE = 0xc9bda6, BRASS = 0xb5864b, OIL = 0x694737, RED = 0x9c2617, JADE = 0x376460;
const CHALK = 0xdfdac3, FABRIC = 0x86493b, OCHRE = 0xe1a439;

function paint() {
  const marks = bakeNoise(), m = new THREE.MeshStandardNodeMaterial();
  const active = uniform(0), sent = uniform(0), unlocked = uniform(0);
  const col = attribute('aCol', 'vec4'), face = attribute('aFace', 'vec4'), p = positionGeometry;
  const bands = texture(marks, vec2(p.x.add(p.z).mul(0.26), p.y.mul(0.132).add(p.z.mul(0.058))));
  const spots = texture(marks, vec2(p.x.add(p.y).mul(0.58), p.z.add(p.y.mul(0.41)).mul(0.64)));
  const rim = min(face.xy, face.zw.sub(face.xy));
  const lip = float(1).sub(smoothstep(0.007, 0.047, min(rim.x, rim.y)));
  const chips = lip.mul(smoothstep(0.25, 0.76, spots.a));
  const patina = smoothstep(0.57, 0.73, bands.g.mul(0.8).add(spots.b.mul(0.2)));
  const finish = col.rgb.mul(spots.r.mul(0.49).add(0.71).mul(bands.r.mul(0.48).add(0.73)));
  const oxides = mix(finish, vec3(0.19, 0.069, 0.028), patina.mul(0.398));
  const worn = mix(oxides, vec3(0.52, 0.408, 0.27), chips.mul(0.67));
  const is = (code: number) => float(1).sub(step(0.4, abs(col.w.sub(code))));
  const lights = is(S.emissive).add(is(S.rubber).mul(active)).add(is(S.gold).mul(sent)).add(is(S.paper).mul(unlocked));
  const base = mix(worn, col.rgb.mul(0.066), is(S.emissive).add(is(S.rubber)).add(is(S.gold)).add(is(S.paper)));
  m.name = 'Tower Yard • enamel, grime and split lacquer';
  m.colorNode = base;
  m.metalnessNode = float(0.31).add(chips.mul(0.27)).mul(float(1).sub(is(S.cloth)));
  m.roughnessNode = spots.g.mul(0.43).add(0.31).add(is(S.cloth).mul(0.16));
  m.emissiveNode = base.mul(normalWorldGeometry.y.mul(0.086).add(0.235)).add(col.rgb.mul(lights));
  return { m, active, sent, unlocked };
}

function cabin(g: Geo, phone: boolean) {
  g.at(77.05, 0, 49.55);
  // The two exposed trucks sit on short remnants of rail. A footwell
  // runs the full length of the retired saloon, up two low steps.
  for (const d of BOTH) {
    g.hex(STEEL).box(11.27, 0.077, 0.115, 0, 0.061, d * 0.913);
    for (const i of [-2.81, -1.91, 1.91, 2.81]) {
      g.hex(NIGHT).cyl(0.334, 0.336, 0.253, 12, i, 0.386, d * 1.007 - 0.126, 'z');
      g.hex(RAIL).cyl(0.18, 0.179, 0.326, 10, i, 0.386, d * 1.007 - 0.163, 'z');
    }
    for (const a of BOTH) {
      g.hex(STEEL).box(1.906, 0.228, 0.216, a * 2.33, 0.394, d * 1.32);
      g.hex(BRASS).box(0.516, 0.281, 0.229, a * 2.33, 0.394, d * 1.32);
    }
    g.hex(RED).box(8.88, 0.134, 0.109, 0, 0.686, d * 1.557);
  }
  g.hex(GRIP).box(8.901, 0.191, 3.17, 0, 0.545, 0);
  for (let j = -8; j <= 8; j++) g.hex(j % 2 ? STEEL : 0x4d5451).box(0.508, 0.062, 2.999, j * 0.518, 0.648, 0);
  // Roof, rain gutters and the light strips over the two window bays.
  g.hex(RAIL).box(8.91, 0.202, 3.197, 0, 3.886, 0);
  for (let i = -4; i <= 4; i++) g.hex(i % 2 ? STEEL : BARE).box(8.82, 0.039, 0.082, 0, 3.99, i * 0.341);
  g.hex(CHALK).box(8.79, 0.077, 3.1, 0, 3.778, 0);
  for (const d of BOTH) {
    g.hex(BARE).box(8.868, 0.37, 0.171, 0, 3.59, d * 1.501);
    g.hex(STEEL).box(8.879, 0.102, 0.11, 0, 3.789, d * 1.547);
    g.hex(RED).box(8.873, 0.059, 0.118, 0, 3.465, d * 1.542);
    for (const a of BOTH) {
      g.hex(STEEL).box(0.111, 0.082, 2.956, a * 1.674, 3.701, 0);
      g.hex(GRIP).box(2.731, 0.078, 0.193, a * 2.763, 3.647, d * 0.677);
      g.surf(S.emissive).color(2.28, 1.617, 0.717).box(2.628, 0.079, 0.121, a * 2.763, 3.579, d * 0.677).surf(S.concrete);
    }
    // A rounded steel end with a red stripe, signal glasses and louvers.
    g.at(d * 4.343, 0, 0, d * Math.PI / 2);
    g.hex(BARE).box(3.01, 3.131, 0.213, 0, 2.168, 0);
    g.hex(RED).box(3.071, 0.457, 0.233, 0, 1.46);
    g.hex(STEEL).box(1.129, 2.587, 0.166, 0, 2.041, 0.081);
    g.hex(NIGHT).box(0.876, 1.021, 0.053, 0, 2.58, 0.174);
    for (let j = 0; j < 6; j++) g.hex(RAIL).box(0.783, 0.046, 0.09, 0, 1.014 + j * 0.113, 0.164);
    for (const a of BOTH) {
      g.hex(NIGHT).cyl(0.166, 0.163, 0.11, 12, a * 1.096, 1.45, 0.102, 'z');
      g.surf(S.rubber).color(3.47, 0.23, 0.061).cyl(0.104, 0.105, 0.086, 12, a * 1.096, 1.45, 0.192, 'z').surf(S.concrete);
    }
    g.pop();
  }
  const bay = (x: number, w: number, side: number, n: number) => {
    g.at(x, 0, side * 1.511, side === 1 ? 0 : Math.PI);
    g.hex(BARE).box(w, 1.22, 0.149, 0, 1.311);
    g.hex(RED).box(w, 0.372, 0.18, 0, 1.513);
    g.hex(STEEL).box(w, 0.122, 0.183, 0, 0.881);
    for (let i = 0; i < n; i++) {
      const dx = ((i + 0.5) / n - 0.5) * w;
      g.hex(GRIP).box(w / n, 0.136, 0.128, dx, 3.331);
      g.hex(STEEL).box(w / n - 0.198, 0.086, 0.189, dx, 2.06);
      // A steel guard and sliding sash on every opening.
      for (const y of [2.216, 2.889]) g.hex(BARE).box(w / n - 0.11, 0.044, 0.128, dx, y);
      if (!phone) for (const d of BOTH) for (let j = 0; j < 5; j++) {
        g.hex(RAIL).cyl(0.025, 0.023, 0.037, 5, dx + d * (w / n / 2 - 0.078), 0.957 + j * 0.201, 0.082, 'z');
      }
    }
    for (let i = 0; i <= n; i++) {
      const x = i === 0 ? -w / 2 + 0.073 : i === n ? w / 2 - 0.073 : (i / n - 0.5) * w;
      g.hex(BARE).post(0.157, 1.512, 0.144, x, 1.911);
      g.hex(GRIP).box(0.038, 1.303, 0.151, x + 0.059, 2.624);
    }
    g.pop();
  };
  bay(-2.86, 3.18, -1, 2); bay(2.86, 3.18, -1, 2); bay(0, 8.9, 1, 6);
  for (const d of BOTH) {
    g.hex(STEEL).post(0.109, 2.681, 0.167, d * 1.286, 0.669, -1.52);
    g.hex(AMBER).cyl(0.044, 0.044, 1.671, 8, d * 1.41, 1.142, -1.746);
    for (const h of [1.193, 2.77]) g.hex(STEEL).box(0.112, 0.091, 0.265, 1.41 * d, h, -1.642);
    g.hex(BRASS).cyl(0.041, 0.041, 2.918, 8, d * 2.544, 0.717, 0.661);
    g.hex(BARE).cyl(0.046, 0.047, 8.647, 8, -4.321, 3.247, d * 0.66, 'x');
  }
  g.hex(NIGHT).box(2.57, 0.157, 0.174, 0, 3.332, -1.51);
  g.hex(STEEL).box(7.766, 0.366, 0.59, 0, 0.868, 1.106);
  for (let i = -4; i <= 4; i++) {
    g.surf(S.cloth).hex(i % 2 ? FABRIC : 0x885741).box(0.816, 0.144, 0.674, i * 0.856, 1.087, 1.083)
      .box(0.817, 0.613, 0.16, i * 0.856, 1.441, 1.373).surf(S.concrete);
    g.hex(BRASS).box(0.056, 0.221, 0.056, i * 0.856, 3.129, -0.66);
    g.hex(CHALK).tube([V3(i * 0.856 - 0.124, 2.839, -0.66), V3(i * 0.856, 3.043, -0.66),
      V3(i * 0.856 + 0.124, 2.839, -0.66), V3(i * 0.856 - 0.124, 2.839, -0.66)], 0.021, 4);
  }
  g.pop();
  hookEye(g, 79.73, 4.207, 47.69, Math.PI);
}

function loadingRoof(g: Geo) {
  for (const x of [78.39, 91.26]) for (const z of [26.72, 32.18]) {
    g.hex(STEEL).post(0.334, 4.86, 0.33, x, 0, z);
    g.hex(NIGHT).post(0.51, 0.438, 0.485, x, 0, z);
    for (const y of [0.63, 1.08, 1.53, 3.96]) g.hex(OCHRE).box(0.36, 0.192, 0.353, x, y, z);
    const d = x < 85 ? 1 : -1;
    g.hex(STEEL).tube([V3(x, 3.49, z), V3(x + 1.22 * d, 4.615, z)], 0.141, 4);
  }
  for (const z of [26.83, 32.418]) {
    g.hex(STEEL).box(13.62, 0.449, 0.3, 84.828, 4.511, z);
    for (const y of [4.289, 4.699]) g.hex(RED).box(13.62, 0.073, 0.445, 84.828, y, z);
    for (let j = 0; j < 37; j++) g.at(78.34 + 0.361 * j, 4.493, z, 0, 0, 0.653).hex(AMBER)
      .box(0.164, 0.286, 0.331).pop();
  }
  for (let i = 0; i <= 12; i++) {
    const x = 78.367 + i * 1.086;
    g.hex(NIGHT).box(0.131, 0.189, 5.92, x, 4.591, 29.422);
    g.hex(BARE).box(0.145, 0.022, 0.179, x, 5.015, 31.618);
  }
  for (const x of [84.08, 87.92]) {
    g.hex(RED).tube([V3(x, -0.02, 41.74), V3(x, 4.819, 32.633)], 0.175, 4);
    for (let j = 0; j <= 19; j++) {
      g.hex(AMBER).box(0.231, 0.033, 0.271, x, 0.261 + j * 0.25, 41.47 - j * 0.4535);
    }
  }
  g.hex(RED).box(2.746, 0.603, 0.171, 89.69, 4.49, 32.693);
  hookEye(g, 80.5, 5.23, 32.88);
  g.hex(BRASS).box(1.438, 0.126, 0.332, 80.5, 4.94, 32.771);
}

function dispatch(g: Geo) {
  g.at(71.97, 0, 45.74, Math.PI);
  g.hex(NIGHT).post(1.68, 0.19, 0.76);
  g.hex(JADE).post(1.58, 1.66, 0.71, 0, 0.17);
  g.hex(BARE).box(1.68, 0.121, 0.762, 0, 1.801);
  g.hex(GRIP).box(1.439, 0.524, 0.095, 0, 1.183, 0.351);
  g.hex(OIL).box(1.286, 0.538, 0.046, 0, 0.511, 0.363);
  for (let i = -2; i <= 2; i++) g.hex(STEEL).box(1.14, 0.042, 0.046, 0, 0.511 + i * 0.094, 0.4);
  for (const d of BOTH) {
    g.hex(BARE).box(0.074, 1.35, 0.079, d * 0.731, 0.97, 0.34);
    for (let j = 0; j < 2; j++) {
      const u = (0.318 + 0.211 * j) * d;
      g.hex(BRASS).cyl(0.091, 0.093, 0.109, 8, u, 1.27, 0.389, 'z');
      g.surf(d === 1 ? S.gold : S.rubber).color(...(d === 1 ? [0.33, 2.33, 1.21] : [3.11, 0.321, 0.042]) as [number, number, number])
        .cyl(0.064, 0.064, 0.051, 8, u, 1.27, 0.486, 'z').surf(S.concrete);
      g.hex(CHALK).box(0.161, 0.054, 0.052, u, 1.072, 0.402);
    }
  }
  g.hex(NIGHT).cyl(0.131, 0.122, 0.112, 12, 0, 1.222, 0.368, 'z');
  g.pop();
  g.hex(GRIP).tube([V3(71.97, 0.111, 46.089), V3(72.13, 0.074, 47.111), V3(72.63, 0.068, 47.773),
    V3(74.44, 0.091, 47.85), V3(74.49, 0.588, 47.85)], 0.046, 5);
}

function scales(g: Geo) {
  g.at(75, 0, 41);
  g.hex(NIGHT).box(6.89, 0.038, 4.48, 0, -0.004);
  for (let i = -4; i <= 4; i++) {
    g.hex(i % 2 ? STEEL : 0x645f52).box(0.657, 0.024, 3.81, i * 0.673, 0.012);
    for (const d of BOTH) g.hex(NIGHT).cyl(0.043, 0.043, 0.018, 5, i * 0.673, 0.017, d * 1.76);
  }
  for (const d of BOTH) {
    g.hex(AMBER).box(6.57, 0.026, 0.081, 0, 0.009, d * 1.973);
    g.hex(STEEL).box(0.119, 0.026, 4.31, d * 3.345, 0.009);
    for (let i = -11; i <= 11; i++) g.at(i * 0.28, 0.019, d * 2.119, d * 0.39)
      .hex(AMBER).box(0.131, 0.011, 0.16).pop();
    for (let i = 0; i < 9; i++) g.hex(BARE).box(0.67, 0.015, 0.087, -12.41 + i * 0.996, 0.007, d * 2.09);
  }
  g.pop();
  for (const d of BOTH) {
    g.hex(GRIP).box(6.38, 0.044, 0.307, 74.57, -0.004, 44.06 + d * 0.22);
    for (let i = 0; i < 19; i++) g.hex(RAIL).box(0.08, 0.012, 0.287, 71.53 + i * 0.34, 0.021, 44.06 + d * 0.22);
  }
}

function portals(g: Geo) {
  for (const [x, z, yaw, w] of [[62.14, 39, Math.PI / 2, 8], [91.86, 37, -Math.PI / 2, 6],
      [69, 53.85, Math.PI, 6], [84, 53.85, Math.PI, 4]]) {
    g.at(x, 0, z, yaw);
    g.hex(STEEL).box(w + 1.278, 1.039, 0.407, 0, 4.681, 0);
    g.hex(GRIP).box(w + 1.378, 0.135, 0.57, 0, 5.26, 0.109);
    g.hex(RED).box(w + 0.667, 0.11, 0.471, 0, 4.195);
    g.hex(NIGHT).box(w * 0.71, 0.153, 0.547, 0, 4.038, 0.014);
    g.surf(S.emissive).color(1.27, 1.85, 1.56).box(w * 0.69, 0.169, 0.212, 0, 4.031, 0.182).surf(S.concrete);
    for (const d of BOTH) {
      const u = d * (w / 2 + 0.238);
      g.hex(JADE).post(0.407, 4.59, 0.42, u);
      g.hex(NIGHT).post(0.496, 0.519, 0.481, u);
      for (const y of [0.695, 1.075, 3.811]) g.hex(OCHRE).box(0.426, 0.173, 0.438, u, y, 0);
      g.hex(OIL).cyl(0.213, 0.217, 0.112, 10, u, 4.537, 0.205, 'z');
      g.surf(S.rubber).color(2.82, 0.17, 0.039).cyl(0.143, 0.142, 0.083, 10, u, 4.537, 0.308, 'z').surf(S.concrete);
      for (let i = -2; i <= 2; i++) g.hex(RAIL).cyl(0.051, 0.054, 0.059, 6, u, 2.763 + i * 0.257, 0.214, 'z');
    }
    g.pop();
  }
}

function truss(g: Geo) {
  // A service gantry straddles the weighing floor. The trolley and its
  // hanging block move along the lower tracks, never across a stair.
  g.at(77, 10.26, 38.38);
  for (const d of BOTH) {
    g.hex(RAIL).box(29.63, 0.347, 0.22, 0, 0.14, d * 1.147);
    g.hex(OIL).box(29.78, 0.137, 0.378, 0, 0.379, d * 1.145);
    for (const h of [-0.09, 1.53]) g.hex(OCHRE).box(29.68, 0.126, 0.296, 0, h, d * 1.147);
    for (let i = -8; i < 8; i++) {
      const x = 1.835 * i, z = d * 1.147;
      g.hex(STEEL).post(0.157, 1.21, 0.179, x, 0.368, z);
      g.hex(i % 3 ? STEEL : JADE).tube([V3(x, i % 2 ? 0.42 : 1.47, z),
        V3(x + 1.83, i % 2 ? 1.47 : 0.42, z)], 0.093, 4);
      g.hex(BRASS).box(0.276, 0.27, 0.273, x, 0.156, z);
      if (d > 0) g.hex(NIGHT).box(0.386, 0.108, 2.25, x, 0.247);
    }
    for (let i = -8; i <= 8; i++) g.hex(AMBER).post(0.054, 1.08, 0.054, i * 1.808, 1.57, d * 1.086);
    for (const h of [2.061, 2.648]) g.hex(AMBER).box(29.63, 0.06, 0.053, 0, h, d * 1.086);
    // The two supports carry the load into the side walls above the gates.
    const u = d * 14.46;
    for (const r of BOTH) {
      g.hex(STEEL).post(0.328, 4.754, 0.318, u, -4.591, r * 1.109);
      g.hex(BRASS).tube([V3(u, -2.43, r * 1.109), V3(u - d * 2.51, 0, r * 1.109)], 0.16, 4);
      g.hex(RED).box(0.743, 0.346, 0.753, u, -3.819, r * 1.109);
    }
    g.hex(STEEL).box(1.347, 0.461, 3.07, u, -4.499);
    g.hex(NIGHT).box(0.135, 0.099, 2.318, 9.39 * d, -0.052);
  }
  g.hex(GRIP).box(29.611, 0.144, 2.104, 0, 1.524);
  g.hex(STEEL).box(3.036, 0.212, 2.33, 0, 0.217);
  g.hex(GRIP).box(6.42, 1.57, 0.226, 0, 0.821, -1.245);
  g.hex(RED).box(6.21, 1.504, 0.223, 0, 0.821, 1.245);
  g.pop();
}

function trolley() {
  const g = new Geo();
  g.hex(NIGHT).box(2.638, 0.383, 2.172);
  for (const d of BOTH) {
    g.hex(OCHRE).box(2.584, 0.368, 0.156, 0, -0.137, 1.104 * d);
    for (const a of BOTH) g.hex(STEEL).cyl(0.216, 0.215, 0.312, 10, a * 0.873, 0.211, 1.143 * d - 0.161, 'z');
    g.hex(OIL).cyl(0.259, 0.259, 1.434, 12, -0.717, -0.447, 0.623 * d, 'x');
    for (let j = -1; j <= 1; j++) g.hex(NIGHT).cyl(0.283, 0.281, 0.073, 12, 0.609 * j, -0.447, d * 0.623, 'x');
    g.surf(S.rubber).color(2.78, 0.17, 0.069).box(0.246, 0.193, 0.207, d * 0.973, -0.331, 1.096).surf(S.concrete);
  }
  return g;
}

function tackle() {
  const g = new Geo();
  for (const d of BOTH) for (const a of BOTH) g.hex(GRIP).tube([V3(0.548 * d, 0, a * 0.619),
    V3(0.361 * d, -2.739, a * 0.219)], 0.032, 5);
  g.hex(OCHRE).box(0.902, 0.58, 0.558, 0, -2.953);
  for (const d of BOTH) g.hex(NIGHT).at(0.211 * d, -2.953, 0, 0, 0, 0.446).box(0.184, 0.554, 0.565).pop();
  const path = [V3(0, -3.24, 0), V3(0, -3.392, 0)];
  for (let i = 0; i < 10; i++) {
    const a = -0.408 + i * 0.561;
    path.push(V3(-0.248 * Math.sin(a), -3.711 + 0.258 * Math.cos(a), 0));
  }
  g.hex(STEEL).tube(path, 0.078, 7);
  return g;
}

function gantryHook(g: Geo) {
  // The balcony's generated hook is already live. Put the crane eye on
  // that exact rail lip and support it from the bracket below the slab.
  hookEye(g, 73, 12.18, 26.16);
  g.at(73, 10.96, 26.04);
  for (const d of BOTH) {
    g.hex(OCHRE).box(0.137, 1.97, 0.178, d * 1.57, 0.049);
    g.hex(RED).tube([V3(d * 1.57, -1.78, 0.006), V3(d * 1.57, -0.123, 0.636)], 0.084, 4);
    g.hex(STEEL).box(0.191, 0.175, 0.812, d * 1.57, -0.128, 0.261);
  }
  g.hex(STEEL).box(16.27, 0.33, 0.367, 0, -0.147, 0.194);
  g.hex(OCHRE).box(3.94, 0.331, 0.127, 0, -0.128, 0.414);
  for (let i = -4; i <= 4; i++) g.at(i * 0.422, -0.135, 0.479, 0, 0, 0.54).hex(NIGHT).box(0.164, 0.251, 0.067).pop();
  g.hex(BRASS).box(0.178, 1.16, 0.103, 0, 0.412, 0.076);
  g.surf(S.emissive).color(1.68, 2.09, 1.72).box(2.67, 0.082, 0.129, 0, -0.335, 0.401).surf(S.concrete);
  g.pop();
}

function screens(g: Geo, phone: boolean) {
  // Curved duct elbows run past the old lift grilles. Keep every intake
  // against a continuous wall, away from the four working entrances.
  for (const [x, z, yaw] of [[62.15, 50.79, Math.PI / 2], [91.82, 47.4, -Math.PI / 2],
      [91.82, 29.58, -Math.PI / 2], [65.51, 26.13, 0], [77, 53.89, Math.PI]]) {
    g.at(x, 0, z, yaw);
    g.hex(STEEL).post(4.63, 4.21, 0.133, 0, 0.18);
    g.hex(NIGHT).box(4.24, 3.26, 0.071, 0, 2.22, 0.078);
    for (let i = 0; i < 13; i++) g.at(0, 0.814 + i * 0.241, 0.131, 0, 0.338)
      .hex(i % 3 ? STEEL : RAIL).box(4.16, 0.158, 0.061).pop();
    for (const d of BOTH) {
      g.hex(STEEL).box(0.07, 3.219, 0.052, d * 1.211, 2.212, 0.216);
      g.hex(OIL).tube([V3(d * 2.617, 0.108, 0.094), V3(d * 2.617, 4.739, 0.093),
        V3(d * 2.347, 4.967, 0.096), V3(0, 4.967, 0.096)], 0.148, 7);
      for (let i = 0; i < 4; i++) g.hex(BRASS).cyl(0.189, 0.19, 0.092, 7, d * 2.614, i * 1.291 + 0.703, 0.096);
    }
    g.hex(STEEL).box(2.21, 0.38, 0.361, 0, 4.323, 0.173);
    g.surf(S.emissive).color(1.622, 1.884, 1.41).box(1.926, 0.147, 0.093, 0, 4.322, 0.344).surf(S.concrete);
    g.pop();
  }
  for (let i = 0; i < 3; i++) {
    const y = 1.28 + i * 0.439;
    g.hex([RED, OIL, JADE][i]).tube([V3(76.711, y, 26.248), V3(86.22, y, 26.251),
      V3(86.72 + i * 0.45, y + 0.49, 26.255), V3(86.72 + i * 0.45, 4.81, 26.255)], 0.129, 7);
  }
  for (const x of [78.32, 81.07, 83.74]) g.hex(RAIL).box(0.093, 1.93, 0.181, x, 1.674, 26.419);
  ivy(g, 63.032, 7.429, 44.916, 2.76, 2.494, phone, Math.PI / 2);
  ivy(g, 91.174, 7.995, 32.014, 2.618, 2.85, phone, -Math.PI / 2);
  ivy(g, 80.761, 6.773, 53.452, 2.456, 2.461, phone, Math.PI);
  ivy(g, 68.321, 10.973, 26.271, 1.617, 3.045, phone);
}

function skylight(g: Geo) {
  // Old wired glass under the cross-tower. Leave a deep rim of dark
  // services outside the translucent panes. Several have been patched.
  g.at(77, 29.38, 40);
  for (let i = -4; i <= 4; i++) {
    const x = i * 2.814;
    g.hex(STEEL).box(0.137, 0.42, 27.8, x, -0.114);
    if (i >= 4) continue;
    for (let j = -4; j < 4; j++) {
      const z = (j + 0.5) * 2.583;
      if (i === 2 && j === -2 || i === -3 && j === 3 || i === 0 && j === 3) g.hex(OIL);
      else {
        const t = 0.81 + 0.33 * Math.sin(i * 4.25 + j * 2.819);
        g.surf(S.emissive).color(t * 0.822, t * 1.054, t * 1.261);
      }
      g.box(2.778, 0.053, 2.514, x + 1.418, -0.037, z).surf(S.concrete);
    }
    for (const dx of [0.927, 1.872]) g.hex(RAIL).box(0.046, 0.121, 20.716, x + dx, -0.117);
  }
  for (let i = -4; i <= 4; i++) {
    const z = i * 2.583;
    g.hex(STEEL).box(29.41, 0.283, 0.127, 0, -0.357, z);
    if (i % 2) continue;
    g.hex(RAIL).box(29.41, 0.278, 0.135, 0, -2.55, z);
    for (let j = -6; j < 6; j++) g.hex(OIL).tube([V3(j * 2.346, j % 2 ? -0.325 : -2.6, z),
      V3((j + 1) * 2.346, j % 2 ? -2.6 : -0.325, z)], 0.087, 4);
  }
  g.pop();
}

function footbridge(g: Geo) {
  for (const { x, y, z } of SERVICE_DOORS) {
    g.at(x, y - YARD.ground, z);
    for (const d of BOTH) {
      g.hex(RED).post(0.157, 3.89, 0.251, d * 1.567, 0, 0);
      g.hex(AMBER).box(0.174, 0.476, 0.269, d * 1.567, 1.164, 0);
    }
    g.hex(STEEL).box(3.35, 0.986, 0.362, 0, 3.375, 0);
    g.hex(BRASS).box(3.31, 0.093, 0.379, 0, 2.879);
    g.surf(S.paper).color(0.264, 2.21, 1.277).box(2.869, 0.059, 0.423, 0, 2.981).surf(S.concrete);
    g.pop();
  }
  for (let i = 1; i < BRIDGE.length; i++) {
    const [a, h] = BRIDGE[i - 1], [c, j] = BRIDGE[i], n = Math.ceil((c - a) / 0.259);
    for (const x of [56.302, 59.698]) {
      for (let k = 0; k <= n; k++) {
        const u = k / n;
        g.hex(k % 7 ? RAIL : STEEL).post(k % 7 ? 0.035 : 0.104, 3.892, k % 7 ? 0.025 : 0.111, x,
          h + (j - h) * u - YARD.ground, a + (c - a) * u);
      }
      for (let k = 0; k < 8; k++) {
        const y = k * 0.49 + 0.136 - YARD.ground;
        g.hex(k === 2 ? AMBER : STEEL).tube([V3(x, h + y, a), V3(x, j + y, c)], k === 2 ? 0.093 : 0.037, 5);
      }
    }
    for (const u of [0.1, 0.6]) {
      const z = a + (c - a) * u, y = h + (j - h) * u - YARD.ground + 3.646;
      g.hex(STEEL).box(3.485, 0.128, 0.266, 58, y, z);
      g.surf(S.emissive).color(1.421, 1.962, 1.091).box(1.219, 0.062, 0.131, 58, y - 0.078, z).surf(S.concrete);
    }
  }
}

function gate() {
  const g = new Geo();
  for (let j = 0; j < 14; j++) {
    g.hex(j % 2 ? STEEL : JADE).box(3.09, 0.218, 0.126, 0, -0.109 - 0.201 * j, 0);
    g.hex(GRIP).box(3.105, 0.032, 0.144, 0, -0.195 - 0.201 * j, 0);
  }
  g.hex(AMBER).box(3.118, 0.182, 0.146, 0, -2.751, 0);
  for (let i = -4; i <= 4; i++) g.at(i * 0.333, -2.757, 0, 0, 0, 0.483).hex(NIGHT).box(0.155, 0.147, 0.164).pop();
  g.surf(S.emissive).color(2.611, 0.152, 0.039).box(0.625, 0.131, 0.167, 0, -1.407).surf(S.concrete);
  return g;
}

function control() {
  const g = new Geo();
  g.hex(BRASS).cyl(0.094, 0.092, 0.287, 8, -0.144, 0, 0, 'x');
  g.hex(STEEL).box(0.039, 0.061, 0.39, 0, 0, -0.209);
  g.hex(RED).cyl(0.081, 0.079, 0.363, 10, -0.181, 0, -0.394, 'x');
  return g;
}

export class YardFight {
  readonly group = new THREE.Group();
  private readonly ink = paint();
  private readonly scene: THREE.Scene;
  private lid?: THREE.Object3D;
  private readonly doors: THREE.Mesh[];
  private readonly arm: THREE.Mesh;
  private readonly trolley: THREE.Mesh;
  private readonly block: THREE.Mesh;

  private part(g: Geo, name: string, x = 0, y = 0, z = 0) {
    const mesh = new THREE.Mesh(g.build(), this.ink.m);
    mesh.name = name;
    mesh.position.set(x, y, z);
    this.group.add(mesh);
    return mesh;
  }

  constructor(scene: THREE.Scene, phone: boolean) {
    this.scene = scene;
    const bridge = new Geo();
    footbridge(bridge);
    this.part(bridge, 'Maintenance footbridge');
    this.doors = SERVICE_DOORS.map(({x,y,z}) => this.part(gate(), 'Footbridge shutter', x, y - YARD.ground + 2.84, z));
    const body = new Geo();
    cabin(body, phone);
    dispatch(body);
    loadingRoof(body);
    scales(body);
    portals(body);
    const overhead = new Geo();
    truss(overhead);
    gantryHook(overhead);
    screens(overhead, phone);
    skylight(overhead);
    this.part(overhead, 'Weighing gantry');
    this.trolley = this.part(trolley(), 'Chain winch', 0, 9.87, 38.38);
    this.block = this.part(tackle(), 'Travelling hook', 0, 9.451, 38.38);
    for (const [x, z, n] of SCRAP) for (let i = 0; i < n; i++) crate(body, x, 0.964 * i, z, i === 0);
    this.part(body, 'Salvage coach');
    this.arm = this.part(control(), 'Dispatch handle', 71.97, 1.222, 45.238);
    legends(this.group, [
      ['屋頂通道', 'Roof walk', 89.69, 4.49, 32.799, 2.21, 0, 'gold'],
      ['維修天橋', 'Maintenance', 58, 9.378, 17.173, 3.027, Math.PI, 'jade'],
      ['維修天橋', 'Maintenance', 58, 3.378, 34.609, 3.027, 0, 'jade'],
      ['穿樓站', 'Through-Tower Station', 77, 11.081, 39.762, 5.88, 0, 'wine'],
      ['載重五噸', '5 tonne limit', 77, 11.081, 37.003, 5.9, Math.PI, 'gold'],
      ['大堂', 'Concourse', 62.362, 4.682, 39, 3.91, Math.PI / 2, 'jade'],
      ['過磅處', 'Weighing Yard', 91.652, 4.682, 37, 3.912, -Math.PI / 2, 'wine'],
      ['南閘', 'South Gate', 69, 4.682, 53.628, 3.841, Math.PI, 'jade'],
      ['南閘', 'South Gate', 84, 4.682, 53.628, 3.55, Math.PI, 'jade'],
      ['調度', 'Dispatch', 71.97, 1.595, 45.364, 1.221, Math.PI, 'gold'],
      ['修車段', 'Car Works', 77.05, 3.569, 47.933, 1.24, Math.PI, 'wine'],
    ]);
    this.group.name = 'Tower Yard';
    this.group.position.y = SQUARE_Y + YARD.ground;
    scene.add(this.group);
  }

  update(eye: Vec, seconds: number, active = false, dispatched = false, open = false, seat = false) {
    if (seat && !this.lid) this.lid = this.scene.getObjectByName('Rear inspection hatch');
    if (this.lid) this.lid.rotation.z = seat ? -1.12 : 0;
    this.group.visible = Math.hypot(eye.x - 77, eye.y - SQUARE_Y - 11, eye.z - 40) < 91;
    if (!this.group.visible) return;
    this.ink.active.value = active ? 1.27 + 0.83 * Math.sin(seconds * 7.75) : dispatched ? 0.032 : 0.43;
    this.ink.unlocked.value = open ? 1 : 0;
    for (const door of this.doors) door.scale.y = open ? 0.032 : 1;
    this.ink.sent.value = dispatched ? 1.05 : 0;
    // Driven from one phase so a swinging load trails the acceleration.
    const phase = seconds * 0.29, swing = Math.sin(phase);
    this.block.position.x = this.trolley.position.x = 77 + 8.8 * swing;
    this.block.rotation.z = 0.077 * swing + 0.018 * Math.sin(1.654 * seconds);
    this.block.rotation.y = 0.27 * Math.sin(0.641 * seconds);
    this.arm.rotation.x = dispatched ? 0.038 : -0.951;
  }
}

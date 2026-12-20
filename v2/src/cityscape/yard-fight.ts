// Tower Yard. The coach is a climbable retired body with an open saloon.
// Keep the loading roof, the stair and the scales visible to one another.
import * as THREE from 'three/webgpu';
import type { Vec } from '../core/hook';
import { SQUARE_Y } from '../ground/atlas';
import { Geo, S, V3 } from '../look/geo';
import { bakeNoise } from '../look/noise';
import { abs, attribute, float, min, mix, normalWorldGeometry, positionGeometry, smoothstep, step, texture, uniform, vec2, vec3 } from '../look/tsl';
import { SCRAP, YARD } from '../places/stack/yard-fight';
import { AMBER, BOTH, CIRCLE } from './hoist';
import { crate, hookEye, ivy } from './yard';
import { legends } from './plates';

const NIGHT = 0x242427, GRIP = 0x302b27, STEEL = 0x59615d, RAIL = 0x8d877c;
const BARE = 0xc9bda6, BRASS = 0xb5864b, OIL = 0x694737, RED = 0x9c2617, JADE = 0x376460;
const CHALK = 0xdfdac3, FABRIC = 0x86493b, OCHRE = 0xe1a439;

function paint() {
  const marks = bakeNoise(), m = new THREE.MeshStandardNodeMaterial();
  const active = uniform(0), sent = uniform(0);
  const col = attribute('aCol', 'vec4'), face = attribute('aFace', 'vec4'), p = positionGeometry;
  const bands = texture(marks, vec2(p.x.add(p.z).mul(0.26), p.y.mul(0.042).add(p.z.mul(0.058))));
  const spots = texture(marks, vec2(p.x.add(p.y).mul(0.58), p.z.add(p.y.mul(0.41)).mul(0.64)));
  const rim = min(face.xy, face.zw.sub(face.xy));
  const lip = float(1).sub(smoothstep(0.007, 0.047, min(rim.x, rim.y)));
  const chips = lip.mul(smoothstep(0.25, 0.76, spots.a));
  const patina = smoothstep(0.57, 0.73, bands.g.mul(0.8).add(spots.b.mul(0.2)));
  const finish = col.rgb.mul(spots.r.mul(0.78).add(0.66).mul(bands.r.mul(0.58).add(0.66)));
  const oxides = mix(finish, vec3(0.19, 0.069, 0.028), patina.mul(0.61));
  const worn = mix(oxides, vec3(0.52, 0.408, 0.27), chips.mul(0.67));
  const is = (code: number) => float(1).sub(step(0.4, abs(col.w.sub(code))));
  const lights = is(S.emissive).add(is(S.rubber).mul(active)).add(is(S.gold).mul(sent));
  const base = mix(worn, col.rgb.mul(0.066), is(S.emissive).add(is(S.rubber)).add(is(S.gold)));
  m.name = 'Tower Yard • enamel, grime and split lacquer';
  m.colorNode = base;
  m.metalnessNode = float(0.31).add(chips.mul(0.27)).mul(float(1).sub(is(S.cloth)));
  m.roughnessNode = spots.g.mul(0.43).add(0.31).add(is(S.cloth).mul(0.16));
  m.emissiveNode = base.mul(normalWorldGeometry.y.mul(0.086).add(0.235)).add(col.rgb.mul(lights));
  return { m, active, sent };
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
  private readonly arm: THREE.Mesh;

  private part(g: Geo, name: string, x = 0, y = 0, z = 0) {
    const mesh = new THREE.Mesh(g.build(), this.ink.m);
    mesh.name = name;
    mesh.position.set(x, y, z);
    this.group.add(mesh);
    return mesh;
  }

  constructor(scene: THREE.Scene, phone: boolean) {
    const body = new Geo();
    cabin(body, phone);
    dispatch(body);
    loadingRoof(body);
    for (const [x, z, n] of SCRAP) for (let i = 0; i < n; i++) crate(body, x, 0.964 * i, z, i === 0);
    this.part(body, 'Salvage coach');
    this.arm = this.part(control(), 'Dispatch handle', 71.97, 1.222, 45.238);
    legends(this.group, [
      ['屋頂通道', 'Roof walk', 89.69, 4.49, 32.799, 2.21, 0, 'gold'],
      ['調度', 'Dispatch', 71.97, 1.595, 45.364, 1.221, Math.PI, 'gold'],
      ['修車段', 'Car Works', 77.05, 3.569, 47.933, 1.24, Math.PI, 'wine'],
    ]);
    this.group.name = 'Tower Yard';
    this.group.position.y = SQUARE_Y + YARD.ground;
    scene.add(this.group);
  }

  update(eye: Vec, seconds: number, active = false, dispatched = false) {
    this.group.visible = Math.hypot(eye.x - 77, eye.y - SQUARE_Y - 11, eye.z - 40) < 91;
    if (!this.group.visible) return;
    this.ink.active.value = active ? 1.27 + 0.83 * Math.sin(seconds * 7.75) : dispatched ? 0.032 : 0.43;
    this.ink.sent.value = dispatched ? 1.05 : 0;
    this.arm.rotation.x = dispatched ? -0.953 : 0.939;
  }
}

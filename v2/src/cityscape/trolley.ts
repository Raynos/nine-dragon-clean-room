// Cast iron paving for a steerable freight trolley. Read the same profile
// as the mover at every bend, joint, switch and boundary between flights.
import * as THREE from 'three/webgpu';
import type { Trolley } from '../chapter/trolley';
import { Geo, S, V3 } from '../look/geo';
import { TREAD_HALF } from '../places/stack/steps';
import { DELIVERY_RINGS, TROLLEY, trolleyPose, type TrolleyBranch } from '../places/stack/trolley';
import { BOTH, CIRCLE, LINEN } from './hoist';

const PI = Math.PI;
const RED = 0xb9331a, OXIDE = 0x672615, GOLD = 0xe1a738, STEEL = 0x384245;
const TIMBER = 0xa77243, OAK = 0x825639, RAIL = 0xad9d81, NIGHT = 0x22282a;
type State = Trolley['state'];

function road(g: Geo, from: number, to: number, path: TrolleyBranch, phone: boolean) {
  const start = trolleyPose(from, path), finish = trolleyPose(to, path);
  const x = finish.x - start.x, y = finish.y - start.y, z = finish.z - start.z;
  const point = (u: number, h: number, d: number) => V3(start.x + x * u, start.y + y * u + h, start.z + z * u + d);
  // Around the switch the second track overlays the first, flush at the
  // joint and slightly higher through the frog, to avoid coplanar paint.
  const base = path === 'high' ? 0.011 : 0.005;
  const strip = (a: number, b: number, h: number, color: number, u = 0, v = 1) => {
    const top = h + base;
    g.hex(color).quad(point(u, top, a), point(u, top, b), point(v, top, b), point(v, top, a));
  };
  strip(-TREAD_HALF, TREAD_HALF, 0, NIGHT);
  for (const d of BOTH) {
    const w = d * TREAD_HALF;
    // Hide the gap to the stair on the outside of the curved approach.
    const lip = Math.abs(z) > 0 && y < 0 ? 0.461 : 0.052;
    strip(Math.min(w, w + d * lip), Math.max(w, w + d * lip), 0.003, STEEL);
    g.hex(NIGHT).grid(1, 1, (u, v, out) => out.copy(point(u, -v * 0.348, w)), 1, 1, true);
  }
  const count = Math.max(1, Math.round(Math.hypot(x, y, z) / 0.617));
  for (let i = 0; i < count; i++) {
    const u = i / count, v = (i + 0.943) / count;
    strip(-1.692, 1.692, 0.002, i % 3 ? 0x49463f : 0x4b4b45, u, v);
    if (i % 2) continue;
    for (const d of BOTH) {
      strip(d * 1.639 - 0.096, d * 1.639 + 0.096, 0.011, i % 4 ? OXIDE : GOLD, u, v);
      if (phone) continue;
      const p = point(u + 0.47 / count, 0.015, 1.169 * d);
      g.hex(RAIL).cyl(0.038, 0.038, 0.016, 5, p.x, p.y, p.z);
    }
  }
  for (const d of BOTH) {
    const k = d * 0.439;
    strip(k - 0.17, k + 0.17, 0.006, NIGHT);
    strip(k - 0.091, k + 0.091, 0.014, RAIL);
    strip(k - 0.032, k + 0.032, 0.017, 0xc7bfae);
    strip(d * 1.394 - 0.034, d * 1.394 + 0.034, 0.013, STEEL);
  }
  // The long centre slot takes the return rope through the brake drums.
  strip(-0.1, 0.1, 0.008, NIGHT);
  g.hex(TIMBER).tube([point(0, 0.011, 0), point(1, 0.011, 0)], 0.024, 6);
}

export function grade(g: Geo, phone: boolean) {
  const run = (bounds: number[], path: TrolleyBranch) => {
    for (let j = 1; j < bounds.length; j++) road(g, bounds[j - 1], bounds[j], path, phone);
  };
  run([TROLLEY.start, -66, -50, -42, -35, -29, -26, -23, -18, -12, -6, 1, 4, 20, 28, 44, TROLLEY.finish], 'low');
  run([-23, -18, -11, -5, 1], 'high');
  for (const x of [TROLLEY.start, TROLLEY.finish]) {
    const a = trolleyPose(x, 'low');
    for (const d of BOTH) {
      const end = x > 0 ? 1 : -1, u = x + end * 1.113;
      g.hex(STEEL).post(0.234, 0.497, 0.263, u, a.y, a.z + d * 0.554);
      g.hex(RED).box(0.166, 0.194, 0.401, u - end * 0.114, a.y + 0.418, a.z + d * 0.554);
      g.hex(GOLD).box(0.069, 0.237, 0.211, u - end * 0.216, a.y + 0.411, a.z + d * 0.554);
    }
  }
}

function cart(g: Geo) {
  const h = TROLLEY.deck;
  for (let i = -3; i <= 3; i++) g.hex(i % 2 ? TIMBER : OAK).box(1.155, 0.09, 0.237, 0, h - 0.045, i * 0.246);
  for (const d of BOTH) {
    g.hex(OXIDE).box(0.082, 0.162, 1.738, d * 0.547, h - 0.074);
    g.hex(GOLD).box(0.048, 0.018, 1.737, d * 0.551, h + 0.009);
    g.hex(STEEL).box(0.135, 0.117, 1.752, d * 0.41, h - 0.148);
    g.hex(RED).box(1.174, 0.216, 0.089, 0, h - 0.094, d * 0.843);
    g.hex(NIGHT).box(0.964, 0.111, 0.071, 0, h - 0.142, d * 0.912);
    for (let k = -3; k <= 3; k++)
      g.at(k * 0.143, h - 0.086, d * 0.887, 0, 0, -0.372).hex(GOLD).box(0.049, 0.121, 0.008).pop();
    for (const end of BOTH) g.hex(RAIL).cyl(0.031, 0.03, 0.026, 6, d * 0.51, h, end * 0.768);
    g.hex(RED).post(0.058, 0.606, 0.057, d * 0.514, h, 0.759);
    g.hex(NIGHT).cyl(0.089, 0.089, 0.187, 8, d * 0.417, h + 0.291, 0.753, 'z');
    g.surf(S.emissive).color(3.754, 2.163, 0.832).cyl(0.069, 0.069, 0.04, 8, d * 0.417, h + 0.291, 0.934, 'z').surf(S.concrete);
  }
  g.hex(RED).tube([V3(-0.517, h + 0.563, 0.758), V3(-0.452, h + 0.669, 0.758),
    V3(0.452, h + 0.669, 0.758), V3(0.517, h + 0.563, 0.758)], 0.034);
  g.hex(NIGHT).cyl(0.046, 0.046, 0.72, 8, -0.36, h + 0.669, 0.758, 'x');
  g.hex(STEEL).box(0.614, 0.295, 0.081, 0, h + 0.348, 0.754);
  g.hex(LINEN).box(0.071, 0.17, 0.124, 0, h + 0.345, 0.751);
  for (const d of BOTH) g.at(d * 0.172, h + 0.349, 0.751, 0, 0, 0.42 * d).hex(LINEN).box(0.06, 0.176, 0.126).pop();
}

function axle() {
  const g = new Geo();
  g.hex(STEEL).cyl(0.051, 0.051, 1.081, 8, -0.54, 0, 0, 'x');
  for (const d of BOTH) {
    const x = d * 0.439;
    g.hex(STEEL).cyl(0.152, 0.152, 0.159, 12, x - 0.079, 0, 0, 'x');
    g.hex(RAIL).cyl(0.157, 0.157, 0.089, 12, x - 0.044, 0, 0, 'x');
    g.hex(RED).cyl(0.118, 0.118, 0.189, 10, x - 0.094, 0, 0, 'x');
    for (let j = 0; j < 3; j++) g.at(x + 0.097 * d, 0, 0, 0, j * PI / 3).hex(GOLD).box(0.019, 0.176, 0.026).pop();
  }
  return g.build();
}

function hoops(material: THREE.Material) {
  const body = new Geo(), active = new Geo();
  const circle = (r: number) => Array.from({ length: 27 }, (_, i) => V3(0, r * Math.sin(i * CIRCLE / 26), r * Math.cos(i * CIRCLE / 26)));
  body.hex(0x916335).tube(circle(0.604), 0.079);
  body.hex(GOLD).box(0.111, 0.174, 0.164, 0, 0.671);
  body.hex(STEEL).cyl(.019, .019, 2.687, 5, 0, .711, 0);
  for (const d of BOTH) body.hex(NIGHT).tube([V3(0, 3.366, 0), V3(0, 3.814, 2.717 * d),
    V3(0, 4.453, 5.114 * d)], .021, 4);
  for (let i = 0; i < 8; i++)
    body.at(0, 0, 0, 0, PI * i / 4).hex(RED).box(0.163, 0.161, 0.124, 0, 0.603).pop();
  active.surf(S.emissive).color(0.476, 3.981, 1.679).tube(circle(0.533), 0.043, 6);
  const frame = body.build(), light = active.build();
  return DELIVERY_RINGS.map(() => {
    const g = new THREE.Mesh(frame, material), on = new THREE.Mesh(light, material);
    g.add(on);
    return { g, on };
  });
}

function defences(material: THREE.Material) {
  // Folding riot screens leave a corridor between them for the line of
  // guards. A freight impact forces the screens down against the paving.
  const panel = new Geo();
  panel.hex(0x484939).box(.177, 1.526, 1.439, 0, .803);
  for (const d of BOTH) {
    panel.hex(NIGHT).post(.22, 1.638, .097, 0, 0, .693 * d);
    panel.hex(STEEL).box(.251, .189, 1.462, 0, .839 + d * .658);
    panel.hex(GOLD).box(.204, .085, 1.418, 0, .841 + d * .462);
    panel.hex(RED).box(.194, .278, .681, 0, .877);
    panel.hex(NIGHT).box(.201, .109, .853, 0, 1.181);
  }
  for (let i = -2; i <= 2; i++)
    panel.at(0, .574, i * .227, .404).hex(GOLD).box(.196, .231, .087).pop();
  const shell = panel.build();
  return BOTH.map(d => {
    const mesh = new THREE.Mesh(shell, material);
    mesh.position.set(TROLLEY.shield, trolleyPose(TROLLEY.shield, 'low').y + .037, 69 + 2.362 * d);
    mesh.rotation.y = d * .231;
    return mesh;
  });
}

export class Freight {
  readonly group = new THREE.Group();
  readonly cart = new THREE.Group();
  private readonly axles: THREE.Mesh[];
  private readonly brake: THREE.Mesh;
  private readonly hoops;
  private readonly screens;
  private breached: boolean | null = null;
  private struck = 0;
  private roll = 0;
  private last = 0;
  constructor(material: THREE.Material) {
    const g = new Geo(), lever = new Geo(), pair = axle();
    cart(g);
    this.cart.name = 'Freight trolley';
    this.cart.add(new THREE.Mesh(g.build(), material));
    this.axles = BOTH.map(() => new THREE.Mesh(pair, material));
    lever.hex(STEEL).cyl(0.039, 0.033, 0.677, 7);
    lever.hex(RED).sphere(0.088, 0, 0.721, 0, 8, 5);
    lever.hex(GOLD).cyl(0.041, 0.041, 0.132, 7, 0, 0.542);
    this.brake = new THREE.Mesh(lever.build(), material);
    this.brake.position.set(0.529, TROLLEY.deck, 0.209);
    this.cart.add(this.brake, ...this.axles);
    this.hoops = hoops(material);
    this.screens = defences(material);
    this.group.add(this.cart, ...this.hoops.map(h => h.g), ...this.screens);
  }

  update(seconds: number, state: State) {
    const { pose: p, branch, mode, speed, trial } = state;
    const dt = Math.min(0.083, Math.max(0, seconds - this.last));
    this.last = seconds;
    this.roll += speed * dt / 0.157 * (mode === 'returning' ? -1 : 1);
    this.cart.position.set(p.x, p.y, p.z);
    // The freight platform is self-levelling. Its kinematic top stays
    // horizontal while both axles independently follow the grade.
    this.cart.rotation.y = p.yaw;
    for (const [i, pair] of this.axles.entries()) {
      const z = i ? 0.461 : -0.461;
      const y = trolleyPose(p.x + Math.sin(p.yaw) * z, branch).y - p.y;
      pair.position.set(0, y + 0.177, z);
      pair.rotation.x = this.roll;
    }
    this.brake.rotation.x = state.brake ? -0.679 : 0.193;
    if (this.breached !== state.breached) {
      this.struck = this.breached === false ? seconds : seconds - 1;
      this.breached = state.breached;
    }
    for (const [i, panel] of this.screens.entries()) {
      const t = this.breached ? Math.min(1, Math.max(0, (seconds - this.struck) * (i ? 2.74 : 3.19))) : 0;
      panel.rotation.z = -t * t * 1.509;
      panel.position.x = TROLLEY.shield + t * (.692 + i * .297);
    }
    for (const [i, { x, offset }] of DELIVERY_RINGS.entries()) {
      const { g, on } = this.hoops[i];
      g.visible = !!trial && trial.next <= i;
      if (!g.visible) continue;
      const r = trolleyPose(x, branch, offset);
      g.position.set(r.x, r.y + TROLLEY.deck + 1.2, r.z);
      on.visible = trial?.next === i;
    }
  }
}

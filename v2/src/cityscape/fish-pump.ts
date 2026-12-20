// Goldfish Steps. The pressure dial, the three rotating controls and
// the order on the enamel slats use the same state as the repair prompts.
import * as THREE from 'three/webgpu';
import type { FishPump } from '../chapter/fish-pump';
import { SQUARE_Y } from '../ground/atlas';
import { Geo, V3 } from '../look/geo';
import { abs, attribute, float, step, uniform } from '../look/tsl';
import { PUMP_FITTINGS } from '../places/stack/market';
import { AMBER, BOTH, CIRCLE, JADE, LINEN, OXIDE, STEEL } from './hoist';
import { legends } from './plates';
import { wheel } from './pressure';

type State = FishPump['state'];
type Part = typeof PUMP_FITTINGS[number];
type Signs = Parameters<typeof legends>[1];
const BLUE = 0x287ead, INK = 0x192d32, BRASS = 0xc49450, RED = 0xcc351d;
const colours = { gauge: JADE, intake: BLUE, outlet: RED, prime: AMBER };
const label = {
  gauge: ['含氧量', 'Tank oxygen', 'ink'], intake: ['進氣', 'Intake', 'jade'],
  outlet: ['回流', 'Return', 'wine'], prime: ['手泵', 'Primer', 'gold'],
} as const;
const turn = (oxygen: number) => (oxygen - 0.5) * 4.39;

// The front of each cabinet is the local z=0 plane. The shallowest one
// sits right on the aquarium glass and leaves the sprayer approach clear.
function cabinet(g: Geo, p: Part, phone: boolean) {
  const { w, h, depth, id } = p;
  const enamel = colours[id];
  g.hex(INK).post(w, 0.653, depth, 0, -0.437, -depth / 2);
  g.hex(STEEL).post(w - 0.093, h - 0.17, depth - 0.066, 0, 0.139, -depth / 2);
  g.hex(enamel).post(w - 0.136, h - 0.337, 0.053, 0, 0.236, -0.042);
  g.hex(INK).box(w, 0.086, depth, 0, h - 0.043, -depth / 2);
  g.hex(BRASS).box(w, 0.035, depth, 0, 0.21, -depth / 2);
  for (const side of BOTH) {
    const x = side * (w / 2 - 0.061);
    g.hex(INK).post(0.068, h - 0.249, 0.077, x, 0.214, -0.028);
    for (const y of [0.32, h * 0.46, h - 0.182]) {
      g.hex(BRASS).cyl(0.027, 0.024, 0.029, 6, x, y, 0.007, 'z');
      if (!phone) g.hex(INK).box(0.029, 0.006, 0.004, x, y, 0.036);
    }
    g.hex(INK).box(0.08, h * 0.37, depth * 0.61, side * (w / 2 - 0.057), h * 0.526, -depth / 2);
    if (!phone && depth > 0.5) {
      for (let i = 0; i < 9; i++) g.hex(STEEL).box(0.064, 0.029, depth * 0.588, side * (w / 2 - 0.031), h * (0.355 + 0.042 * i), -depth / 2);
    }
  }
  if (id === 'gauge') return;
  const y = id === 'prime' ? 1.03 : 0.943;
  g.hex(INK).cyl(0.349, 0.341, 0.028, 24, 0, y, -0.018, 'z');
  g.hex(BRASS).cyl(0.214, 0.182, 0.031, 16, 0, y, 0.005, 'z');
  for (let j = 0; j < 8; j++) {
    const a = j * CIRCLE / 8;
    g.hex(STEEL).cyl(0.023, 0.021, 0.019, 6, 0.148 * Math.sin(a), y + 0.148 * Math.cos(a), 0.034, 'z');
  }
  g.hex(INK).box(w * 0.87, 0.251, 0.058, 0, h - 0.249, -0.02);
  for (const side of BOTH) {
    const x = side * w * 0.349;
    g.hex(BRASS).tube([V3(x * 0.38, 0.632, 0.033), V3(x, 0.558, 0.033), V3(x, -0.424, 0.033)], 0.035, 7);
    for (const foot of [-0.051, 0.377]) g.hex(STEEL).cyl(0.05, 0.05, 0.069, 7, x, foot, 0.033);
  }
  g.hex(INK).box(0.494, 0.182, 0.052, 0, 0.421, 0.002);
  for (let j = -3; j <= 3; j++) g.hex(STEEL).box(0.018, 0.137, 0.034, 0.061 * j, 0.419, 0.028);
}

function oxygenMeter(g: Geo, phone: boolean) {
  const seg = phone ? 24 : 40;
  g.at(0, 1.49, 0);
  g.hex(INK).cyl(0.511, 0.513, 0.109, seg, 0, 0, -0.029, 'z');
  g.hex(BRASS).cyl(0.511, 0.497, 0.041, seg, 0, 0, 0.074, 'z');
  g.hex(INK).cyl(0.467, 0.466, 0.017, seg, 0, 0, 0.109, 'z');
  g.hex(LINEN).cyl(0.446, 0.446, 0.017, seg, 0, 0, 0.114, 'z');
  for (const [lo, hi, colour] of [[0, 0.25, RED], [0.25, 0.5, AMBER], [0.5, 1, JADE]]) {
    g.hex(colour).grid(12, 1, (u, v, p) => {
      const a = turn(lo + (hi - lo) * u), r = 0.289 + v * 0.084;
      p.set(r * Math.sin(a), r * Math.cos(a), 0.133);
    }, 0.42, 0.084, true);
  }
  const ticks = phone ? 16 : 32;
  for (let i = 0; i <= ticks; i++) {
    const major = i % (ticks / 8) === 0;
    g.at(0, 0, 0, 0, 0, -turn(i / ticks));
    g.hex(INK).box(major ? 0.016 : 0.008, major ? 0.084 : 0.031, 0.009, 0, major ? 0.372 : 0.397, 0.136);
    g.pop();
  }
  for (const side of BOTH) {
    g.hex(INK).box(0.087, 0.013, 0.012, side * 0.219, -0.255, 0.136);
    if (side > 0) g.box(0.013, 0.087, 0.012, 0.219, -0.255, 0.136);
  }
  // Three bubbles screened on the ceramic face, below the needle pivot.
  for (const [x, y, r] of [[-0.042, -0.291, 0.05], [0.039, -0.202, 0.037], [-0.017, -0.144, 0.021]]) {
    g.hex(BLUE).cyl(r, r, 0.006, 12, x, y, 0.131, 'z');
    g.hex(LINEN).cyl(r * 0.7, r * 0.7, 0.006, 12, x, y, 0.135, 'z');
  }
  g.pop();
  g.hex(INK).box(1.125, 0.724, 0.071, 0, 0.605, -0.012);
  for (let j = 0; j < 3; j++) {
    g.hex(STEEL).box(0.827, 0.197, 0.036, 0, 0.82 - j * 0.215, 0.024);
    for (const d of BOTH) g.hex(BRASS).cyl(0.056, 0.049, 0.035, 10, d * 0.481, 0.82 - j * 0.215, 0.018, 'z');
  }
}

function airLine(g: Geo) {
  // Follow the grade above head height. Two brass elbows cross to the
  // opposite pavement beside the first meter and the return valve.
  const y = (x: number) => 1.36 - (x + 20) * 0.2;
  for (const { at, z, d, depth, h, id } of PUMP_FITTINGS) {
    const x = at.x + d * 0.272, bottom = at.y - SQUARE_Y + h - 0.01;
    const back = z + d * (depth / 2 - 0.121);
    g.hex(colours[id]).tube([V3(x, bottom, back), V3(x, y(x) - 0.16, back), V3(x, y(x), back + 0.158 * d), V3(x, y(x), 56 - 2.213 * d)], 0.066, 9);
    for (const a of [bottom + 0.043, y(x) - 0.315]) g.hex(BRASS).cyl(0.089, 0.089, 0.085, 8, x, a, back);
  }
  for (const d of BOTH) {
    const z = 56 - 2.213 * d;
    g.hex(JADE).tube([V3(-58.68, y(-58.68), z), V3(-22.28, y(-22.28), z)], 0.078, 8);
    for (const x of [-58.55, -54.62, -50.91, -47.04, -44.07, -40.54, -36.43, -32.93, -29.39, -25.92, -22.375]) {
      g.at(x, y(x), z, 0, 0, -Math.atan(0.2)).hex(BRASS).cyl(0.095, 0.095, 0.17, 8, -0.085, 0, 0, 'x').pop();
    }
  }
  for (const x of [-58.57, -44.07, -22.34]) {
    g.hex(JADE).cyl(0.063, 0.063, 4.42, 8, x, y(x), 53.79, 'z');
    for (const d of BOTH) g.hex(BRASS).cyl(0.075, 0.075, 0.153, 8, x, y(x), 55.927 + d * 1.891, 'z');
  }
}

function indicators() {
  const m = new THREE.MeshBasicNodeMaterial(), c = attribute('aCol', 'vec4');
  const colours = Array.from({ length: 7 }, () => uniform(new THREE.Color()));
  m.name = 'Emergency aerator • order and pressure';
  m.colorNode = c.rgb.mul(colours.reduce((sum, value, i) =>
    sum.add(value.mul(float(1).sub(step(0.4, abs(c.w.sub(i)))))), float(0.012)));
  return { m, colours };
}

export class Aerator {
  readonly group = new THREE.Group();
  private readonly order = [new THREE.Group(), new THREE.Group()];
  private readonly signals = indicators();
  private readonly parts: { id: Part['id']; mesh: THREE.Mesh }[] = [];
  private last = -1;
  constructor(paint: THREE.Material, phone: boolean) {
    const g = new Geo(), lights = new Geo(), plates: Signs = [];
    this.group.name = 'Emergency aerator';
    airLine(g);
    for (const [i, p] of PUMP_FITTINGS.entries()) {
      const { id, d, h, z, w, at: { x } } = p;
      const yaw = d < 0 ? Math.PI : 0, y = p.at.y - SQUARE_Y, face = z + d * p.depth / 2;
      g.at(x, y, face, yaw); lights.at(x, y, face, yaw);
      cabinet(g, p, phone);
      const [zh, title, coat] = label[id];
      plates.push([zh, title, x, y + h - 0.239, face + d * 0.019, w * 0.833, yaw, coat]);
      const moving = new Geo();
      if (id === 'gauge') {
        oxygenMeter(g, phone);
        moving.hex(RED).post(0.021, 0.469, 0.017, 0, -0.086);
        moving.hex(INK).cyl(0.048, 0.046, 0.028, 10, 0, 0, -0.008, 'z');
        moving.hex(BRASS).cyl(0.029, 0.026, 0.015, 10, 0, 0, 0.019, 'z');
        for (const [side, group] of this.order.entries()) {
          const order = side ? ['outlet', 'intake', 'prime'] as const : ['intake', 'outlet', 'prime'] as const;
          legends(group, order.map((valve, j) => {
            const [zh, name, coat] = label[valve];
            return [zh, (j + 1) + '  ' + name, x, y + 0.821 - j * 0.215, face + d * 0.047, 0.771, yaw, coat];
          }));
          this.group.add(group);
        }
        for (const [j, channel] of ([4, 5, 6] as const).entries()) for (const d of BOTH) {
          lights.surf(channel).color(1, 1, 1).sphere(0.042, d * 0.481, 0.82 - j * 0.215, 0.054, 8, 4, 1, 1, 0.611);
        }
      } else {
        const r = id === 'prime' ? 0.372 : 0.287;
        wheel(moving, r, colours[id], id === 'prime' ? 5 : 6);
        moving.hex(LINEN).box(0.056, 0.135, 0.029, 0, r * 0.766, 0.029);
        if (id === 'prime') {
          moving.hex(STEEL).cyl(0.029, 0.029, 0.125, 8, 0, r, 0, 'z');
          moving.hex(OXIDE).cyl(0.039, 0.045, 0.141, 9, 0, r, 0.107, 'z');
        }
      }
      const mesh = new THREE.Mesh(moving.build(), paint);
      mesh.name = 'Oxygen • ' + id;
      mesh.position.set(x, y + (id === 'gauge' ? 1.49 : id === 'prime' ? 1.03 : 0.943), face + d * (id === 'gauge' ? 0.165 : 0.098));
      mesh.rotation.order = 'YXZ';
      mesh.rotation.y = yaw;
      this.parts.push({ id, mesh });
      this.group.add(mesh);
      for (const side of BOTH) {
        g.hex(INK).cyl(0.087, 0.083, 0.07, 9, side * w * 0.344, h - 0.004, -0.093);
        lights.surf(([0, 1, 2, 3] as const)[i]).color(1, 1, 1)
          .cyl(0.068, 0.069, 0.112, 9, side * w * 0.344, h + 0.066, -0.093)
          .sphere(0.069, side * w * 0.344, h + 0.173, -0.093, 8, 4, 0.591);
      }
      g.pop(); lights.pop();
    }
    this.group.add(new THREE.Mesh(g.build(), paint), new THREE.Mesh(lights.build(), this.signals.m));
    legends(this.group, plates);
  }

  update(seconds: number, state?: State | null) {
    const air = state?.oxygen ?? 1, sequence = state?.order ?? [], done = state?.steps ?? 0;
    const dt = this.last < 0 || seconds - this.last > 0.6 ? 1 : Math.max(0, seconds - this.last);
    this.last = seconds;
    const flash = 0.64 + 0.36 * Math.sin(seconds * (air < 0.25 ? 10 : 6));
    const alarm = state?.phase === 'warning' || state?.phase === 'crew';
    const amber = state?.phase === 'repair';
    const light = (i: number, active: boolean, ok: boolean) => {
      const c = this.signals.colours[i].value;
      if (active) c.setRGB(4.6 * flash, (alarm ? 0.14 : 1.61) * flash, 0.052);
      else if (ok) c.setRGB(0.07, 1.65 * air + 0.53, 0.927);
      else c.setRGB(0.097, 0.112, 0.09);
    };
    for (const [i, group] of this.order.entries()) group.visible = sequence.length > 0 && (sequence[0] === 'outlet' ? 1 : 0) === i;
    for (let i = 0; i < 3; i++) light(i + 4, amber && done === i, i < done);
    for (const [i, { id, mesh }] of this.parts.entries()) {
      const n = id === 'gauge' ? -1 : sequence.indexOf(id);
      const set = n >= 0 && n < done;
      const active = id === 'gauge' ? alarm : amber && n === done;
      light(i, active, set || (!alarm && !amber && air > 0.42));
      if (id === 'gauge') mesh.rotation.z = -turn(air);
      else if (id === 'prime' && !alarm && !amber) mesh.rotation.z = (mesh.rotation.z - dt * air * 2.94) % CIRCLE;
      else mesh.rotation.z += ((set ? -2.47 : 0) - mesh.rotation.z) * Math.min(1, dt * 8);
    }
  }
}

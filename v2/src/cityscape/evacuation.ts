// The lower city's emergency gates share their origins and widths with
// Escape's colliders. The release wheel stays visible during the choice.
import * as THREE from 'three/webgpu';
import type { Escape } from '../chapter/escape';
import type { Vec } from '../core/hook';
import { Geo, S, V3 } from '../look/geo';
import { ESCAPE } from '../places/stack/escape';
import { AMBER, BOTH, CIRCLE, JADE, LINEN, OXIDE, STEEL, workshopMetal } from './hoist';
import { legends } from './plates';
import { chalkFish, chalkPaint } from './chalk-fish';
import { wheel } from './pressure';

type State = Escape['state'];
const PI = Math.PI, INK = 0x17252a, BRASS = 0xc2904a, RED = 0xc13a19;
const near = (eye: Vec, p: Vec, d: number) => Math.hypot(eye.x - p.x, eye.y - p.y, eye.z - p.z) < d;

// Two exhaust fans under the old mechanical indicator. Keep the wall
// skins flush with the actual southern limit of Gauge Yard. The pipework
// climbs above head level and turns back over the service lane.
function hoistWall(g: Geo, phone: boolean) {
  g.at(5.842, 0, -8.721);
  for (let j = -3; j <= 3; j++) {
    const a = j * 3.421;
    g.hex([0x2e4343, 0x394745, 0x373e3e][(j + 3) % 3]).box(3.416, 4.221, 0.087, a, 2.282);
    g.hex(INK).box(3.399, 0.458, 0.093, a, 0.232, 0.036);
    g.hex(STEEL).post(0.112, 5.361, 0.176, a - 1.637, 0);
    for (const y of [0.473, 3.884, 4.218]) g.hex(INK).box(3.431, 0.094, 0.121, a, y, 0.031);
    if (Math.abs(j) === 1) {
      g.at(a, 2.139, 0);
      g.hex(OXIDE).box(2.954, 2.994, 0.094, 0, 0, 0.055);
      g.hex(STEEL).cyl(1.411, 1.428, 0.069, 22, 0, 0, 0.064, 'z');
      g.hex(INK).cyl(1.345, 1.354, 0.062, 22, 0, 0, 0.077, 'z');
      for (let i = 0; i < 8; i++) {
        g.at(0, 0, 0.144, 0, 0, i * PI / 4);
        g.hex(0x54686a).grid(5, 2, (u, v, p) => {
          const l = 0.192 + u * 1.076;
          p.set((v - 0.5) * (0.259 + 0.294 * u) - 0.33 * u * u, l, v * 0.043 + 0.005);
        }, 1, 0.48, true).pop();
      }
      g.hex(BRASS).cyl(0.291, 0.268, 0.068, 12, 0, 0, 0.149, 'z');
      for (const r of phone ? [0.541, 0.924, 1.273] : [0.421, 0.641, 0.847, 1.071, 1.281]) {
        g.hex(0x263132).tube(Array.from({ length: 21 }, (_, k) =>
          V3(r * Math.cos(k * PI / 10), r * Math.sin(k * PI / 10), 0.227)), 0.017, 4);
      }
      for (const d of BOTH) g.at(0, 0, 0.231, 0, 0, d * PI / 4).hex(INK).box(0.069, 3.147, 0.037).pop();
      g.pop();
    } else {
      for (let k = 0; k < 4; k++) {
        g.hex(INK).box(2.868, 0.635, 0.024, a, 1.171 + k * 0.716, 0.044);
        g.hex(j === 0 ? 0x437372 : STEEL).box(2.79, 0.505, 0.037, a, 1.194 + k * 0.716, 0.071);
      }
    }
    g.hex(INK).box(1.647, 0.144, 0.284, a, 4.371, 0.076);
    g.surf(S.emissive).color(1.842, 1.238, 0.517).box(1.511, 0.052, 0.063, a, 4.316, 0.219).surf(S.concrete);
  }
  for (const d of BOTH) {
    g.hex(d === 1 ? OXIDE : JADE).cyl(0.228, 0.228, 23.77, 10, -11.87, 5.078 + d * 0.283, 0.217, 'x');
    for (let j = -3; j < 4; j++) g.hex(BRASS).cyl(0.266, 0.266, 0.133, 9, j * 3.421 - 0.071, 5.078 + d * 0.283, 0.217, 'x');
  }
  g.pop();
}

function clutch(paint: THREE.Material, phone: boolean) {
  const group = new THREE.Group(), g = new Geo(), led = new Geo(), rim = new Geo();
  const { x, y, z } = ESCAPE.clutch;
  group.name = 'Workers’ evacuation • release wheel';
  group.position.set(x, y, z);
  group.rotation.y = PI;
  hoistWall(g, phone);
  g.hex(INK).post(1.24, 0.133, 0.759).post(1.192, 0.096, 0.726, 0, 0.128);
  g.hex(JADE).post(1.137, 1.88, 0.673, 0, 0.214);
  g.hex(INK).post(1.224, 0.447, 0.738, 0, 1.664);
  g.hex(BRASS).post(1.231, 0.048, 0.753, 0, 2.094);
  g.hex(INK).box(1.056, 0.893, 0.081, 0, 1.258, 0.286);
  for (const d of BOTH) {
    const a = 0.493 * d;
    g.hex(BRASS).cyl(0.047, 0.049, 1.441, 8, a, 0.215, 0.325);
    for (const h of [0.349, 0.856, 1.579]) g.hex(INK).box(0.141, 0.071, 0.137, a, h, 0.309);
    g.hex(INK).post(0.134, 1.739, 0.612, d * 0.547, 0.133);
    g.hex(STEEL).box(0.101, 1.189, 0.401, d * 0.58, 1.109);
    g.hex(RED).tube([V3(d * 0.314, 0, -0.366), V3(d * 0.314, 1.102, -0.366),
      V3(d * 0.314, 1.296, -0.238)], 0.097, 9);
    for (const h of [0.531, 0.751]) g.hex(STEEL).cyl(0.128, 0.128, 0.093, 9, d * 0.314, h, -0.366);
    g.hex(INK).cyl(0.131, 0.128, 0.08, 11, d * 0.411, 2.124, 0.071);
    led.color(1, 1, 1).cyl(0.092, 0.089, 0.121, 10, d * 0.411, 2.196, 0.071)
      .sphere(0.089, d * 0.411, 2.312, 0.071, 10, 5, 0.63);
    for (let j = 0; j < 3; j++) {
      const a = j * CIRCLE / 3;
      g.hex(STEEL).cyl(0.008, 0.008, 0.173, 4, d * 0.411 + 0.099 * Math.sin(a), 2.199, 0.071 + 0.099 * Math.cos(a));
    }
    g.hex(STEEL).cyl(0.107, 0.092, 0.026, 9, d * 0.411, 2.364, 0.071);
  }
  g.hex(BRASS).cyl(0.395, 0.394, 0.032, 20, 0, 1.27, 0.326, 'z');
  g.hex(INK).cyl(0.358, 0.341, 0.013, 20, 0, 1.27, 0.35, 'z');
  for (let i = 0; i < 10; i++) {
    const a = i * CIRCLE / 10;
    g.hex(STEEL).cyl(0.023, 0.021, 0.02, 6, 0.292 * Math.sin(a), 1.27 + 0.292 * Math.cos(a), 0.36, 'z');
  }
  g.hex(INK).box(0.834, 0.311, 0.066, 0, 0.495, 0.316);
  for (let i = -5; i <= 5; i++) g.hex(STEEL).box(0.016, 0.285, 0.047, i * 0.073, 0.495, 0.351);
  for (const d of BOTH) {
    g.hex(AMBER).box(0.863, 0.036, 0.062, 0, 0.495 + d * 0.173, 0.343);
    if (!phone) for (let j = 0; j < 3; j++) g.hex(BRASS).cyl(0.036, 0.032, 0.046, 6, d * 0.541, 0.127, j * 0.284 - 0.27);
  }
  g.hex(OXIDE).cyl(0.121, 0.144, 0.092, 12, 0, 1.27, 0.308, 'z');
  wheel(rim, 0.402, RED, 7);
  rim.hex(LINEN).box(0.058, 0.179, 0.056, 0, 0.291, 0.03);
  rim.hex(STEEL).cyl(0.043, 0.044, 0.118, 8, 0, 0.391, 0.009, 'z');
  rim.hex(BRASS).cyl(0.056, 0.058, 0.129, 9, 0, 0.391, 0.12, 'z');
  const handle = new THREE.Mesh(rim.build(), paint);
  handle.position.set(0, 1.27, 0.401);
  handle.rotation.z = 0.758;
  const signal = new THREE.MeshBasicMaterial();
  group.add(new THREE.Mesh(g.build(), paint), new THREE.Mesh(led.build(), signal), handle);
  legends(group, [
    ['下層風機', 'Lower ventilation', 5.842, 2.307, -8.601, 2.733, 0, 'gold'],
    ['疏散閘', 'Gate release', 0, 1.89, 0.385, 1.17, 0, 'gold'],
    ['疏散閘', 'Gate release', 0, 1.89, -0.385, 1.17, PI, 'gold']]);
  return { group, handle, signal };
}

// The Pipe Gate can be locked at the start, then drop again after the
// ascent. Both states move the same steelwork. The narrow bridge shutter
// deliberately leaves the side lanes open, exactly as the collider does.
const barriers = [...ESCAPE.breaks, ESCAPE.hanGate, ESCAPE.evacuationGates[0], ESCAPE.chalkGate];
type Barrier = typeof barriers[number];
const titles = {
  'warm-row-grille': ['暖巷', 'Warm Row'],
  'pressure-stair': ['氣壓梯', 'Pressure stair'],
  'pipe-gate': ['水管閘', 'Pipe Gate'],
  'ward-bridge': ['水門橋', 'Water Gate'],
  'steps-gate': ['十八梯', 'Eighteen Steps'],
  'market-passage': ['西市', 'West Market'],
  'han-shutter': ['韓記', 'Han’s shutter'],
  'chalk-ramp': ['月台', 'Platform'],
} as const;

function shutter(g: Geo, b: Barrier, paint: THREE.Material) {
  const r = b.half, door = new THREE.Group(), sheet = new Geo(), signal = new Geo();
  const han = b.id === 'han-shutter', secret = b.id === 'chalk-ramp', brush = han ? OXIDE : secret ? JADE : STEEL;
  const full = 2 * r, n = Math.max(2, Math.ceil(full / 1.246));
  const { x, y, z } = b.at, yaw = b.axis === 'x' ? PI / 2 : 0;
  door.position.set(x, y, z);
  door.rotation.y = yaw;
  door.name = b.id;
  g.at(x, y, z, yaw);
  // Frame, winding drum, chain drive and a pair of warning lights on
  // both faces. The drum is overhead and the jambs sit at the boundary.
  for (const d of BOTH) {
    const w = d * (r - 0.052);
    g.hex(brush).post(0.121, 3.266, 0.274, w);
    g.hex(INK).post(0.129, 0.309, 0.293, w);
    g.hex(BRASS).post(0.044, 2.526, 0.284, w, 0.214);
    g.hex(INK).box(0.204, 0.523, 0.418, w, 3.044);
    g.hex(BRASS).cyl(0.182, 0.162, 0.493, 10, w, 3.033, -0.25, 'z');
    g.hex(INK).cyl(0.079, 0.074, 0.524, 7, w, 3.033, -0.261, 'z');
    for (let j = 0; j < 6; j++) g.hex(INK).box(0.105, 0.047, 0.297, w, 0.385 + j * 0.388);
    for (const t of BOTH) {
      const u = d * Math.min(1.751, r - 0.442);
      g.hex(INK).box(0.323, 0.356, 0.141, u, 3.039, t * 0.202);
      signal.color(1, 1, 1).sphere(0.112, u, 3.041, t * 0.279, 8, 4, 1, 1, 0.642);
      for (const v of BOTH) g.hex(STEEL).box(0.019, 0.266, 0.042, u + v * 0.064, 3.048, t * 0.339);
    }
  }
  g.hex(INK).cyl(0.219, 0.219, full, 12, -r, 3.038, 0, 'x');
  g.hex(brush).box(full, 0.144, 0.474, 0, 3.282);
  g.hex(BRASS).box(full, 0.047, 0.446, 0, 2.832);
  for (let j = 1; j < n; j++) g.hex(STEEL).cyl(0.242, 0.242, 0.087, 10, -r + full * j / n, 3.038, 0, 'x');
  if (b.id !== 'pipe-gate') g.hex(INK).box(2.593, 0.68, 0.514, 0, 3.117);
  g.pop();

  // One cassette per bay, with a vented mesh on the city grilles and
  // lacquered slats at Han's. Both faces are visible on the return trip.
  const bay = (full - 0.152) / n;
  for (let j = 0; j < n; j++) {
    const x = -r + 0.076 + (j + 0.5) * bay;
    sheet.at(x, 0, 0);
    sheet.hex(INK).box(bay, 0.26, 0.261, 0, 0.094);
    sheet.hex(BRASS).box(bay, 0.067, 0.287, 0, 0.239);
    sheet.hex(brush).box(bay, 0.249, 0.217, 0, 2.614);
    sheet.hex(INK).box(0.083, 2.598, 0.256, -bay / 2, 1.363);
    if (han || secret) {
      for (let k = 0; k < 15; k++) {
        sheet.hex(k % 4 === 2 ? (han ? 0x742d20 : 0x1f605b) : brush)
          .box(bay - 0.025, 0.155, 0.141, 0, 0.339 + k * 0.151);
        sheet.hex(INK).box(bay - 0.032, 0.018, 0.156, 0, 0.395 + k * 0.151);
      }
      sheet.hex(BRASS).post(0.033, 2.241, 0.181, -bay / 2 + 0.094, 0.252);
    } else {
      for (let k = 1; k < 6; k++) sheet.hex(STEEL).post(0.035, 2.247, 0.065, (k / 6 - 0.5) * bay, 0.259);
      for (const d of BOTH) {
        sheet.at(0, 1.371, d * 0.076, 0, 0, d * Math.atan2(bay, 2.243));
        sheet.hex(OXIDE).box(0.082, Math.hypot(bay, 2.243), 0.042);
        sheet.pop();
      }
    }
    sheet.hex(INK).box(bay, 0.166, 0.228, 0, 1.371);
    for (const d of BOTH) {
      sheet.hex(han ? LINEN : AMBER).at(d * 0.287 * bay, 0.112, 0, 0, 0, -0.465).box(bay * 0.137, 0.189, 0.293).pop();
      sheet.hex(BRASS).cyl(0.042, 0.043, 0.283, 8, d * bay * 0.371, 1.371, -0.139, 'z');
    }
    sheet.pop();
  }
  let striker: THREE.Mesh | null = null;
  if (han) {
    // The brass knocker answers in three beats before the shutter rises.
    const ring = new Geo();
    sheet.hex(INK).cyl(0.405, 0.401, 0.061, 20, 0, 1.457, 0.102, 'z');
    sheet.hex(BRASS).cyl(0.369, 0.367, 0.033, 20, 0, 1.457, 0.158, 'z');
    sheet.hex(OXIDE).cyl(0.309, 0.304, 0.019, 18, 0, 1.457, 0.184, 'z');
    sheet.hex(BRASS).box(0.267, 0.099, 0.094, 0, 1.682, 0.231);
    ring.hex(BRASS).tube(Array.from({ length: 21 }, (_, j) =>
      V3(0.214 * Math.sin(j * CIRCLE / 20), -0.215 + 0.214 * Math.cos(j * CIRCLE / 20), 0)), 0.035, 8);
    ring.hex(INK).cyl(0.041, 0.041, 0.147, 8, -0.0735, -0.429, 0, 'x');
    striker = new THREE.Mesh(ring.build(), paint);
    striker.position.set(0, 1.682, 0.249);
    door.add(striker);
  } else if (secret) {
    sheet.at(0, 1.431, -0.154, PI, PI / 2);
    chalkFish(sheet, 1.314);
    sheet.pop();
  }
  door.add(new THREE.Mesh(sheet.build(), paint));
  const light = new THREE.MeshBasicMaterial();
  const lamps = new THREE.Mesh(signal.build(), light);
  lamps.position.copy(door.position);
  lamps.rotation.copy(door.rotation);
  return { door, lamps, b, striker, light, down: -1 };
}

function marks(paint: THREE.Material) {
  const marks = new Geo();
  const fish = (x: number, y: number, z: number, angle: number, size: number) => {
    marks.at(x, y, z, angle);
    chalkFish(marks, size);
    marks.pop();
  };
  const { x, y, z } = ESCAPE.chalk;
  fish(x, y + 0.03, z, 0, 1.84);
  fish(-80.21, y + 0.03, -28.761, -0.183, 1.326);
  fish(-74.221, y + 0.03, -28.132, -0.094, 1.215);
  fish(-68.481, y + 0.03, -27.754, -1.3, 1.684);
  fish(-68, y + 0.03, -22.211, -PI / 2, 1.191);
  fish(-68, y + 0.03, -18.109, -0.229, 1.333);
  // Each sixth tread bears a small fish and a chevron across its riser.
  // The stair treads themselves are 20/44 metres.
  for (let i = 3; i < 43; i += 6) {
    const h = y + (i + 1) * 0.25;
    const a = -66 + i * 20 / 44;
    fish(a + 0.217, h, -17.91, 0, 0.426);
    for (const d of BOTH) {
      marks.at(a - 0.009, h - 0.139, -18 + d * 0.169, -PI / 2, 0, -d * 0.415);
      marks.surf(S.emissive).hex(0xafebd3).box(0.337, 0.033, 0.013).surf(S.concrete).pop();
    }
  }
  for (const [a, c] of [[-45.09, -18.612], [-39.587, -18.789], [-33.728, -18.503], [-28.261, -18.52], [-22.36, -18.313]]) {
    fish(a, y + 11.031, c, 0.016, 1.457);
  }
  fish(-19.311, y + 11.034, -17.916, -0.064, 1.688);
  return new THREE.Mesh(marks.build(), paint);
}

export class Evacuation {
  readonly group = new THREE.Group();
  private readonly release: ReturnType<typeof clutch>;
  private readonly guards: ReturnType<typeof shutter>[] = [];
  private readonly cassettes = new THREE.Group();
  private readonly chalk: THREE.Mesh;
  private last = -1;
  constructor(scene: THREE.Scene, private readonly phone: boolean) {
    const paint = workshopMetal();
    this.group.name = 'Last train • evacuation';
    this.release = clutch(paint, phone);
    this.chalk = marks(chalkPaint());
    this.group.add(this.release.group, this.cassettes, this.chalk);
    const g = new Geo(), plates: Parameters<typeof legends>[1] = [];
    for (const barrier of barriers) {
      const guard = shutter(g, barrier, paint);
      this.guards.push(guard);
      this.group.add(guard.door, guard.lamps);
      const { x, y, z } = barrier.at, along = barrier.axis === 'x';
      if (barrier.id === 'pipe-gate') continue; // preserve the two large district signs on its lintel
      for (const d of BOTH) plates.push([...titles[barrier.id], x + (along ? d * 0.266 : 0),
        y + 3.117, z + (along ? 0 : d * 0.266), 2.461, (along ? PI / 2 : 0) + (d > 0 ? 0 : PI),
        barrier.id === 'chalk-ramp' ? 'jade' : barrier.id === 'han-shutter' ? 'wine' : 'gold']);
    }
    this.cassettes.add(new THREE.Mesh(g.build(), paint));
    legends(this.cassettes, plates);
    scene.add(this.group);
  }

  update(eye: Vec, seconds: number, state: State) {
    const dt = this.last < 0 || seconds - this.last > 1 ? 1 : Math.max(0, seconds - this.last);
    this.last = seconds;
    const running = state.phase !== 'idle' && state.phase !== 'finale';
    this.chalk.visible = state.phase === 'square' && state.marked && near(eye, ESCAPE.chalkWay, 57);
    let nearby = false;
    for (const guard of this.guards) {
      const { b, lamps, door, striker, light } = guard;
      const visible = running && near(eye, b.at, this.phone ? 35 : 58);
      lamps.visible = visible;
      if (!visible) {
        door.visible = false;
        guard.down = -1;
        continue;
      }
      nearby = true;
      const closed = state.obstacles.includes(b.id) || b.id === 'pipe-gate' && state.obstacles.includes('pipe-grille');
      if (guard.down < 0) guard.down = closed ? 1 : 0;
      guard.down = Math.max(0, Math.min(1, guard.down + dt * (closed ? 3.6 : -3.2)));
      door.visible = guard.down > 0.001;
      door.scale.y = Math.max(0.001, guard.down);
      door.position.y = b.at.y + (1 - guard.down) * 2.741;
      const knock = b.id === 'han-shutter' && state.han === 'waiting';
      const beat = (seconds % 2.72) * 3.73;
      if (striker) striker.rotation.x = knock && beat < 3 ? -0.713 * Math.sin(PI * (beat % 1)) : 0;
      if (!closed) light.color.setRGB(0.063, 1.731, 0.969);
      else if (knock) light.color.setRGB(3.92, 1.988, 0.101);
      else light.color.setRGB(2.31 + 1.682 * Math.sin(5.219 * seconds), 0.072, 0.021);
    }
    this.cassettes.visible = nearby;
    const { signal, handle, group } = this.release;
    group.visible = near(eye, ESCAPE.clutch, this.phone ? 37 : 61);
    if (group.visible) {
      const active = state.phase === 'vein' && state.branch === 'gates';
      const pulse = active ? 0.61 + 0.39 * Math.sin(6 * seconds) : 0.43;
      if (state.released) signal.color.setRGB(0.1, 2.26, 1.149);
      else signal.color.setRGB(4.71 * pulse, pulse * 0.353, 0.037);
      handle.rotation.z += ((state.released ? -4.91 : 0.758) - handle.rotation.z) * Math.min(1, 6 * dt);
    }
  }
}

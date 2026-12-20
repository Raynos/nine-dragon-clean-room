// The Switch House is built in the Square's frame. The state belongs to
// the puzzle, including the vent collision and the lift's real ride pose.
import * as THREE from 'three/webgpu';
import type { Ride } from '../core/rides';
import type { Vec } from '../core/hook';
import type { PlacePart, PlaceInput } from '../look/place';
import { STREET_ID } from '../look/street-plan';
import { decks, underDeck } from '../look/decks';
import { legends } from './plates';
import { Geo, S, V3, type SurfaceId } from '../look/geo';
import { bakeNoise } from '../look/noise';
import { abs, attribute, float, max, min, mix, normalWorldGeometry, positionGeometry, smoothstep, step, texture, uniform, vec2, vec3 } from '../look/tsl';
import { DISTRICTS, SQUARE_Y } from '../ground/atlas';
import { SWITCH, type SwitchState } from '../places/stack/switch-house';

const INK = 0x20272a, IRON = 0x465351, BRASS = 0xba8037, PAINT = 0x18766f;
const BATTERY = 0xb92517, ENAMEL = 0xe0cc96, CERAMIC = 0xa3ae9b, BAND = 0xe8af32;
const TAU = Math.PI * 2;
const LO = SWITCH.fan[1], HI = SWITCH.liftTop[1];
const sides = [-1, 1] as const;

function paint() {
  const m = new THREE.MeshStandardNodeMaterial(), marks = bakeNoise();
  const c = attribute('aCol', 'vec4'), face = attribute('aFace', 'vec4'), p = positionGeometry;
  const grain = texture(marks, vec2(p.x.add(p.z).mul(0.38), p.y.add(p.z.mul(0.19)).mul(0.25)));
  const distance = min(face.xy, face.zw.sub(face.xy)), lip = float(1).sub(smoothstep(0, 0.037, min(distance.x, distance.y)));
  const exposed = smoothstep(0.22, 0.7, grain.a).mul(lip);
  const shade = grain.b.mul(0.25).add(grain.r.mul(0.65)).add(0.59);
  const worn = mix(c.rgb.mul(shade), vec3(0.52, 0.32, 0.14), exposed.mul(0.63));
  const is = (code: number) => float(1).sub(step(0.4, abs(c.w.sub(code))));
  const lift = uniform(0), vent = uniform(0), line = uniform(0), home = uniform(0), brake = uniform(0), pulse = uniform(0);
  const lamps = is(S.emissive).add(is(S.tile).mul(lift)).add(is(S.timber).mul(vent))
    .add(is(S.gold).mul(line)).add(is(S.paper).mul(home)).add(is(S.cloth).mul(brake))
    .add(is(S.rubber).mul(pulse));
  const pigment = worn.mul(float(1).sub(step(0.5, c.w).mul(0.82)));
  const fill = normalWorldGeometry.y.mul(0.075).add(0.22);
  m.colorNode = pigment;
  m.metalnessNode = float(0.37);
  m.roughnessNode = grain.r.mul(0.45).add(0.28);
  m.emissiveNode = pigment.mul(fill).add(c.rgb.mul(lamps));
  return { m, lift, vent, line, home, brake, pulse };
}

function blades(phone: boolean) {
  const g = new Geo(), n = phone ? 20 : 36;
  for (let i = 0; i < 8; i++) {
    g.at(0, 0, 0, 0, 0, i * TAU / 8).hex(i % 2 ? IRON : PAINT);
    g.quad(V3(0.19, -0.11, 0), V3(2.11, -0.87, 0), V3(2.34, 0.12, 0.19), V3(0.39, 0.2, 0.19));
    g.hex(BAND).quad(V3(1.78, -0.74, 0.012), V3(1.93, -0.8, 0.012), V3(2.14, 0.122, 0.195), V3(1.97, 0.13, 0.195));
    g.pop();
  }
  g.hex(IRON).cyl(0.51, 0.45, 0.32, n, 0, 0, -0.1, 'z');
  g.hex(BRASS).cyl(0.23, 0.21, 0.13, n, 0, 0, 0.2, 'z');
  return g;
}

function shutter(w: number, h: number) {
  const g = new Geo();
  for (let i = 0; i < 12; i++) {
    const y = -(i + 0.5) * h / 12;
    g.hex(i % 2 ? 0x6e7773 : 0x616a64).box(w, h / 12, 0.121, 0, y, 0);
    g.hex(INK).box(w, 0.04, 0.18, 0, y - h / 24, 0);
  }
  g.hex(BAND).box(w, 0.19, 0.19, 0, -h + 0.088, 0);
  for (let i = -4; i <= 4; i++) g.hex(INK).at(i * w / 9, -h + 0.09, 0, 0, 0, 0.48)
    .box(w / 20, 0.15, 0.21).pop();
  return g;
}

function machinery(g: Geo) {
  const [x, , z] = SWITCH.fan;
  g.at(x, -4.84, -24.31, Math.PI);
  g.hex(0x302f2b).box(6.71, 6.03, 0.35);
  g.hex(BRASS).cyl(2.8, 2.78, 0.32, 32, 0, 0, 0.06, 'z');
  g.hex(INK).cyl(2.62, 2.56, 0.23, 32, 0, 0, 0.22, 'z');
  g.surf(S.emissive).color(1.62, 0.39, 0.083).cyl(2.44, 2.44, 0.09, 32, 0, 0, 0.42, 'z').surf(S.concrete);
  for (let i = 0; i < 20; i++) {
    g.at(0, 0, 0, 0, 0, i * TAU / 20).hex(IRON).cyl(0.087, 0.087, 0.19, 6, 0, 2.68, 0.35, 'z');
    if (i % 2 === 0) g.hex(INK).box(0.041, 2.37, 0.058, 0, 1.41, 1.02);
    g.pop();
  }
  g.pop();
  g.at(x, LO + 0.05, z);
  g.hex(IRON).cyl(2.01, 2, 0.052, 32);
  g.hex(INK).cyl(1.89, 1.89, 0.04, 32, 0, 0.03, 0);
  for (let k = -12; k <= 12; k++) {
    const a = k * 0.148, l = Math.sqrt(1.89 ** 2 - a * a) * 2;
    g.hex(0x60685d).box(l, 0.044, 0.053, 0, 0.081, a);
    if (k % 4 === 0) g.surf(S.cloth).color(0.32, 1.68, 1.29)
      .box(l, 0.035, 0.05, 0, 0.082, a + 0.071).surf(S.concrete);
  }
  g.pop();
  // Three bands with lit teeth show the current even through a monochrome filter.
  const rail = SWITCH.rail, w = rail.x[1] - rail.x[0];
  g.at((rail.x[0] + rail.x[1]) / 2, LO + 0.061, (rail.z[0] + rail.z[1]) / 2);
  g.hex(INK).box(w, 0.058, rail.z[1] - rail.z[0]);
  for (const t of [-0.37, 0, 0.37]) {
    g.hex(BRASS).box(w, 0.082, 0.16, 0, 0.06, t);
    g.surf(S.gold).color(1.8, 0.34, 0.037).box(w, 0.026, 0.085, 0, 0.11, t).surf(S.concrete);
  }
  for (let x = -6.82; x <= 6.83; x += 0.46) {
    g.hex(IRON).box(0.14, 0.18, 1.04, x, 0.071, 0);
    g.surf(S.rubber).color(3, 0.93, 0.11).box(0.091, 0.016, 0.89, x, 0.167, 0).surf(S.concrete);
  }
  g.pop();
}

// Tall porcelain bushings connect the copper windings to the ceiling
// bus. Keep their whole plinth within the transformer's collision box.
function windings(g: Geo, phone: boolean) {
  g.at(-47.28, LO, -44.78);
  g.hex(IRON).post(11.72, 0.34, 2.18);
  g.hex(INK).box(11.59, 3.98, 0.47, 0, 2.24, -0.84);
  for (let i = 0; i < 4; i++) {
    g.at((i - 1.5) * 2.82, 0, 0);
    g.hex(PAINT).post(2.41, 0.68, 1.91, 0, 0.3);
    g.hex(IRON).box(2.28, 0.19, 1.94, 0, 3.48);
    g.hex(BAND).box(2.39, 0.073, 0.081, 0, 0.76, 0.978);
    for (const d of sides) {
      g.hex(IRON).cyl(0.42, 0.42, 2.58, 10, d * 0.596, 0.89, 0.179);
      const n = phone ? 5 : 9;
      for (let j = 0; j < n; j++) g.hex(j % 2 ? BRASS : 0x904723)
        .cyl(0.569, 0.57, 2.16 / n, phone ? 8 : 12, 0.596 * d, 1 + j * 2.39 / n, 0.18);
      g.hex(INK).post(0.132, 2.53, 0.114, d * 1.143, 0.95, 0.861);
      g.hex(IRON).cyl(0.124, 0.119, 1.29, 8, d * 0.59, 3.47, 0);
      for (let j = 0; j < 4; j++) g.hex(CERAMIC).cyl(0.26, 0.14, 0.18, 8, d * 0.59, 3.59 + j * 0.24, 0);
      g.hex(BRASS).cyl(0.154, 0.141, 0.29, 8, d * 0.59, 4.56, 0);
      g.hex(INK).tube([V3(d * 0.59, 4.7, 0), V3(d * 0.59, 5.14, 0.32), V3(d * 0.59, 5.33, 1.28)], 0.071, 5);
      g.surf(S.gold).color(1.83, 0.36, 0.053).box(0.44, 0.115, 0.098, d * 0.61, 0.525, 0.944).surf(S.concrete);
    }
    g.pop();
  }
  g.hex(IRON).box(11.88, 0.33, 0.34, 0, 5.32, 1.31);
  for (const x of [-5.46, 0, 5.46]) g.hex(IRON).post(0.14, 1.38, 0.136, x, 5.34, 1.31);
  g.surf(S.rubber).color(2.7, 0.42, 0.035).box(11.38, 0.082, 0.09, 0, 5.34, 1.484).surf(S.concrete);
  g.pop();
}

function gear(g: Geo, w: number, h: number, lamp: SurfaceId) {
  g.hex(INK).post(w, h, 0.1, 0, 0, -0.05);
  g.hex(PAINT).post(w - 0.118, h - 0.117, 0.05, 0, 0.059, -0.007);
  g.hex(IRON).post(w - 0.32, h * 0.59, 0.047, 0, h * 0.145, 0.021);
  g.hex(BAND).box(w - 0.18, 0.05, 0.079, 0, h * 0.096);
  for (const d of sides) {
    g.hex(BRASS).cyl(0.223, 0.21, 0.076, 14, d * w * 0.22, h * 0.589, 0.042, 'z');
    g.hex(ENAMEL).cyl(0.18, 0.18, 0.018, 14, d * w * 0.22, h * 0.589, 0.117, 'z');
    g.at(d * w * 0.22, h * 0.586, 0.142, 0, 0, 0.74 * d);
    g.hex(BATTERY).box(0.024, 0.151, 0.028, 0, 0.061, 0).pop();
    for (let j = 0; j < 3; j++) {
      const x = d * (0.157 + j * (w * 0.135 - 0.024));
      g.hex(INK).cyl(0.086, 0.086, 0.042, 8, x, h * 0.31, 0.036, 'z');
      g.surf(j === 2 ? S.emissive : lamp).color(j === 2 ? 1.71 : 0.24, j === 2 ? 0.38 : 1.89, 0.68)
        .cyl(0.062, 0.065, 0.035, 8, x, h * 0.31, 0.073, 'z').surf(S.concrete);
    }
    g.hex(BRASS).box(0.062, h * 0.548, 0.08, d * (w * 0.5 - 0.072), h * 0.44, 0.024);
  }
  g.hex(INK).post(0.31, h * 0.35, 0.092, 0, h * 0.34, 0.039);
  g.surf(lamp).color(0.46, 2.52, 1.42).box(w - 0.32, 0.062, 0.059, 0, h * 0.733, 0.065).surf(S.concrete);
}

function handle() {
  const g = new Geo();
  g.hex(BRASS).cyl(0.09, 0.087, 0.36, 8, -0.18, 0, 0, 'x');
  g.hex(IRON).box(0.052, 0.052, 0.4, 0, 0, 0.21);
  g.hex(BATTERY).cyl(0.078, 0.078, 0.37, 8, -0.185, 0, 0.39, 'x');
  return g;
}

function controls(g: Geo) {
  g.at(-73, LO, -35.55);
  g.hex(IRON).post(3.24, 2.95, 1.29, 0, 0, -0.724);
  gear(g, 3.24, 2.95, S.tile);
  g.pop();
  g.at(-41.39, LO, -31.13, -Math.PI / 2);
  g.hex(IRON).post(2.34, 2.53, 1.09, 0, 0, -0.626);
  gear(g, 2.34, 2.53, S.timber);
  g.pop();
  g.at(-51.79, HI, -28.69, -Math.PI / 2);
  gear(g, 2.15, 2.24, S.timber);
  g.pop();
  // Mount the handles at the edges. The missed-jump route and the arc
  // from the relief lift to the vent remain clear through the middle.
  for (const [x, lamp] of [[-72.03, S.cloth], [-59.63, S.timber]] as const) {
    g.at(x, HI + 0.79, -27.28, Math.PI);
    g.hex(IRON).post(1.09, 0.94, 0.25, 0, 0, -0.09);
    g.hex(BAND).box(1, 0.41, 0.059, 0, 0.28, 0.048);
    g.hex(INK).box(0.39, 0.361, 0.062, 0, 0.28, 0.069);
    g.surf(lamp).color(0.31, 2.14, 1.54).box(1.037, 0.084, 0.065, 0, 0.556, 0.069).surf(S.concrete);
    g.pop();
  }
}

function ironwork(g: Geo) {
  // Wire cage beside the vent gate. The guard stays in place when the
  // centre leaf rises. Its shape matches the physical limits of the bypass.
  g.at(SWITCH.shutter[0], HI, SWITCH.shutter[2]);
  for (const d of sides) {
    for (let i = 0; i <= 12; i++) g.hex(i % 6 ? IRON : BAND).post(0.051, 1.89, 0.09, -1.07 + i * 0.2, 0.98, d * 1.66);
    for (let i = 0; i <= 5; i++) g.hex(IRON).box(2.46, 0.048, 0.087, 0.15, 1.08 + i * 0.344, d * 1.66);
    g.hex(IRON).post(0.322, 3.15, 0.17, 0, 0, d * 1.65);
    g.surf(S.timber).color(0.41, 2, 1.38).box(0.079, 1.74, 0.071, -0.175, 1.69, 1.603 * d).surf(S.concrete);
  }
  g.hex(IRON).box(0.81, 0.49, 3.53, 0, 2.91, 0);
  g.pop();
  // Suspend the gallery off the cross-beams. Keep the drop beside the
  // gallery breaker clear all the way down to the feeder passage.
  for (const x of [-73.39, -71.66, -63.33, -56.37, -51.68]) {
    g.hex(IRON).box(0.196, 0.22, 3.83, x, -1.52, -28.8);
    for (const z of [-30.46, -27.14]) {
      g.hex(IRON).post(0.095, 3.62, 0.091, x, HI - 0.31, z);
      g.hex(BRASS).box(0.16, 0.35, 0.17, x, HI + 0.97, z);
      g.hex(INK).box(0.27, 0.23, 0.29, x, -1.69, z);
    }
  }
  // Two guide tracks on the west wall. The rope ends travel on the
  // relief lift's uprights, not through the player's head.
  for (const d of sides) {
    g.hex(IRON).post(0.25, 6.67, 0.211, -77.39, LO, -28.8 + d * 1.48);
    g.hex(BRASS).post(0.194, 6.61, 0.091, -77.25, LO, -28.8 + d * 1.48);
    g.hex(INK).cyl(0.24, 0.24, 0.37, 12, -77.03, -1.94, -28.98 + d * 1.48, 'z');
    g.hex(IRON).box(0.94, 0.16, 0.17, -77.46, -1.78, -28.8 + d * 1.48);
  }
  g.hex(IRON).box(0.89, 0.52, 3.21, -77.43, -2.38, -28.8);
  g.surf(S.tile).color(0.16, 2.38, 1.75).box(0.079, 0.118, 2.97, -76.972, -2.651, -28.8).surf(S.concrete);
  // Shop return ladder, recessed far enough for the rolling shutter.
  g.at(SWITCH.ladder[0], LO, -35.92);
  g.hex(INK).post(3, 5.68, 0.31, 0, 0, -0.84);
  for (const d of sides) {
    g.hex(IRON).post(0.153, 5.68, 0.97, 1.42 * d, 0, -0.42);
    g.hex(BAND).post(0.098, 5.63, 0.099, d * 0.52, 0, -0.36);
    g.surf(S.paper).color(0.31, 2.34, 1.67).box(0.053, 2.41, 0.076, d * 1.42, 1.72, 0.096).surf(S.concrete);
  }
  for (let i = 0; i < 16; i++) g.hex(i % 2 ? ENAMEL : BRASS).box(1.06, 0.069, 0.08, 0, i * 0.34 + 0.25, -0.36);
  g.hex(PAINT).box(3.03, 0.79, 0.92, 0, 3.86, -0.31);
  g.pop();
  const [hx, hy, hz] = SWITCH.hook;
  g.hex(BAND).box(0.93, 0.19, 0.32, hx + 0.31, HI - 0.08, hz);
  g.surf(S.emissive).color(0.36, 2.31, 1.36).tube(Array.from({ length: 19 }, (_, i) =>
    V3(hx, hy + Math.cos(i * TAU / 18) * 0.242, hz + Math.sin(i * TAU / 18) * 0.242)), 0.052, 6).surf(S.concrete);
  for (const x of [-70.67, -64.18]) {
    g.hex(BAND).post(0.26, 5.78, 0.72, x, LO, -24.82);
    for (let j = 0; j < 6; j++) g.hex(INK).box(0.262, 0.21, 0.737, x, LO + 0.37 + j * 0.94, -24.82);
  }
  // Carry a beam under each gallery. The right rail ends early to
  // expose a jump down beside the manual disconnect.
  for (const [l, r] of [[-73.51, -71.5], [-63.5, -51.5]]) {
    for (const t of [-30.39, -27.21]) {
      g.hex(IRON).box(r - l, 0.23, 0.25, (r + l) / 2, HI - 0.27, t);
      for (let j = 0; j < r - l - 0.2; j += 0.52) g.hex(BAND).at(l + j + 0.151, HI - 0.253, t, 0, 0, 0.57)
        .box(0.172, 0.193, 0.271).pop();
    }
  }
}

function conduit(g: Geo) {
  for (let i = 0; i < 4; i++) {
    const y = -1.72 - (i % 2) * 0.22, z = -31.48 - i * 0.235;
    g.hex([BATTERY, INK, BRASS, PAINT][i]).tube([V3(-77.08, -2.15, -28.95), V3(-77.08, y, z),
      V3(-73.5, y, z), V3(-69, y - 0.27, z), V3(-64, y, z), V3(-58, y, z), V3(-53 + i * 3, y, z),
      V3(-52.97 + i * 3, y - 0.31, -42.5), V3(-52.97 + i * 3, -2.89, -43.38)], 0.089, 6);
    g.hex(i % 2 ? BAND : INK).tube([V3(-73 + i * 0.29, LO + 2.68, -36), V3(-73 + i * 0.29, -2.4, -36),
      V3(-73 + i * 0.29, y - 0.36, -35.43), V3(-73 + i * 0.29, y, z)], 0.076, 5);
  }
  for (let x = -76; x < -41; x += 4.41) {
    g.hex(IRON).box(0.162, 0.08, 1.23, x, -2.24, -31.82);
    for (const z of [-31.27, -32.4]) g.hex(INK).post(0.054, 1.09, 0.056, x, -2.24, z);
  }
  for (const [x, z] of [[-73, -34.63], [-61, -28.65], [-53, -40], [-44, -37.54], [-44.1, -28.14]]) {
    g.hex(IRON).box(2.71, 0.24, 0.57, x, -1.79, z);
    g.hex(INK).post(0.08, 0.52, 0.08, x, -1.7, z);
    for (const d of sides) g.surf(S.emissive).color(1.44, 2.12, 1.72)
      .box(2.5, 0.104, 0.094, x, -1.923, z + d * 0.129).surf(S.concrete);
  }
  for (const d of sides) {
    const x = -48.75 + d * 6.79;
    g.hex(IRON).box(0.51, 0.106, 6.86, x, LO - 0.024, -38.43);
    g.surf(S.gold).color(2.12, 0.37, 0.047).box(0.073, 0.029, 6.86, x, LO + 0.032, -38.43).surf(S.concrete);
  }
  g.hex(IRON).box(13.86, 0.16, 0.71, -48.75, LO - 0.044, -42.18);
  g.hex(INK).box(4.79, 1.098, 0.12, -48.75, LO + 3.66, -24.19);
  g.hex(IRON).box(3.73, 0.92, 0.1, -55.12, LO + 2.25, -45.82);
}

export class SwitchHouse {
  readonly group = new THREE.Group();
  private readonly ink = paint();
  private readonly fan: THREE.Mesh;
  private readonly vent: THREE.Mesh;
  private readonly back: THREE.Mesh;
  private readonly haul: THREE.Mesh;
  private readonly levers: THREE.Mesh[];
  private last = 0;
  private speed = 2.85;
  private readonly slabs: PlacePart[];
  private readonly bounds = new THREE.Box3();
  constructor(scene: THREE.Scene, phone: boolean, builds: readonly PlaceInput[] = []) {
    this.slabs = phone ? builds.filter(b => b.id === STREET_ID || b.id === DISTRICTS.square.id)
      .flatMap(b => decks(b.parts)) : [];
    const add = (g: Geo, label: string, x = 0, y = 0, z = 0, yaw = 0) => {
      const mesh = new THREE.Mesh(g.build(), this.ink.m);
      mesh.position.set(x, y, z);
      mesh.rotation.set(0, yaw, 0, 'YXZ');
      mesh.name = label;
      this.group.add(mesh);
      return mesh;
    };
    const steel = new Geo();
    machinery(steel);
    windings(steel, phone); controls(steel); ironwork(steel); conduit(steel);
    legends(this.group, [
      ['高壓危險', 'Live rail', -48.75, LO + 3.66, -24.265, 4.13, Math.PI, 'gold'],
      ['變電所', 'Switch House', -55.12, LO + 2.25, -45.756, 3.39, 0, 'wine'],
      ['分電盤', 'Feeder', -73, LO + 2.43, -35.49, 2.16],
      ['電掣', 'Breaker', -41.33, LO + 2.105, -31.13, 1.83, -Math.PI / 2, 'wine'],
      ['電掣', 'Breaker', -51.73, HI + 1.85, -28.69, 1.65, -Math.PI / 2, 'wine'],
      ['風閘', 'Vent', -58.418, HI + 2.9, -28.8, 1.73, -Math.PI / 2, 'gold'],
      ['緊急制動', 'Brake', -72.03, HI + 1.54, -27.36, 1.032, Math.PI, 'wine'],
      ['風閘', 'Vent', -59.63, HI + 1.54, -27.36, 1.032, Math.PI, 'gold'],
      ['小店後門', 'Street', -61.6, LO + 3.86, -35.752, 2.67],
      ['貨梯', 'Fan gallery', -76.962, -2.37, -28.8, 1.81, Math.PI / 2, 'gold'],
    ]);
    this.levers = [
      add(handle(), 'Feeder lever', -73, LO + 1.49, -35.41),
      add(handle(), 'Brake lever', -72.03, HI + 1.07, -27.419, Math.PI),
      add(handle(), 'Vent lever', -59.63, HI + 1.07, -27.419, Math.PI),
      add(handle(), 'Gallery breaker', -51.92, HI + 1.14, -28.69, -Math.PI / 2),
      add(handle(), 'Floor breaker', -41.53, LO + 1.28, -31.13, -Math.PI / 2),
    ];
    const cables = new Geo();
    for (const d of sides) cables.hex(INK).cyl(0.044, 0.044, 1, 6, -77.03, -1, -28.8 + d * 1.48);
    this.haul = add(cables, 'Lift haul', 0, -1.96);
    add(steel, 'Feeder and live rail');
    this.fan = add(blades(phone), 'Exhaust fan', SWITCH.fan[0], -4.84, -24.9, Math.PI);
    this.vent = add(shutter(3.42, 2.7), 'Vent gate', SWITCH.shutter[0], HI + 2.7, SWITCH.shutter[2], -Math.PI / 2);
    this.back = add(shutter(2.7, 3.48), 'Shop return', SWITCH.ladder[0], LO + 3.48, -35.92);
    this.group.position.y = SQUARE_Y;
    this.group.name = 'Switch House';
    scene.add(this.group);
  }

  update(seconds: number, state: SwitchState, ride: Ride | undefined, k: number, eye: Vec): void {
    const dt = Math.min(0.1, Math.max(0, seconds - this.last));
    this.last = seconds;
    const brake = !!state.braked || state.vent;
    const car = ride?.cars[0];
    const base = car ? car.prev.y + k * (car.pose.y - car.prev.y) - SQUARE_Y : SWITCH.liftBase[1];
    this.haul.scale.y = this.haul.position.y - base - 2.02;
    const set = (index: number, pulled: boolean) => {
      this.levers[index].rotation.x = pulled ? 1.027 : -0.95;
    };
    set(0, state.lift); set(1, brake); set(2, state.vent);
    set(3, state.shortcut); set(4, state.isolated);
    this.speed += ((brake ? 0 : 2.85) - this.speed) * (1 - Math.exp(-dt * 6));
    this.fan.rotation.z = (this.fan.rotation.z - dt * this.speed) % TAU;
    this.vent.scale.y = state.vent ? 0.037 : 1;
    this.back.scale.y = state.shortcut ? 0.042 : 1;
    this.ink.lift.value = +state.lift;
    this.ink.vent.value = +state.vent;
    this.ink.home.value = +state.shortcut;
    this.ink.brake.value = +brake;
    this.ink.line.value = state.isolated ? 0 : state.charged ? 2.15 : state.warning ? 1.2 : 0.095;
    this.ink.pulse.value = state.isolated ? 0 : state.charged ? 1.75 : state.warning ? 0.6 + 0.57 * Math.sin(seconds * 11) : 0;
    if (this.slabs.length) {
      this.group.updateMatrixWorld();
      for (const mesh of this.group.children) {
        if (!(mesh instanceof THREE.Mesh)) continue;
        const geo = mesh.geometry;
        if (!geo.boundingBox) geo.computeBoundingBox();
        this.bounds.copy(geo.boundingBox!).applyMatrix4(mesh.matrixWorld);
        mesh.visible = !underDeck(eye, this.bounds, this.slabs);
      }
    }
  }
}

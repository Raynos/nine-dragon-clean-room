// The Switch House is built in the Square's frame. The state belongs to
// the puzzle, including the vent collision and the lift's real ride pose.
import * as THREE from 'three/webgpu';
import type { Ride } from '../core/rides';
import { Geo, S, V3 } from '../look/geo';
import { bakeNoise } from '../look/noise';
import { abs, attribute, float, max, min, mix, normalWorldGeometry, positionGeometry, smoothstep, step, texture, uniform, vec2, vec3 } from '../look/tsl';
import { SQUARE_Y } from '../ground/atlas';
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

export class SwitchHouse {
  readonly group = new THREE.Group();
  private readonly ink = paint();
  private readonly fan: THREE.Mesh;
  private readonly vent: THREE.Mesh;
  private readonly back: THREE.Mesh;
  private last = 0;
  private speed = 2.85;
  constructor(scene: THREE.Scene, phone: boolean) {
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
    add(steel, 'Feeder and live rail');
    this.fan = add(blades(phone), 'Exhaust fan', SWITCH.fan[0], -4.84, -24.9, Math.PI);
    this.vent = add(shutter(3.42, 2.7), 'Vent gate', SWITCH.shutter[0], HI + 2.7, SWITCH.shutter[2], -Math.PI / 2);
    this.back = add(shutter(2.7, 3.48), 'Shop return', SWITCH.ladder[0], LO + 3.48, -35.92);
    this.group.position.y = SQUARE_Y;
    this.group.name = 'Switch House';
    scene.add(this.group);
  }

  update(seconds: number, state: SwitchState, _ride?: Ride): void {
    const dt = Math.min(0.1, Math.max(0, seconds - this.last));
    this.last = seconds;
    const brake = !!state.braked || state.vent;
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
  }
}

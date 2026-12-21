// Mei's bicycle wheel drives the two ends of the same rope. The laundry
// rack and the weight counter-travel as the car follows the curved track.
import * as THREE from 'three/webgpu';
import { streetSet } from '../look/ranges';
import type { Ride } from '../core/rides';
import { SQUARE_Y } from '../ground/atlas';
import { Geo, S, V3 } from '../look/geo';
import { RACK } from '../places/stack/rack';
import { legends } from './plates';
import { yard } from './yard';
import { AMBER, BOTH, CIRCLE, JADE, LINEN, OXIDE, STEEL, TIMBER, workshopMetal } from './hoist';

const INK = 0x21292b, BRASS = 0xc48b4a, IRON = 0x667172;
const REEL = V3(-75.25, 19.3, -47.65), TIP = V3(RACK.high[0], REEL.y, RACK.high[2]);
const UP = V3(0, 1, 0), EYE = 3.75;
const FULL = TIP.y - EYE - RACK.high[1];

function gantry(g: Geo) {
  g.at(REEL.x, 0, REEL.z);
  g.hex(STEEL).post(1.66, 0.36, 1.72);
  for (const d of BOTH) {
    for (const z of BOTH) g.hex(OXIDE).post(0.145, 20.67, 0.15, d * 0.72, 0, z * 0.74);
    g.hex(BRASS).post(0.061, 19.2, 0.13, d * 0.556, 0);
    for (let i = 0; i < 8; i++) {
      const y = i * 2.53, s = i % 2 ? 1 : -1;
      g.hex(STEEL).box(1.61, 0.14, 0.12, 0, y + 0.23, 0.75 * d)
        .box(0.15, 0.14, 1.51, 0.72 * d, y + 0.23)
        .tube([V3(s * 0.68, y + 0.24, d * 0.74), V3(-s * 0.68, y + 2.77, d * 0.74)], 0.074, 4);
      g.hex(AMBER).box(0.165, 0.24, 0.18, -0.72, y + 0.46, d * 0.74);
    }
  }
  for (let i = 0; i < 10; i++) g.hex(IRON).box(1.53, 0.043, 0.048, 0, 0.45 + i * 0.2, 0.75);
  g.pop();
  const span = REEL.distanceTo(TIP);
  g.at(REEL.x, REEL.y, REEL.z, Math.atan2(TIP.x - REEL.x, TIP.z - REEL.z));
  for (const d of BOTH) {
    for (const y of [-0.16, 1.06]) g.hex(OXIDE).box(0.137, 0.16, span + 1.24, d * 0.43, y, span / 2);
    for (let i = 0; i < 9; i++) {
      const z = i / 9 * span;
      g.hex(OXIDE).box(0.115, 1.26, 0.14, d * 0.43, 0.43, z);
      g.hex(BRASS).tube([V3(d * 0.43, -0.15, z), V3(d * 0.43, 1.04, z + span / 9)], 0.061, 4);
    }
  }
  for (const z of [0, span]) {
    g.hex(INK).cyl(0.44, 0.44, 0.53, 16, -0.265, 0, z, 'x');
    g.hex(AMBER).cyl(0.21, 0.21, 1.2, 12, -0.6, 0, z, 'x');
    g.hex(STEEL).box(1.05, 0.17, 0.33, 0, 1.03, z);
  }
  g.hex(INK).box(0.08, 0.082, span, 0, 0.45, span / 2);
  g.surf(S.emissive).color(2.33, 1.17, 0.32).box(0.16, 0.16, 0.97, -0.43, -0.24, span - 0.7).surf(S.concrete);
  g.pop();
}

function ballast() {
  const g = new Geo();
  g.hex(OXIDE).box(1.07, 0.85, 0.85);
  for (let i = -2; i <= 2; i++) g.hex(i === 2 || i === -2 ? AMBER : STEEL)
    .box(0.996, 0.145, 1, 0, i * 0.162);
  for (const d of BOTH) g.hex(INK).box(0.11, 0.92, 1.04, d * 0.34);
  g.hex(STEEL).cyl(0.22, 0.13, 0.13, 8, 0, 0.45);
  return g;
}

function chain(g: Geo) {
  g.at(-91.97, 0, -41, Math.PI / 2);
  g.hex(STEEL).post(3.91, 3.62, 0.23, 0, 0, 0.15);
  g.hex(JADE).post(3.64, 3.29, 0.18, 0, 0.11, 0.27);
  g.hex(INK).cyl(1.26, 1.26, 0.11, 24, 0, 1.49, 0.34, 'z');
  g.hex(STEEL).cyl(0.28, 0.28, 0.32, 12, 0, 1.49, 0.41, 'z');
  for (const d of BOTH) {
    g.hex(INK).tube([V3(d * 0.41, 1.49, 0.47), V3(d * 0.41, 5.52, 0.47)], 0.042, 5);
    for (let i = 0; i <= 6; i++) g.hex(BRASS).box(0.103, 0.08, 0.065, 1.48 * d, 0.41 + i * 0.39, 0.39);
  }
  g.hex(AMBER).cyl(0.45, 0.45, 0.19, 12, 0, 5.55, 0.34, 'z');
  g.hex(INK).cyl(0.354, 0.354, 0.055, 12, 0, 5.55, 0.53, 'z');
  g.hex(BRASS).cyl(0.129, 0.129, 0.161, 8, 0, 5.55, 0.56, 'z');
  for (let j = 0; j < 8; j++) g.at(0, 5.55, 0.586, 0, 0, j * CIRCLE / 8).hex(IRON)
    .box(0.071, 0.38, 0.044, 0, 0.199, 0).pop();
  g.surf(S.emissive).color(2.31, 1.38, 0.61).box(2.67, 0.11, 0.08, 0, 3.34, 0.414).surf(S.concrete);
  // Transfer belt folds around the walls, over both yard doors.
  g.pop();
  for (const d of BOTH) g.hex(INK).tube([V3(-91.5, 5.55 + d * 0.29, -41),
    V3(-91.5, 5.55 + d * 0.29, -55.47), V3(-75.27, 5.55 + d * 0.29, -55.47),
    V3(-75.27, 5.55 + d * 0.29, REEL.z)], 0.057, 6);
  for (const x of [-91.5, -75.27]) g.hex(STEEL).box(0.85, 0.88, 0.89, x, 5.55, -55.47);
}

function wheel(phone: boolean) {
  const g = new Geo(), n = phone ? 20 : 36;
  for (const r of [0.52, 1.02]) {
    g.hex(r === 1.02 ? AMBER : STEEL).tube(Array.from({ length: n + 1 }, (_, i) =>
      V3(Math.cos(i * CIRCLE / n) * r, Math.sin(i * CIRCLE / n) * r, 0)), 0.064, 6);
  }
  g.hex(BRASS).cyl(0.16, 0.16, 0.28, 12, 0, 0, -0.13, 'z');
  for (let i = 0; i < 18; i++) {
    g.at(0, 0, 0, 0, 0, i * CIRCLE / 18);
    g.hex(i % 6 === 0 ? LINEN : IRON).box(0.029, 1.02, 0.031, 0, 0.51);
    if (i % 3 === 0) g.hex(BRASS).box(0.16, 0.1, 0.16, 0, 1.016);
    g.pop();
  }
  g.hex(OXIDE).box(0.116, 1.12, 0.13, 0, 0.5, 0.085);
  g.hex(TIMBER).cyl(0.069, 0.098, 0.36, 8, 0, 1, 0.11, 'z');
  return g;
}

function rung(i: number) {
  const g = new Geo(), r = 0.535 - i * 0.045;
  for (const d of BOTH) {
    g.hex(AMBER).post(0.078, 3.69, 0.088, d * r, -3.69);
    g.hex(INK).box(0.084, 0.26, 0.1, d * r, -3.53);
  }
  for (let j = 0; j <= 10; j++) g.hex(j % 4 ? STEEL : LINEN).box(2 * r, 0.047, 0.065, 0, -j * 0.318 - 0.24);
  return g;
}

function grips(g: Geo) {
  for (const d of BOTH) {
    g.hex(AMBER).tube([V3(-83 + d * 0.56, 13.68, -38.18), V3(-83 + d * 0.56, 14.93, -38.18),
      V3(-83 + d * 0.56, 14.99, -37.81), V3(-83 + d * 0.56, 14.04, -37.77)], 0.065, 6);
    g.hex(JADE).box(0.12, 0.64, 0.48, -83 + d * 0.58, 13.72, -37.98);
    g.hex(JADE).box(0.168, 0.56, 0.24, -79.3 + d * 1.5, 13.91, -38);
  }
  g.hex(STEEL).box(3.16, 0.122, 0.37, -79.3, 13.93, -38.11);
  g.surf(S.emissive).color(0.41, 2.36, 1.65).box(0.67, 0.083, 0.068, -79.3, 13.91, -38.299).surf(S.concrete);
}

export class Rack {
  readonly group = new THREE.Group();
  private readonly ladder: THREE.Mesh[] = [];
  private readonly drive: THREE.Mesh;
  private readonly weight: THREE.Mesh;
  private readonly lead: THREE.Mesh;
  private readonly tail: THREE.Mesh;
  private readonly rope = new THREE.Vector3();
  private last?: number;
  private slide = 0;

  constructor(scene: THREE.Scene, phone: boolean) {
    const material = workshopMetal();
    const add = (g: Geo, name: string, x = 0, y = 0, z = 0) => {
      const m = streetSet(g.build(), material);
      m.position.set(x, y, z);
      m.name = name;
      this.group.add(m);
      return m;
    };
    const fixed = new Geo();
    gantry(fixed); chain(fixed); grips(fixed);
    add(fixed, 'Cable derrick');
    const props = new Geo();
    yard(props, phone);
    add(props, 'Pigeon loft and packing cases');
    legends(this.group, [
      ['天台飛鴿', 'Pigeon Roofs', -82.5, 18.78, -22.556, 3.63, Math.PI, 'jade'],
      ['天台競賽', 'Roof race', -91.619, 2.63, -45.5, 2.41, Math.PI / 2, 'gold'],
      ['練習', 'Practice', -91.622, 1.81, RACK.practice[2], 1.57, Math.PI / 2, 'jade'],
      ['計時', 'Timed', -91.622, 1.81, RACK.timed[2], 1.57, Math.PI / 2, 'wine'],
      ['洗衣架', 'Laundry rack', -91.453, 2.989, -41, 1.73, Math.PI / 2, 'ink'],
    ]);
    this.weight = add(ballast(), 'Counterweight', REEL.x, 0, REEL.z);
    this.drive = add(wheel(phone), 'Crank', -91.19, 1.49, -41);
    this.drive.rotation.order = 'YXZ';
    this.drive.rotation.y = Math.PI / 2;
    this.lead = add(new Geo().hex(STEEL).cyl(0.053, 0.053, 1, 6), 'Haul line', TIP.x, TIP.y, TIP.z);
    this.tail = add(new Geo().hex(INK).cyl(0.047, 0.047, 1, 6), 'Reeving', REEL.x, REEL.y, REEL.z);
    this.tail.rotation.x = Math.PI;
    for (let j = 0; j < 4; j++) this.ladder.push(add(rung(j), 'Kick-down ladder', -83, RACK.ladder[1], -38.17 - j * 0.095));
    this.group.name = 'Goods Yard';
    this.group.position.y = SQUARE_Y;
    scene.add(this.group);
  }

  update(seconds: number, ride: Ride, ladderDown: boolean, k = 1) {
    const { prev, pose } = ride.cars[0];
    this.rope.set(prev.x + k * (pose.x - prev.x), prev.y + k * (pose.y - prev.y) - SQUARE_Y + EYE,
      prev.z + k * (pose.z - prev.z)).sub(TIP);
    const length = this.rope.length();
    this.lead.scale.y = length;
    this.lead.quaternion.setFromUnitVectors(UP, this.rope.normalize());
    this.weight.position.y = 0.88 + length - FULL;
    this.tail.scale.y = REEL.y - this.weight.position.y - 0.51;
    this.drive.rotation.z = (length - FULL) * 1.47;
    const dt = Math.min(0.1, Math.max(0, seconds - (this.last ?? seconds)));
    if (this.last === undefined || !ladderDown) this.slide = +ladderDown;
    else this.slide = Math.min(1, this.slide + dt * 1.23);
    this.last = seconds;
    for (let i = 1; i < 4; i++) this.ladder[i].position.y = RACK.ladder[1] - 3.43 * i * this.slide ** 2;
  }
}

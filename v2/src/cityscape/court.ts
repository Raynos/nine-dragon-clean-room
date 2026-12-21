// The raised end of Dragon Gate Square. Keep each space in a few batches
// and put the pivot on each moving part's physical bearing.
import * as THREE from 'three/webgpu';
import { streetSet } from '../look/ranges';
import type { Vec } from '../core/hook';
import { SQUARE_Y } from '../ground/atlas';
import { Geo, S, V3 } from '../look/geo';
import { BELL } from '../places/stack/court';
import { BOTH, CIRCLE, JADE, OXIDE, STEEL, TIMBER, workshopMetal } from './hoist';
import { clockShop, gable, kite, ledge, lifts, scaffold, sprocket } from './court-work';
import { courtFurniture } from './court-furniture';
import { legends } from './plates';

const GOLD = 0xd9a24b, BRONZE = 0xa46d32, PATINA = 0x467368, DRAGON = 0x982817;

function bronze(phone: boolean) {
  const g = new Geo(), n = phone ? 16 : 28;
  g.hex(BRONZE).lathe([[0.668, -2.28], [0.724, -2.24], [0.735, -2.17], [0.639, -2.14],
    [0.609, -2.06], [0.525, -1.59], [0.471, -0.958], [0.412, -0.796], [0.23, -0.712], [0.01, -0.69]], n);
  g.hex(PATINA).lathe([[0.026, -0.78], [0.392, -1], [0.49, -1.81], [0.564, -2.19], [0.668, -2.28]], n);
  for (const [h, r] of [[-2.11, 0.659], [-1.98, 0.616], [-1.45, 0.542], [-1.31, 0.525], [-0.979, 0.49]]) {
    g.hex(h === -1.45 ? PATINA : GOLD).cyl(r + 0.01, r, 0.054, n, 0, h, 0, 'y', false);
  }
  for (let i = 0; i < n; i++) {
    g.at(0, 0, 0, i * CIRCLE / n);
    g.hex(i % 3 ? BRONZE : GOLD).sphere(0.048, 0, -1.127, 0.484, 5, 3);
    if (i % 4 === 0) {
      g.hex(PATINA).cyl(0.15, 0.121, 0.084, 10, 0, -1.714, 0.516, 'z');
      g.hex(GOLD).cyl(0.061, 0.052, 0.037, 8, 0, -1.714, 0.599, 'z');
    }
    g.pop();
  }
  g.hex(BRONZE).tube([V3(-0.252, -0.766, 0), V3(-0.232, -0.48, 0), V3(0, -0.34, 0),
    V3(0.232, -0.48, 0), V3(0.252, -0.766, 0)], 0.081, 8);
  g.hex(STEEL).post(0.095, 0.442, 0.097, 0, -0.468);
  return g;
}

function frame() {
  const g = new Geo();
  g.hex(TIMBER).post(2.52, 0.243, 1.83);
  for (let i = 0; i < 11; i++) g.hex(i % 2 ? TIMBER : 0x987253).box(0.214, 0.087, 1.87, (i - 5) * 0.224, 0.249);
  for (const d of BOTH) {
    g.hex(DRAGON).cyl(0.146, 0.161, 3.19, 10, d * 1.08);
    g.hex(STEEL).cyl(0.197, 0.199, 0.42, 8, d * 1.08, 0.261);
    for (const y of [0.69, 2.63, 2.78]) g.hex(GOLD).cyl(0.168, 0.169, 0.081, 8, 1.08 * d, y, 0);
    for (const r of BOTH) g.hex(OXIDE).tube([V3(1.08 * d, 0.27, 0.8 * r), V3(1.08 * d, 1.578, 0)], 0.087, 4);
    g.hex(DRAGON).box(0.203, 0.213, 1.93, d * 1.08, 3.14);
    g.hex(GOLD).box(0.232, 0.239, 0.144, d * 1.08, 3.14, 0.98);
    g.hex(JADE).at(0, 3.66, 0.53 * d, 0, d * 0.281).box(3.33, 0.126, 1.18);
    for (let i = -7; i <= 7; i++) g.hex(PATINA).cyl(0.082, 0.086, 1.233, 6, i * 0.211, 0.075, -0.62, 'z');
    g.pop();
    g.hex(GOLD).tube([V3(0, 3.819, d * 0.08), V3(1.36 * d, 3.85, 0), V3(d * 1.75, 4.07, 0)], 0.073, 5);
  }
  g.hex(DRAGON).box(3.16, 0.245, 0.27, 0, 3.222);
  g.hex(STEEL).box(1.71, 0.454, 0.121, 0, 3.11, 0.842);
  g.hex(BRONZE).cyl(0.092, 0.092, 2.88, 8, -1.44, 3.09, 0, 'x');
  g.surf(S.emissive).color(2.13, 1.253, 0.31).box(1.51, 0.039, 0.071, 0, 2.88, 0.843).surf(S.concrete);
  return g;
}

function rope() {
  const g = new Geo();
  g.hex(BRONZE).post(0.039, 1.21, 0.04, 0, -1.21);
  g.hex(STEEL).sphere(0.137, 0, -1.23, 0, 8, 5);
  g.hex(GOLD).tube([V3(0, -1.22, 0), V3(0, -1.81, 0), V3(0.334, -1.893, 0.373),
    V3(0.549, -1.942, 0.706)], 0.029, 6);
  g.hex(DRAGON).cyl(0.115, 0.065, 0.339, 8, 0.549, -2.25, 0.706);
  return g;
}

export class Court {
  readonly group = new THREE.Group();
  private readonly enamel = workshopMetal();
  private readonly bell: THREE.Mesh;
  private readonly pull: THREE.Mesh;
  private readonly sails: THREE.Mesh[] = [];
  private readonly gears: THREE.Mesh[] = [];
  private readonly furniture;
  private readonly local = new THREE.Vector3();
  private strike = false;
  private rang = -Infinity;

  private part(g: Geo, name: string, x: number, y: number, z: number): THREE.Mesh {
    const m = streetSet(g.build(), this.enamel);
    m.name = name;
    m.position.set(x, y, z);
    this.group.add(m);
    return m;
  }

  constructor(scene: THREE.Scene, phone: boolean) {
    this.group.position.y = SQUARE_Y;
    this.group.name = 'Temple Court';
    const [x, y, z] = BELL;
    this.part(frame(), 'Bell porch', x, y, z);
    this.bell = this.part(bronze(phone), 'Temple bell', x, y + 3.09, z);
    this.pull = this.part(rope(), 'Clapper and pull', x, y + 2.37, z);
    const hall = new Geo(), clock = new Geo(), roof = new Geo(), loft = new Geo();
    lifts(hall, phone); clockShop(clock, phone); gable(roof, phone); ledge(loft, phone);
    for (const [a, b, c, r, paint, fx, fy, fz] of [
      [47.7, 24.9, -62.86, 1.87, DRAGON, 46.06, 20.81, -62.88],
      [57.1, 27.7, -60.69, 1.54, JADE, 53.69, 20.81, -62.88],
      [22.48, 23.7, -57.7, 1.61, DRAGON, 25.52, 16.4, -61.59],
      [5.4, 26.4, -58.61, 1.31, GOLD, 9.07, 16.4, -61.59],
    ]) {
      const shape = kite(r, paint, phone);
      const sail = this.part(shape, 'Fighting kite', a, b, c);
      this.sails.push(sail);
      const pin = V3(fx, fy, fz);
      loft.hex(TIMBER).tube([pin, V3((fx + a) / 2, (fy + b) / 2 - 0.34, (fz + c) / 2), V3(a, b, c)], 0.017, 4);
    }
    for (const [x, y, r, n] of [[-0.451, 2.66, 0.607, 18], [0.431, 2.098, 0.353, 12], [0.877, 2.736, 0.351, 12]]) {
      const g = new Geo(); sprocket(g, r, n);
      const gear = this.part(g, 'Clock escapement', 33.413, y, -28.82 + x);
      gear.rotation.order = 'YXZ'; gear.rotation.y = -Math.PI / 2;
      this.gears.push(gear);
    }
    const { trim, props } = courtFurniture(this.group, this.enamel, phone);
    this.furniture = props;
    this.part(trim, 'Clock Yard ledge', 0, 0, 0);
    this.part(hall, 'Lift Hall', 0, 0, 0);
    this.part(clock, 'Clock Yard', 0, 0, 0);
    this.part(roof, 'Bell gable', 0, 0, 0);
    this.part(loft, 'Kite Ledge', 0, 0, 0);
    const poles = new Geo();
    scaffold(poles, phone);
    this.part(poles, 'Kite village lights', 0, 0, 0);
    legends(this.group, [
      ['終點鐘', 'Temple Bell', x, y + 3.11, z + 0.912, 1.656, 0, 'wine'],
      ['天后廟', 'Temple Roof', 6.19, 11.266, -32.61, 2.633, -Math.PI / 2, 'wine'],
      ['鐘錶修理', 'Clock Repair', 33.398, 4.098, -28.82, 3.67, -Math.PI / 2, 'wine'],
      ['龍門升降機', 'Lift Hall', 59.233, 7.84, -17.31, 4.82, -Math.PI / 2, 'wine'],
      ['天台', 'Kite Ledge', 54, 4.21, -25.871, 4.65, 0, 'wine'],
      ['紙鳶坊', 'Kite Makers', 49.88, 19.862, -62.836, 4.07, 0, 'gold'],
    ]);
    scene.add(this.group);
  }

  detachDetails() { for (const prop of this.furniture) prop.release(); }

  ring() { this.strike = true; }

  update(eye: Vec, seconds: number) {
    if (this.strike) { this.rang = seconds; this.strike = false; }
    const t = seconds - this.rang;
    this.group.visible = Math.hypot(eye.x - 30, eye.y - SQUARE_Y - 9, eye.z + 36) < 115;
    this.local.set(eye.x, eye.y - SQUARE_Y, eye.z);
    for (const prop of this.furniture) prop.update(this.local,seconds);
    if (!this.group.visible) return;
    for (const [i, sail] of this.sails.entries()) {
      const phase = seconds * (0.47 + 0.06 * i) + i * 2.29;
      sail.rotation.set(0.23 + 0.18 * Math.sin(phase), -0.74 + 0.46 * Math.cos(phase * 0.45),
        Math.sin(phase) * 0.337 + 0.107 * Math.sin(phase * 2.48), 'YXZ');
    }
    for (let i = 0; i < 3; i++) this.gears[i].rotation.z = (i === 0 ? 1 : i === 1 ? -1.5 : 1.5)
      * (Math.floor(seconds * 2) + 0.069 * Math.sin(seconds * 12.566)) * 0.093;
    const bell = t < 6 ? 0.12 * Math.sin(6.6 * t) * Math.exp(-0.93 * t) : 0;
    this.bell.rotation.x = bell;
    this.pull.rotation.x = bell - (t < 6 ? 0.37 * Math.cos(9.18 * t) * Math.exp(-1.47 * t) : 0);
  }
}

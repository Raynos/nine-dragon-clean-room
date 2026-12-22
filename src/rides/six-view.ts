// What the six rides look like, and the plain grounds they are on: greyboxes with their own light, not the city.
// Cost: each ground is two or three baked meshes, and one instanced mesh for the towers where there are any; a ride is one or two.
import * as THREE from 'three/webgpu';
import { drawn, type Ride } from '../core/rides';
import { clamp, Rng, vnoise } from '../core/rng';
import { AIR, airUniforms, Bake, houses, rgb, skyDome, type Air, type Rgb } from './scenery';
import { CABLE, CLOUD, LIFT, Sledge, SLEDGE, WEIGHT, WHEEL, type Six } from './six';
import { poseMatrix } from './train-view';

const I = new THREE.Matrix4(), v = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);
const DARK = { ...AIR.rock, fog: 0x050506, near: 5, far: 46, hemi: 0.34, sky: 0x54648a, ground: 0x1c1713 }, HALL = { ...AIR.rock, fog: 0x0b0a0c, near: 24, far: 130, hemi: 0.8, sky: 0x6a7694, ground: 0x3a2c1e };
export const LOOK: Record<Six['id'], Air> = { cloud: { ...DARK, far: 60, hemi: 0.55, ground: 0x33241a }, lift: AIR.gold, sledge: { ...DARK, far: 40, fog: 0x070708 }, wheel: { ...HALL, fog: 0x17161c, near: 30, far: 150, hemi: 3.4 }, cable: { ...AIR.gold, high: 0x2c4470, low: 0xe39a62, fog: 0x7d6a70, hemi: 1.25, bright: 2.6, lit: 0.9, line: 60 }, weight: { ...HALL, fog: 0x0c0d10, near: 20, far: 95, hemi: 1.3 } };

const ball = new THREE.SphereGeometry(1, 10, 8), rod = new THREE.CapsuleGeometry(1, 1, 3, 8), pipe = new THREE.CylinderGeometry(1, 1, 1, 10), disc = new THREE.CylinderGeometry(1, 1, 1, 20);
const put = (b: Bake, g: THREE.BufferGeometry, at: THREE.Vector3, size: THREE.Vector3, c: Rgb, q = new THREE.Quaternion(), frame = I): void => b.add(g, new THREE.Matrix4().compose(at, q, size).premultiply(frame), c);
/** a round bar from one place to another */
const bar = (b: Bake, a: THREE.Vector3, z: THREE.Vector3, r: number, c: Rgb, frame = I): void => { const d = z.clone().sub(a), l = d.length(); put(b, pipe, a.clone().addScaledVector(d, 0.5), v(r, l, r), c, new THREE.Quaternion().setFromUnitVectors(v(0, 1, 0), d.normalize()), frame); };
const person = (b: Bake, x: number, y: number, z: number, rng: Rng, waves = false): void => {
  const tall = 1.5 + rng.next() * 0.25, k = tall / 1.7, cloth = rgb([0x8a3a30, 0x3e5a78, 0xa98a4a, 0x4d6a52, 0x6a5470, 0xb0a48e][Math.floor(rng.next() * 6)]), skin = rgb(0xc58f6a);
  for (const q of [-0.085, 0.085]) put(b, pipe, v(x + q * k, y + 0.4 * k, z), v(0.07 * k, 0.8 * k, 0.08 * k), rgb(0x2c2a2e, 0.8 + rng.next() * 0.6)); put(b, rod, v(x, y + 1.1 * k, z), v(0.2 * k, 0.22 * k, 0.13 * k), cloth); put(b, ball, v(x, y + 1.57 * k, z), v(0.1 * k, 0.13 * k, 0.11 * k), skin); put(b, ball, v(x, y + 1.62 * k, z), v(0.11 * k, 0.11 * k, 0.12 * k), rgb(0x17141a));
  if (waves) bar(b, v(x + 0.18, y + 1.25 * k, z), v(x + 0.34, y + 1.85 * k, z), 0.045, cloth);
};

export class SixView {
  readonly group = new THREE.Group();
  readonly u = airUniforms();
  readonly air: Air;
  /** where the light comes from, near him: the nearest three are lit */
  readonly lamps: { at: THREE.Vector3; c: number; k: number }[] = [];
  private readonly solid = new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.82, metalness: 0.02 }); private readonly metal = new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.55 });
  private readonly glow = new THREE.MeshBasicNodeMaterial({ vertexColors: true }); private readonly glass = new THREE.MeshStandardNodeMaterial({ color: 0xbfe0ea, roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.16, depthWrite: false });
  private readonly cars: { ride: Ride; group: THREE.Group; rise?: () => number }[] = []; private readonly turns: { group: THREE.Group; way: number }[] = [];
  private readonly rng = new Rng('six');
  constructor(readonly run: Six) {
    const a = (this.air = LOOK[run.id]), { u } = this;
    u.high.value.setHex(a.high); u.low.value.setHex(a.low); u.sky.value.setHex(a.sky); u.ground.value.setHex(a.ground); u.sun.value.setHex(a.sun).multiplyScalar(a.bright); u.line.value = a.line; u.lit.value = a.lit; u.hemi.value = a.hemi;
    this[run.id]();
  }
  private bake(into: THREE.Object3D, b: Bake, m: THREE.Material, shadows = true): void { if (b.empty) return; const mesh = new THREE.Mesh(b.geometry(), m); mesh.castShadow = mesh.receiveShadow = shadows; into.add(mesh); }
  /** what carries him: made about the middle of its floor */
  private car(ride: Ride, make: (b: Bake, metal: Bake, glow: Bake, g: THREE.Group) => void, rise?: () => number): void {
    const group = new THREE.Group(), b = new Bake(), metal = new Bake(), glow = new Bake(); group.matrixAutoUpdate = false; make(b, metal, glow, group);
    this.bake(group, b, this.solid); this.bake(group, metal, this.metal); this.bake(group, glow, this.glow, false); this.group.add(group); this.cars.push({ ride, group, rise });
  }
  private lamp(at: THREE.Vector3, c = 0xffb062, k = 1): void { this.lamps.push({ at, c, k }); }
  private ground(b: Bake, hue: (y: number, tone: string) => Rgb): void { for (const s of this.run.station.solids) { const m = new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion(s.rot?.x ?? 0, s.rot?.y ?? 0, s.rot?.z ?? 0, s.rot?.w ?? 1)).setPosition(s.x, s.y, s.z); b.box(m, 0, 0, 0, s.hx, s.hy, s.hz, hue(s.y, s.tone)); } }
  /** towers all round, but for a way through the middle of them */
  private towers(n: number, clear: (x: number, z: number, r: number) => boolean, spread: number, tall: [number, number], cz = 0): void {
    const { rng } = this, boxes: number[][] = [], hues = [0x8b8377, 0x7c8286, 0x9a8268, 0x6d7470, 0x94897c];
    for (let i = 0, tries = 0; i < n && tries < n * 20; tries++) { const x = (rng.next() * 2 - 1) * spread, z = cz + (rng.next() * 2 - 1) * spread, hx = 5 + rng.next() * 7, hz = 5 + rng.next() * 7, h = tall[0] + rng.next() * (tall[1] - tall[0]); if (!clear(x, z, Math.max(hx, hz))) continue; i++; const hue = hues[i % 5]; boxes.push([x, h / 2 - 2, z, hx, h / 2 + 2, hz, hue]); if (i % 2) boxes.push([x + hx * 0.3, h + 3, z, hx * 0.4, 3.5, hz * 0.4, 0x6a6660]); }
    const g = new THREE.BoxGeometry(1, 1, 1), hue = new Float32Array(boxes.length * 4), mesh = new THREE.InstancedMesh(g, houses(this.u), boxes.length), m = new THREE.Matrix4(), c = new THREE.Color();
    boxes.forEach(([x, y, z, hx, hy, hz, h], i) => { mesh.setMatrixAt(i, m.makeScale(hx * 2, hy * 2, hz * 2).setPosition(x, y, z)); c.setHex(h).toArray(hue, i * 4); hue[i * 4 + 3] = 1; }); g.setAttribute('hue', new THREE.InstancedBufferAttribute(hue, 4)); mesh.frustumCulled = false; this.group.add(mesh);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400).rotateX(-Math.PI / 2), new THREE.MeshStandardNodeMaterial({ color: 0x2c2a30, roughness: 1 })); floor.position.set(0, -0.6, cz); this.group.add(floor);
    { const streets = new Bake(); for (let i = 0; i < 900; i++) { const x = (rng.next() * 2 - 1) * spread * 1.4, z = cz + (rng.next() * 2 - 1) * spread * 1.4, along = rng.next() < 0.5; streets.box(I, along ? x : Math.round(x / 24) * 24, 0.2, along ? Math.round(z / 24) * 24 : z, 0.24, 0.2, 0.24, rgb(i % 3 ? 0xff9a48 : 0xffd9a0, 2.4)); } this.bake(this.group, streets, this.glow, false); }
    const sky = skyDome(this.u); sky.position.set(0, 60, cz); sky.renderOrder = -10; sky.frustumCulled = false; this.group.add(sky);
  }

  // ---------------------------------------------------------------- the stage
  private cloud(): void {
    const { rng } = this, b = new Bake(), glow = new Bake(), wood = (k = 1): Rgb => rgb(0x6d4a30, k), { half, top } = CLOUD;
    this.ground(b, (y, tone) => (tone === 'wall' ? rgb(y > 11 ? 0x5a4636 : 0x1c1a1e) : y > 11 ? rgb(0x4a3626) : rgb(0x3a2a1e)));
    // the boards of the stage, lit; a table, a lamp on it, and a chair with nobody in it
    for (let i = 0; i < 26; i++) b.box(I, -6.5 + i * 0.52, 0.02, 11.5, 0.25, 0.02, 5, rgb(0x9a6a42, 0.85 + 0.3 * rng.next()));
    b.box(I, 1.2, 0.78, 11, 0.7, 0.03, 0.45, wood(1.3)); for (const [x, z] of [[-0.6, -0.36], [0.6, -0.36], [-0.6, 0.36], [0.6, 0.36]]) b.box(I, 1.2 + x, 0.38, 11 + z, 0.03, 0.38, 0.03, wood());
    for (const [x, back] of [[-0.35, -1], [2.75, 1]]) { b.box(I, x, 0.46, 11, 0.24, 0.025, 0.24, wood(1.2)); b.box(I, x + back * 0.23, 0.86, 11, 0.02, 0.4, 0.24, wood(1.2)); for (const q of [-0.2, 0.2]) for (const w of [-0.2, 0.2]) b.box(I, x + q, 0.22, 11 + w, 0.02, 0.22, 0.02, wood()); }
    put(glow, ball, v(1.2, 1.12, 11), v(0.12, 0.16, 0.12), rgb(0xffc070, 7)); b.box(I, 1.2, 0.87, 11, 0.05, 0.06, 0.05, rgb(0xb08030)); this.lamp(v(1.2, 1.7, 10.6), 0xffb062, 1.5);
    // a painted street behind, in rows, and the red cloth at the sides; streets that hang ready in the dark
    for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) { const h = 2.4 + rng.next() * 2.6 + r, x = -6.4 + i * 1.6; b.box(I, x, h / 2, 15.6 + r * 0.7, 0.78, h / 2, 0.03, rgb([0x6a4a6a, 0x4a5a80, 0x35466a][r], 0.9 + rng.next() * 0.4)); for (let w = 0; w < 4; w++) if (rng.next() < 0.5) glow.box(I, x - 0.4 + (w % 2) * 0.8, 1.1 + (w >> 1) * 1.1, 15.56 + r * 0.7, 0.13, 0.2, 0.01, rgb(0xffb45e, 1.4)); }
    for (const side of [-1, 1]) for (let i = 0; i < 14; i++) b.box(I, side * (7.1 + (i % 2) * 0.12), 4.6, 6.6 + i * 0.3, 0.06, 4.6, 0.16, rgb(0x8e1f1c, i % 2 ? 1 : 0.7));
    for (const [x, z, h] of [[-4.6, -2.5, 6], [-5.4, -5, 7], [4.8, -3.4, 6.4], [5.6, -6, 7]]) { b.box(I, x, 8.6 - h / 2 + 1, z, 1.9, h / 2, 0.04, rgb([0x55648a, 0x7a5a4a, 0x4e6a5c, 0x6a5a7a][Math.abs(Math.round(z)) % 4])); for (const e of [-1.7, 1.7]) bar(b, v(x + e, 9.6, z), v(x + e, 11.6, z), 0.02, rgb(0x8a7a5a)); }
    for (let i = 0; i < 15; i++) glow.box(I, -6.3 + i * 0.9, 0.1, 6.3, 0.09, 0.06, 0.05, rgb(0xffc880, 3.4)); this.lamp(v(-3, 1.2, 7.6), 0xffc080, 0.9); this.lamp(v(4.4, 3.2, 9), 0xffc080, 0.8);
    // up in the loft: beams, and the ropes of everything that hangs
    for (let i = 0; i < 5; i++) b.box(I, 0, top + 3.9, -6 + i * 3, 9, 0.14, 0.12, wood(0.9)); for (let i = 0; i < 34; i++) { const x = (i % 2 ? 1 : -1) * (2.6 + rng.next() * 4), z = -6 + Math.floor(rng.next() * 5) * 3; bar(b, v(x, top + 0.02, z), v(x, top + 3.8, z), 0.018, rgb(0xa58a5e, 0.7 + rng.next() * 0.4)); if (i % 4 === 0) b.box(I, x, top + 0.5, z, 0.09, 0.4, 0.07, rgb(0x6c6a66)); }
    put(glow, ball, v(3.2, top + 2.6, -3), v(0.14, 0.18, 0.14), rgb(0xffb866, 7)); this.lamp(v(3.2, top + 2.4, -3), 0xffb062, 1.1); this.lamp(v(-3.6, top + 2.4, 3.4), 0xffb062, 0.7); put(glow, ball, v(-3.6, top + 2.7, 3.4), v(0.12, 0.16, 0.12), rgb(0xffb866, 5));
    for (let i = 0; i < 7; i++) b.box(I, -6 + rng.next() * 2.4, top + 0.4, -5 + i * 1.6, 0.4 + rng.next() * 0.3, 0.4, 0.4, wood(0.8 + rng.next() * 0.5)); for (const e of [-CLOUD.hole, CLOUD.hole]) { b.box(I, e, top + 0.015, 0, 0.05, 0.015, CLOUD.hole, rgb(0xc8a040)); b.box(I, 0, top + 0.015, e, CLOUD.hole, 0.015, 0.05, rgb(0xc8a040)); }
    this.bake(this.group, b, this.solid); this.bake(this.group, glow, this.glow, false);
    this.car(this.run.rides.rides[0], (c, metal, shine) => {
      for (let i = 0; i < 8; i++) c.box(I, -half + (i + 0.5) * (half / 4), -0.04, 0, half / 8, 0.036, half, rgb(0xa9794c, 0.82 + rng.next() * 0.3)); for (const e of [-1, 1]) { c.box(I, 0, -0.12, e * 0.9, half, 0.04, 0.09, wood(0.7)); }
      for (const x of [-1, 1]) for (const z of [-1, 1]) { bar(c, v(x * (half - 0.08), 0, z * (half - 0.08)), v(x * (half - 0.08), 30, z * (half - 0.08)), 0.028, rgb(0xb89a68)); metal.box(I, x * (half - 0.08), 0.05, z * (half - 0.08), 0.05, 0.05, 0.05, rgb(0x9a8a60)); }
      // the clouds the gods come down on: painted boards, gold on their rims
      for (let side = 0; side < 4; side++) { const q = new THREE.Quaternion().setFromAxisAngle(v(0, 1, 0), (side * Math.PI) / 2), f = new THREE.Matrix4().makeRotationFromQuaternion(q), flat = new THREE.Quaternion().setFromAxisAngle(v(1, 0, 0), Math.PI / 2); for (let i = 0; i < 6; i++) { const r = 0.26 + 0.13 * Math.abs(Math.sin(i * 2.3 + side)), x = -1.15 + i * 0.46, y = -0.28 - 0.06 * (i % 2); put(c, disc, v(x, y, half + 0.03), v(r, 0.02, r), rgb(0xdfe7ea, 0.95), flat, f); put(c, disc, v(x, y, half + 0.018), v(r + 0.035, 0.018, r + 0.035), rgb(0xd0a03c), flat, f); } }
      bar(metal, v(1.12, 0, -1.02), v(1.0, 0.95, -0.92), 0.025, rgb(0x8a8f94)); put(shine, ball, v(1.0, 0.98, -0.92), v(0.05, 0.05, 0.05), rgb(0xe04a2a, 1.3));
    });
  }

  // ---------------------------------------------------------------- the glass lift
  private lift(): void {
    const { rng } = this, { hx, hz, cabin, bridges, to, heap } = LIFT, b = new Bake(), glow = new Bake(), gold = rgb(0xc9973f), iron = rgb(0x3c4448);
    for (const y of [...bridges, to]) for (const side of y === to ? [1] : [1, -1]) {
      const x0 = hx + (y === to ? 0.2 : 0.6), long = 12.6, z = y === to ? 5 : 1.6; b.box(I, side * (x0 + long / 2), y - 0.2, 0, long / 2, 0.2, z, rgb(0x6a5d50));
      for (const e of [-1, 1]) { b.box(I, side * (x0 + long / 2), y + 1, e * z, long / 2, 0.04, 0.04, rgb(0x7a2a20)); for (let i = 0; i <= 8; i++) b.box(I, side * (x0 + (long * i) / 8), y + 0.5, e * z, 0.03, 0.5, 0.03, rgb(0x7a2a20)); }
      for (let i = 0; i < (y === to ? 0 : 13); i++) person(b, side * (x0 + 0.7 + rng.next() * 8), y, (rng.next() * 2 - 1) * 1.2, rng, rng.next() < 0.6);
      for (let i = 0; i < 4; i++) { put(glow, ball, v(side * (x0 + 1 + i * 3), y + 2.5, 0), v(0.2, 0.26, 0.2), rgb(0xff8a3c, 3.4)); } this.lamp(v(side * (x0 + 1.5), y + 2.2, 0), 0xff9a50, 0.9); bar(b, v(side * x0, y + 2.9, 0), v(side * (x0 + long), y + 2.9, 0), 0.015, iron);
    }
    for (const x of [-1, 1]) for (const z of [-1, 1]) { b.box(I, x * (hx + 0.22), 106, z * (hz - 0.6), 0.09, 106, 0.09, iron); for (let y = 6; y < 212; y += 6) b.box(I, x * (hx + 0.22), y, 0, 0.05, 0.05, hz - 0.6, iron); }
    // the heap of what fell down, with a way up it
    b.box(I, 0, heap / 2, -11, 2.6, heap / 2 - 0.02, 4, rgb(0x5c544c)); for (let i = 0; i < 90; i++) { const y = rng.next() * heap * 0.95, w = 3 + (heap - y) * 0.7, z = -11 - rng.next() * w + 2, m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rng.next(), rng.next() * 3, rng.next())).setPosition((rng.next() < 0.5 ? -1 : 1) * (2.4 + rng.next() * (w - 2)), y, z); b.box(m, 0, 0, 0, 0.4 + rng.next() * 0.9, 0.1 + rng.next() * 0.4, 0.4 + rng.next() * 0.8, rgb([0x6a6058, 0x7a6a58, 0x4e4a48][i % 3])); }
    b.box(I, 0, -0.1, 0, 60, 0.12, 60, rgb(0x4a4642)); this.bake(this.group, b, this.solid); this.bake(this.group, glow, this.glow, false);
    this.towers(150, (x, z, r) => Math.abs(z) - r > 9 && Math.hypot(x, z) - r > 14 || Math.abs(x) - r > 18, 240, [60, 250]);
    this.car(this.run.rides.rides[0], (c, metal, shine, g) => {
      metal.box(I, 0, -0.03, 0, hx, 0.03, hz, rgb(0x55606a)); for (let i = -2; i <= 2; i++) metal.box(I, i * 1.2, 0.012, 0, 0.03, 0.012, hz, gold); for (let i = -3; i <= 3; i++) metal.box(I, 0, 0.012, i * 1.2, hx, 0.012, 0.03, gold);
      for (const e of [-1, 1]) { metal.box(I, e * hx, -0.12, 0, 0.07, 0.16, hz, gold); metal.box(I, 0, -0.12, e * hz, hx, 0.16, 0.07, gold); metal.box(I, 0, -0.24 - cabin, e * hz, hx, 0.12, 0.08, gold); metal.box(I, e * hx, -0.24 - cabin, 0, 0.08, 0.12, hz, gold); }
      for (const x of [-1, 0, 1]) for (const z of [-1, 1]) metal.box(I, x * hx, -0.12 - cabin / 2, z * hz, 0.06, cabin / 2, 0.06, gold); c.box(I, 0, -0.2 - cabin, 0, hx, 0.05, hz, rgb(0x7a2320));
      for (let i = 0; i < 40; i++) person(c, -hx + 0.5 + (i % 6) * 1.0 + rng.next() * 0.2, -0.16 - cabin, -hz + 0.6 + Math.floor(i / 6) * 1.1, rng, rng.next() < 0.7);
      for (let i = 0; i < 6; i++) put(shine, ball, v(((i % 2) * 2 - 1) * 1.5, -0.4, -2.6 + Math.floor(i / 2) * 2.6), v(0.12, 0.07, 0.12), rgb(0xffd8a0, 5));
      metal.box(I, 0, 0.12, 0, 0.55, 0.12, 0.4, iron); put(metal, disc, v(0, 0.42, 0), v(0.27, 0.84, 0.27), rgb(0x9a7a48), new THREE.Quaternion().setFromAxisAngle(v(0, 0, 1), Math.PI / 2)); for (const e of [-0.48, 0.48]) metal.box(I, e, 0.36, 0, 0.05, 0.34, 0.34, iron);
      for (const e of [-0.2, 0.2]) bar(metal, v(e, 0.6, 0), v(e, 215, 0), 0.03, rgb(0x22262a));
      const box = new THREE.Mesh(new THREE.BoxGeometry(hx * 2 - 0.1, cabin, hz * 2 - 0.1), this.glass); box.position.y = -0.22 - cabin / 2; g.add(box); const light = new THREE.PointLight(0xffd0a0, 26, 14, 1.6); light.position.y = -1.2; g.add(light);
    });
  }

  // ---------------------------------------------------------------- the burial stair
  private sledge(): void {
    const works = this.run.works as Sledge, { track, things } = works.line, { rng } = this, b = new Bake(), rock = new Bake(), glow = new Bake(), rows: THREE.Vector3[][] = [], wood = rgb(0x7a5636), N = 22;
    const at = (s: number): THREE.Matrix4 => { const p = track.at(s), yaw = Math.atan2(p.dx, p.dz), pitch = -Math.asin(p.dy); return new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(pitch, yaw, 0, 'YXZ')).setPosition(p.x, p.y, p.z); };
    for (let s = -4; s < track.length + 1; s += 0.8) {
      const m = at(s), row: THREE.Vector3[] = [], big = 1 + 0.12 * vnoise(s * 0.2, 7);
      for (let i = 0; i <= N; i++) { const a = -0.62 + (i / N) * (Math.PI + 1.24), l = vnoise(s * 0.6, i * 0.7) * 0.42 + vnoise(s * 1.9 + 30, i * 1.6) * 0.16; row.push(v(Math.cos(a) * (2.2 - l) * big, Math.max(-0.6, 0.85 + Math.sin(a) * (2.5 - l) * big), 0).applyMatrix4(m)); } rows.push(row);
      b.box(m, 0, -0.62, 0, 1.9, 0.14, 0.27, rgb(0x5a5048, 0.75 + 0.4 * rng.next()));
    }
    for (let s = 0; s < track.length; s += 0.5) { const m = at(s + 0.25); if (!things.some((t) => t.what === 'gap' && Math.abs(t.s - s - 0.25) < 1.2)) for (const e of [-0.42, 0.42]) b.box(m, e, -0.27, 0, 0.06, 0.07, 0.27, rgb(0x8d6a42, 0.85 + 0.2 * Math.sin(s * 3))); else b.box(m, -0.42 + 0.1 * Math.sin(s * 9), -0.4, 0, 0.06, 0.05, 0.16, rgb(0x3e2a1c)); }
    for (const t of things) if (t.what === 'root') { const m = at(t.s); for (let i = 0; i < 6; i++) { const y = SLEDGE.root + 0.12 + rng.next() * 0.45, z = (rng.next() - 0.5) * 0.7; bar(b, v(-2.1, y + (rng.next() - 0.2) * 0.8, z), v(0, y - 0.06, z * 0.4), 0.05 + rng.next() * 0.05, rgb(0x5a3d26), m); bar(b, v(0, y - 0.06, z * 0.4), v(2.1, y + (rng.next() - 0.2) * 0.8, -z), 0.045 + rng.next() * 0.05, rgb(0x5a3d26), m); } for (let i = 0; i < 5; i++) { const x = (rng.next() - 0.5) * 1.8; bar(b, v(x, SLEDGE.root + 0.15, 0), v(x + 0.1, SLEDGE.root - 0.12 - rng.next() * 0.1, 0.05), 0.012, rgb(0x6a4a30), m); } }
      else for (const e of [-1.35, 1.35]) { put(glow, ball, v(e, 0.1, -1.6).applyMatrix4(at(t.s)), v(0.06, 0.1, 0.06), rgb(0xff6a2a, 5)); this.lamp(v(e * 0.7, 0.5, -1.6).applyMatrix4(at(t.s)), 0xff7a3a, 0.7); }
    for (let s = 8; s < track.length; s += 17) { const at2 = v(s % 34 < 17 ? 1.72 : -1.72, 1.5, 0).applyMatrix4(at(s)); put(glow, ball, at2, v(0.05, 0.09, 0.05), rgb(0xffb25a, 6)); this.lamp(v(s % 34 < 17 ? 1.3 : -1.3, 1.6, 0).applyMatrix4(at(s)), 0xffa850, 0.42); }
    // the last street, at the bottom of it
    { const e = track.at(track.length), y = e.y - 0.45, x = e.x + SLEDGE.street; b.box(I, x, y - 0.1, e.z, SLEDGE.street, 0.12, 7, rgb(0x6a625a)); for (let i = 0; i < 7; i++) { const z = e.z - 6 + i * 2, h = 3 + rng.next() * 2.4; b.box(I, x + 7.4, y + h, z, 0.5, h, 0.97, rgb([0x6a4a3c, 0x4f5c66, 0x74624c][i % 3])); for (let k = 0; k < 3; k++) if (rng.next() < 0.75) glow.box(I, x + 6.88, y + 1.4 + k * 1.7, z + (rng.next() - 0.5) * 0.7, 0.02, 0.4, 0.3, rgb(0xffb45e, 1.7)); }
      for (const side of [-1, 1]) for (let i = 0; i < 4; i++) { const h = 2.6 + rng.next() * 2; b.box(I, x - 6.6 + i * 3.9, y + h, e.z + side * 7.2, 1.9, h, 0.5, rgb([0x5c5348, 0x6a4a3c, 0x4f5c66][i % 3])); glow.box(I, x - 6.2 + i * 3.9, y + 1.8, e.z + side * 6.68, 0.4, 0.5, 0.02, rgb(0xffb45e, 1.7)); }
      for (let i = 0; i < 3; i++) { const at2 = v(x - 3 + i * 3.4, y + 3.3, e.z + (i % 2 ? 1.6 : -1.6)); put(glow, ball, at2, v(0.22, 0.3, 0.22), rgb(0xff7a3c, 4)); this.lamp(at2.clone().add(v(0, -0.3, 0)), 0xff9a58, 1.2); } }
    this.names(rows, N);
    rock.sheet(rows, (i, k) => 0.8 + 0.3 * (Math.abs(Math.sin(i * 3.1 + k * 17.7) * 437.5) % 1), rgb(0x77716a)); this.solid.side = THREE.DoubleSide;
    this.bake(this.group, rock, this.solid); this.bake(this.group, b, this.solid); this.bake(this.group, glow, this.glow, false);
    this.car(works.ride, (c, metal, shine, g) => {
      const { hx, hz } = SLEDGE; for (let i = 0; i < 5; i++) c.box(I, -hx + (i + 0.5) * (hx / 2.5), -0.05, 0, hx / 5 - 0.008, 0.045, hz, rgb(0x9a7046, 0.8 + 0.3 * rng.next())); c.box(I, 0, 0.16, hz - 0.05, hx, 0.17, 0.05, wood); for (const e of [-0.42, 0.42]) { c.box(I, e, -0.15, 0, 0.09, 0.06, hz + 0.1, rgb(0x5a3a22)); }
      bar(metal, v(-0.4, 0, -0.35), v(-0.4, 0.92, -0.2), 0.028, rgb(0x8a8f94)); c.box(I, -0.4, 0.95, -0.2, 0.05, 0.05, 0.05, rgb(0x2a1a10)); bar(metal, v(hx - 0.08, 0.2, hz - 0.08), v(hx - 0.08, 0.95, hz + 0.05), 0.02, rgb(0x55504a)); put(shine, ball, v(hx - 0.08, 0.86, hz + 0.12), v(0.08, 0.11, 0.08), rgb(0xffb862, 7));
      const light = new THREE.PointLight(0xffb878, 15, 20, 1.4); light.position.set(0.3, 1.3, hz + 0.9); g.add(light); const back = new THREE.PointLight(0x9fb4d8, 3.4, 7, 1.5); back.position.set(0, 1.9, -2); g.add(back);
    }, () => works.rise);
  }

  /** the names of the dead, cut in the rock on both sides in columns, too fast to read: one picture of made-up letters, laid on the rock itself */
  private names(rows: THREE.Vector3[][], n: number): void {
    const W = 1024, H = 512, sheet = document.createElement('canvas'), { rng } = this; sheet.width = W; sheet.height = H; const g = sheet.getContext('2d')!; g.lineCap = 'round';
    const letter = (x: number, y: number, d: number): void => { const line = (x0: number, y0: number, x1: number, y1: number): void => { g.beginPath(); g.moveTo(x + x0 * d, y + y0 * d); g.lineTo(x + x1 * d, y + y1 * d); g.stroke(); }, across = 2 + Math.floor(rng.next() * 3); for (let i = 0; i < across; i++) { const q = 0.1 + (i * 0.8) / across, w = 0.25 + rng.next() * 0.2; line(0.5 - w, q, 0.5 + w, q - 0.04); } for (let i = 0; i < 1 + Math.floor(rng.next() * 2); i++) { const q = 0.25 + rng.next() * 0.5; line(q, 0.02, q, 0.9); } if (rng.next() < 0.7) { line(0.48, 0.45, 0.12, 0.92); line(0.52, 0.45, 0.9, 0.92); } };
    for (let c = 0; c < 16; c++) { const many = 5 + Math.floor(rng.next() * 3); for (let r = 0; r < many; r++) { const x = 8 + c * 64, y = 14 + r * 66, gilt = rng.next() < 0.3; g.lineWidth = 6; g.strokeStyle = 'rgba(12,9,7,0.95)'; letter(x, y, 48); if (gilt) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(196,150,70,0.95)'; g.fillRect(x - 4, y - 4, 58, 60); g.globalCompositeOperation = 'source-over'; } } }
    const map = new THREE.CanvasTexture(sheet); map.wrapS = THREE.RepeatWrapping; map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
    const at: number[] = [], uv: number[] = [], index: number[] = [], normal: number[] = [], from = 3, to = 6; rows.forEach((row, j) => { const mid = row[n >> 1].clone().add(row[0]).add(row[n]).multiplyScalar(1 / 3); for (const side of [0, 1]) for (let i = from; i <= to; i++) { const p = row[side ? n - i : i], inward = mid.clone().sub(p).normalize(), q = p.clone().addScaledVector(inward, 0.02); at.push(q.x, q.y, q.z); normal.push(inward.x, inward.y, inward.z); uv.push((side ? 1 : -1) * j * 0.42 + side * 0.37, (i - from) / (to - from)); } });
    const w = to - from + 1; for (let j = 3; j < rows.length - 1; j++) for (const side of [0, 1]) for (let i = 0; i < w - 1; i++) { const o = (j * 2 + side) * w + i, up = o + 2 * w; index.push(o, o + 1, up + 1, o, up + 1, up); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(index);
    const mesh = new THREE.Mesh(geo, new THREE.MeshStandardNodeMaterial({ map, transparent: true, depthWrite: false, roughness: 0.7, side: THREE.DoubleSide })); mesh.receiveShadow = true; this.group.add(mesh);
  }

  // ---------------------------------------------------------------- the great wheel
  private wheel(): void {
    const { rng } = this, { r: R, low, z, half, step } = WHEEL, cy = low + R, b = new Bake(), glow = new Bake(), stone = rgb(0x968c80), iron = rgb(0x4a4038), hue = [0xffc060, 0xffa040, 0xffd080];
    for (const side of [-1, 1]) for (let i = 0; i < 5; i++) { b.box(I, side * 22, 18, 12 - i * 15, 3.4, 18, 3.4, rgb(0x857a6e, 0.9 + 0.2 * rng.next())); for (let k = 0; k < 3; k++) b.box(I, side * (20 - k * 4.6), 33.4 + k * 0.9, 12 - i * 15, 2.6, 2.4 - k * 0.5, 2.6, stone); put(glow, ball, v(side * 18.3, 7, 12 - i * 15), v(0.2, 0.28, 0.2), rgb(0xffa850, 5)); this.lamp(v(side * 16, 7, 12 - i * 15), 0xffa850, 3); }
    b.box(I, 0, 38, -20, 30, 1, 50, stone); b.box(I, 0, 18, -58, 30, 20, 1, rgb(0x6c635a)); b.box(I, 0, 18, 22, 30, 20, 1, rgb(0x6c635a));
    b.box(I, 0, low - 0.25, step + 1.5, 9, 0.25, 1.5, rgb(0x54483c)); for (let i = 0; i < 30; i++) b.box(I, -8.7 + i * 0.6, low + 0.004, step + 1.5, 0.27, 0.012, 1.48, rgb(0x7a5c3e, 0.8 + 0.4 * rng.next())); b.box(I, 0, low + 1.05, step + 2.95, 9, 0.04, 0.04, iron); for (let i = 0; i < 10; i++) b.box(I, -9 + i * 2, low + 0.5, step + 2.95, 0.04, 0.55, 0.04, iron);
    // up there: the water gate and its two handwheels
    b.box(I, 0, low + 2 * R - 0.25, step + 2, 5, 0.25, 2, rgb(0x54483c)); b.box(I, 0, low + 2 * R + 2.2, step + 4, 5, 2.2, 0.2, rgb(0x3e4644)); for (let i = 0; i < 9; i++) b.box(I, -4.4 + i * 1.1, low + 2 * R + 2.2, step + 3.76, 0.08, 2.2, 0.06, iron);
    for (const x of [-3.4, 3.4]) { const flat = new THREE.Quaternion().setFromAxisAngle(v(1, 0, 0), Math.PI / 2); put(b, new THREE.TorusGeometry(0.55, 0.05, 8, 24), v(x, low + 2 * R + 1.2, step + 3.4), v(1, 1, 1), rgb(0x9a3a26)); put(b, pipe, v(x, low + 2 * R + 1.2, step + 3.6), v(0.06, 0.5, 0.06), iron, flat); for (let i = 0; i < 3; i++) b.box(new THREE.Matrix4().makeRotationZ((i * Math.PI) / 3).setPosition(x, low + 2 * R + 1.2, step + 3.4), 0, 0, 0, 0.53, 0.03, 0.03, rgb(0x9a3a26)); }
    put(glow, ball, v(0, low + 2 * R + 3, step + 3.2), v(0.16, 0.2, 0.16), rgb(0xffb866, 6)); this.lamp(v(0, low + 2 * R + 2.8, step + 2.6), 0xffb866, 1.2); this.lamp(v(-3, 5.4, 5), 0xffb060, 2.2); this.lamp(v(4, 6, 1), 0xffb060, 1.6); for (const [x, y] of [[13, 8], [15, 16], [12, 24], [-13, 8], [-15, 16], [-12, 24]]) this.lamp(v(x, y, 4.5), 0xffb060, 1.7);
    this.bake(this.group, b, this.solid); this.bake(this.group, glow, this.glow, false);
    const wheel = new Bake(), bulbs = new Bake(), n = 60;
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, m = new THREE.Matrix4().makeRotationZ(a); for (const [q, h] of [[R, 0.16], [R - 1.5, 0.12]]) wheel.box(m, q, 0, 0, h, (q * Math.PI) / n + 0.03, 0.14, iron); if (i % 2 === 0) wheel.box(m, R - 0.75, 0, 0, 0.75, 0.05, 0.05, rgb(0x6a4a30)); put(bulbs, ball, v(R - 0.35, 0, 0.2), v(0.1, 0.1, 0.1), rgb(hue[i % 3], 5), undefined, m); }
    for (let i = 0; i < WHEEL.n; i++) { const m = new THREE.Matrix4().makeRotationZ((i / WHEEL.n) * Math.PI * 2); wheel.box(m, R / 2, 0, 0, R / 2, 0.13, 0.1, rgb(0x55402e)); } put(wheel, disc, v(0, 0, 0), v(1.2, 0.7, 1.2), iron, new THREE.Quaternion().setFromAxisAngle(v(1, 0, 0), Math.PI / 2));
    const wg = wheel.geometry(), bg = bulbs.geometry();
    [0, -15, -30].forEach((q, i) => { const g = new THREE.Group(), a = new THREE.Mesh(wg, this.metal), l = new THREE.Mesh(bg, this.glow); a.castShadow = i === 0; g.add(a, l); g.position.set(0, cy, q); this.group.add(g); this.turns.push({ group: g, way: i % 2 ? -0.8 : 1 }); });
    const water = new THREE.Mesh(new THREE.PlaneGeometry(60, 90).rotateX(-Math.PI / 2), new THREE.MeshStandardNodeMaterial({ color: 0x0c1214, roughness: 0.12, metalness: 0.6 })); water.position.set(0, 0.02, -20); this.group.add(water);
    this.run.rides.rides.forEach((ride) => this.car(ride, (c, metal) => { for (let i = 0; i < 6; i++) c.box(I, -half + (i + 0.5) * (half / 3), -0.04, 0, half / 6 - 0.01, 0.04, half, rgb(0x8d6a42, 0.8 + 0.35 * rng.next())); metal.box(I, 0, 0.5, -half + 0.05, half, 0.04, 0.04, iron); metal.box(I, 0, 0.96, -half + 0.05, half, 0.04, 0.04, iron); for (const x of [-half + 0.04, 0, half - 0.04]) metal.box(I, x, 0.48, -half + 0.05, 0.035, 0.5, 0.035, iron); bar(metal, v(0, 0, -half), v(0, 0, -z - 0.05), 0.09, iron); metal.box(I, 0, -0.11, 0, half, 0.03, 0.06, iron); }));
  }

  // ---------------------------------------------------------------- the cable over the valley
  private cable(): void {
    const { rng } = this, { from, long, fall, bar: high, out, hx } = CABLE, b = new Bake(), glow = new Bake(), a = v(0, from + high + 0.34, out), z = v(0, a.y - long * fall, out + long), foot = this.run.station.solids[2], iron = rgb(0x3a4044), tile = rgb(0x5a6468);
    b.box(I, 0, from - 3.01, -5, 2.5, 3, 5, rgb(0x6a5d50)); for (let i = 0; i < 24; i++) for (const e of [-1, 1]) b.box(new THREE.Matrix4().makeRotationZ(-e * 0.5).setPosition(e * 3.4, from - 0.6, -9.8 + i * 0.42), 0, 0, 0, 1.1, 0.05, 0.19, tile); b.box(I, 0, from / 2 - 4, -5, 8, from / 2 - 3, 5, rgb(0x57504a));
    // the wind engine, with a 4 on its tail
    bar(b, v(-1.9, from, -1.2), v(-0.3, from + 7, 0.2), 0.1, iron); bar(b, v(1.9, from, -1.2), v(0.3, from + 7, 0.2), 0.1, iron); bar(b, v(0, from + 6, 0.2), v(0, a.y - 0.1, 0.4), 0.09, iron); for (let i = 0; i < 10; i++) b.box(new THREE.Matrix4().makeRotationZ((i * Math.PI) / 5).setPosition(0, from + 7.4, 0.9), 0, 1.3, 0, 0.22, 1.2, 0.03, rgb(0xa8a090)); b.box(I, 0, from + 7.4, -1.6, 0.03, 0.7, 1, rgb(0xb8ae98));
    bar(b, a.clone().addScaledVector(v(0, fall, -1), 3), z.clone().addScaledVector(v(0, -fall, 1), 4), 0.028, rgb(0x24272a));
    // a lit bridge goes by underneath, and the cliff comes
    for (const [bz, by] of [[150, 24], [262, 9]]) { b.box(I, 0, by, bz, 90, 0.4, 2.4, rgb(0x5a4e44)); for (const e of [-2.4, 2.4]) { b.box(I, 0, by + 1.4, bz + e, 90, 0.05, 0.05, rgb(0x7a2a20)); for (let i = 0; i < 46; i++) put(glow, ball, v(-88 + i * 3.9, by + 2, bz + e), v(0.24, 0.3, 0.24), rgb(0xff8a3c, 4.4)); } for (let i = 0; i < 50; i++) person(b, (rng.next() * 2 - 1) * 60, by + 0.4, bz + (rng.next() * 2 - 1) * 1.8, rng); }
    b.box(I, 0, foot.y, foot.z, foot.hx, foot.hy, foot.hz, rgb(0x5c564e)); for (let i = 0; i < 130; i++) { const x = (rng.next() * 2 - 1) * 70, y = rng.next() * 90 - 8, s = 3 + rng.next() * 8; if (Math.abs(x) < 9 + s * 0.6 && y > foot.y - 6 && y < foot.y + 16) continue; b.box(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rng.next() * 0.3, rng.next() * 0.6, rng.next() * 0.3)).setPosition(x, y, foot.z + 10 + rng.next() * 4), 0, 0, 0, s, s * 1.5, 5, rgb(0x6a645c, 0.8 + rng.next() * 0.35)); } b.box(I, 0, foot.y + 24, foot.z + 11, 70, 52, 1, rgb(0x5a544c));
    b.box(I, 0, foot.y + 2.4, foot.z + 5.9, 2.2, 2.2, 0.1, rgb(0x7a8288)); b.box(I, 0, foot.y + 4.75, foot.z + 5.8, 2.6, 0.16, 0.25, iron); for (const e of [-2.4, 2.4]) { b.box(I, e, foot.y + 2.4, foot.z + 5.8, 0.18, 2.4, 0.25, iron); put(glow, ball, v(e, foot.y + 5.2, foot.z + 5.5), v(0.14, 0.18, 0.14), rgb(0xffd0a0, 5)); } this.lamp(v(0, foot.y + 4.4, foot.z + 4), 0xffc890, 1.5);
    this.bake(this.group, b, this.solid); this.bake(this.group, glow, this.glow, false); this.towers(210, (x, q, r) => Math.abs(x) - r > 9 && q - r > 8 && q + r < 350 || Math.abs(x) - r > 26 && q < 350, 260, [14, 84], 170);
    this.car(this.run.rides.rides[0], (_c, metal) => { bar(metal, v(-hx, -0.05, 0), v(hx, -0.05, 0), 0.045, rgb(0x6a4a30)); const flat = new THREE.Quaternion().setFromAxisAngle(v(0, 0, 1), Math.PI / 2); for (const q of [-0.22, 0.22]) put(metal, disc, v(0, 0.46, q), v(0.11, 0.07, 0.11), rgb(0xa08a50), flat); bar(metal, v(0, -0.05, 0), v(0, 0.46, 0), 0.03, iron); metal.box(I, 0, 0.46, 0, 0.05, 0.03, 0.3, iron); });
  }

  // ---------------------------------------------------------------- the well of doors
  private weight(): void {
    const { rng } = this, { floors, step, inner, ring, hx, hz, deep, to } = WEIGHT, b = new Bake(), glow = new Bake(), out = inner + ring, doors = [0x7a4a34, 0x3e5a50, 0x6a3a38, 0x4a5470];
    this.ground(b, (_y, tone) => (tone === 'wall' ? rgb(0x7d776d) : rgb(0x8a8378)));
    for (let k = 1; k <= floors; k++) for (let side = 0; side < 4; side++) { const m = new THREE.Matrix4().makeRotationY((side * Math.PI) / 2), y = k * step, lit = k <= to - 3; b.box(m, 0, y - 0.15, inner - 0.02, inner, 0.17, 0.03, rgb(0x5a544c));
      for (let i = 0; i < 6; i++) { const x = -6.4 + i * 2.56; b.box(m, x, y + 1.05, out - 0.04, 0.46, 1.05, 0.05, rgb(doors[(i + k + side) % 4])); b.box(m, x, y + 2.16, out - 0.05, 0.56, 0.06, 0.08, rgb(0x4a4238)); if (lit) { glow.box(m, x, y + 0.02, out - 0.12, 0.42, 0.015, 0.04, rgb(0xffb45e, 3)); if ((i + k) % 2) glow.box(m, x + 0.9, y + 1.5, out - 0.03, 0.28, 0.32, 0.02, rgb(0xffc27a, 1.1)); b.box(m, x + 0.12, y + 0.04, out - 0.4, 0.05, 0.03, 0.12, rgb(0x9a3a36)); b.box(m, x + 0.26, y + 0.04, out - 0.4, 0.05, 0.03, 0.12, rgb(0x9a3a36)); } }
      if (side % 2 === k % 2) { put(glow, ball, v(0, y + 2.5, out - 0.5).applyMatrix4(m), v(0.1, 0.13, 0.1), rgb(0xffb866, lit ? 4 : 0.4)); if (lit) this.lamp(v(0, y + 2.3, out - 0.9).applyMatrix4(m), 0xffb062, 0.8); } }
    this.bake(this.group, b, this.solid); this.bake(this.group, glow, this.glow, false);
    const [w, car] = this.run.rides.rides, iron = rgb(0x4a4e52);
    this.car(w, (_c, metal) => { for (let i = 0; i < 9; i++) metal.box(I, 0, -deep + 0.14 + i * (deep / 9), 0, hx - (i % 2) * 0.03, deep / 18 - 0.012, hz - (i % 2) * 0.03, rgb(0x62676c, 0.85 + 0.25 * rng.next())); metal.box(I, 0, -0.02, 0, hx, 0.02, hz, rgb(0xc8a040)); metal.box(I, 0, -0.006, 0, hx - 0.09, 0.02, hz - 0.09, iron); for (const e of [-0.86, 0.86]) { metal.box(I, 0, -deep / 2, e, hx + 0.03, deep / 2, 0.05, iron); bar(metal, v(0, 0, e), v(0, 120, e), 0.028, rgb(0x2a2c2e)); } });
    this.car(car, (c, metal, shine, g) => { c.box(I, 0, -2.35, 0, 1.3, 0.05, 1.3, rgb(0x6a4a34)); metal.box(I, 0, -0.06, 0, 1.3, 0.06, 1.3, iron); for (const x of [-1.27, 1.27]) for (const q of [-1.27, 1.27]) metal.box(I, x, -1.2, q, 0.04, 1.2, 0.04, rgb(0xb08a40)); for (let i = -4; i <= 4; i++) for (const e of [-1.28, 1.28]) metal.box(I, i * 0.28, -1.2, e, 0.012, 1.15, 0.012, rgb(0xb08a40)); put(shine, ball, v(0, -0.3, 0), v(0.12, 0.1, 0.12), rgb(0xffc070, 6)); bar(metal, v(0, 0, 0), v(0, 120, 0), 0.03, rgb(0x2a2c2e)); const l = new THREE.PointLight(0xffc070, 20, 12, 1.6); l.position.y = -0.8; g.add(l); });
  }

  /** every ride where it is, `k` of the way from its last tick to this one */
  update(dt: number, k: number): void {
    this.u.t.value += dt;
    for (const { ride, group, rise } of this.cars) { const c = ride.cars[0], p = drawn(c, k); group.matrix.copy(poseMatrix({ ...p, y: p.y + (rise?.() ?? 0), rot: c.pose.rot })); group.matrixWorldNeedsUpdate = true; }
    if (this.turns.length) { const p = drawn(this.run.rides.rides[0].cars[0], k), a = Math.atan2(p.y - WHEEL.low - WHEEL.r, p.x); for (const { group, way } of this.turns) group.rotation.z = a * way; }
  }
  near(p: { x: number; y: number; z: number }, n: number): { at: THREE.Vector3; c: number; k: number }[] { return this.lamps.map((l) => ({ l, d: Math.hypot(l.at.x - p.x, l.at.y - p.y, l.at.z - p.z) })).sort((a, b) => a.d - b.d).slice(0, n).map(({ l, d }) => ({ ...l, k: l.k * clamp(1.6 - d / 14, 0, 1) })); }
}

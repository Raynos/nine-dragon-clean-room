// The train as it is drawn (row K28): nine coaches of green steel with lit windows, the white 9 on the last roof, and what its
// brake throws up. Four draws for the coaches and as many for their shadows; one for the sparks.
import * as THREE from 'three/webgpu';
import { attribute, float, mix, mx_noise_float, positionLocal, smoothstep, uniform, vec3 } from 'three/tsl';
import type { Pose } from '../core/rides';
import { Rng } from '../core/rng';
import { Bake } from './scenery';
import { CAR, CARS, IRONS, NINE } from './train';

const hue = (hex: number, k = 1): [number, number, number] => { const c = new THREE.Color(hex); return [c.r * k, c.g * k, c.b * k]; };
const ONE = new THREE.Vector3(1, 1, 1);
export const poseMatrix = (p: { x: number; y: number; z: number; rot: Pose['rot'] }, m = new THREE.Matrix4()): THREE.Matrix4 => m.compose(new THREE.Vector3(p.x, p.y, p.z), new THREE.Quaternion(p.rot.x, p.rot.y, p.rot.z, p.rot.w), ONE);

export class TrainView {
  readonly group = new THREE.Group();
  /** the lamps inside: 1 lit, 0 a dead train */
  readonly power = uniform(1);
  private readonly parts: THREE.InstancedMesh[] = [];
  private readonly nine: THREE.Mesh;
  private readonly m = new THREE.Matrix4();
  constructor() {
    const { hx, hz, roof, rails } = CAR, id = new THREE.Matrix4(), b = new Bake(), top = new Bake(), glow = new Bake();
    const green = hue(0x1f4a3d), cream = hue(0xc9b98e), dark = hue(0x22262a), steel = hue(0x5c6462), brass = hue(0x9a7a3c);
    // the sides, with a row of windows in them; the ends; the floor with its bogies
    for (const s of [1, -1]) {
      b.box(id, s * (hx - 0.04), 0.55, 0, 0.04, 0.62, hz, green); b.box(id, s * (hx - 0.03), 1.22, 0, 0.045, 0.05, hz, cream); b.box(id, s * (hx - 0.04), 2.5, 0, 0.04, 0.36, hz, green); b.box(id, s * (hx - 0.03), 2.18, 0, 0.045, 0.035, hz, cream);
      for (let k = 0; k < 12; k++) { const z = -hz + (k + 0.5) * (hz / 6); glow.box(id, s * (hx - 0.1), 1.72, z, 0.02, 0.44, 0.52, hue(0xffc07a, k % 5 === 3 ? 0.5 : 1.35)); }
      for (let k = 0; k <= 12; k++) b.box(id, s * (hx - 0.05), 1.72, -hz + k * (hz / 6), 0.045, 0.46, k % 6 ? 0.2 : 0.42, green);
      b.box(id, 0, 1.4, s * (hz - 0.03), hx - 0.02, 1.45, 0.03, green); b.box(id, 0, 1.15, s * (hz + 0.005), 0.42, 1.0, 0.01, dark); glow.box(id, 0, 1.75, s * (hz + 0.02), 0.26, 0.34, 0.01, hue(0xffc07a, 1.1));
      for (const z of [-6.2, 6.2]) { b.box(id, s * 0.95, -0.42, z, 0.09, 0.26, 1.55, dark); for (const w of [-1, 1]) b.box(id, s * 0.78, -rails + 0.42, z + w * 0.95, 0.06, 0.42, 0.42, hue(0x3a3632)); }
      b.box(id, s * (hx - 0.3), -0.22, 0, 0.12, 0.14, hz - 0.2, dark);
    }
    b.box(id, 0, -0.03, 0, hx - 0.05, 0.05, hz, dark);
    // the roof: painted sheet, a rib every metre and a half, a gutter and a line of rivets. None of it is higher than a sole is thick
    top.box(id, 0, roof - 0.05, 0, hx, 0.05, hz, hue(0x59645f));
    for (let z = -hz + 0.75; z < hz; z += 1.5) top.box(id, 0, roof + 0.004, z, hx - 0.06, 0.006, 0.035, hue(0x46504c));
    for (const s of [1, -1]) { top.box(id, s * (hx - 0.03), roof + 0.006, 0, 0.03, 0.012, hz, hue(0xb5a77e)); top.box(id, 0, roof + 0.006, s * (hz - 0.04), hx, 0.012, 0.04, hue(0xb5a77e)); top.box(id, s * 0.62, roof + 0.004, 0, 0.012, 0.006, hz, hue(0x46504c)); }
    for (const z of [-5.4, 0, 5.4]) { top.box(id, 0, roof + 0.006, z, 0.3, 0.008, 0.42, hue(0x39423f)); for (let k = -2; k <= 2; k++) top.box(id, 0, roof + 0.012, z + k * 0.14, 0.26, 0.005, 0.03, hue(0x6e7873)); }
    // the irons his hook takes
    for (const i of IRONS) if (i.car === 0) { const o = Math.sign(i.at.x); b.box(id, o * (hx + 0.05), roof + 0.1, i.at.z, 0.045, 0.2, 0.045, brass); b.box(id, o * (hx + 0.05), roof + 0.3, i.at.z, 0.09, 0.03, 0.13, brass); glow.box(id, o * (hx + 0.05), roof + 0.24, i.at.z, 0.045, 0.045, 0.045, hue(0xffa040, 1.6)); }
    // the plate over the gap
    b.box(id, 0, roof - 0.06, hz + CAR.gap / 2, hx - 0.25, 0.04, CAR.gap / 2 + 0.1, steel);
    const tint = attribute('color', 'vec3') as unknown as ReturnType<typeof vec3>, worn = mx_noise_float(positionLocal.mul(vec3(1.3, 1.3, 0.7))).mul(0.5).add(mx_noise_float(positionLocal.mul(7)).mul(0.25)), rust = smoothstep(0.24, 0.5, worn);
    const body = new THREE.MeshStandardNodeMaterial({ metalness: 0.15 }); body.colorNode = mix(tint.mul(worn.mul(0.35).add(1)), vec3(0.16, 0.085, 0.045), rust.mul(0.45)); body.roughnessNode = mix(float(0.42), float(0.9), rust);
    const sheet = new THREE.MeshStandardNodeMaterial({ metalness: 0.2 }); sheet.colorNode = mix(tint.mul(worn.mul(0.5).add(1)), vec3(0.17, 0.095, 0.055), rust.mul(0.5)); sheet.roughnessNode = mix(float(0.38), float(0.85), smoothstep(-0.2, 0.3, worn));
    const lamp = new THREE.MeshBasicNodeMaterial(); lamp.colorNode = tint.mul(this.power.mul(0.985).add(0.015));
    for (const [bake, mat] of [[b, body], [top, sheet], [glow, lamp]] as const) { const mesh = new THREE.InstancedMesh(bake.geometry(), mat, CARS); mesh.frustumCulled = false; mesh.receiveShadow = mat !== lamp; mesh.castShadow = mat !== lamp; this.parts.push(mesh); this.group.add(mesh); }
    const c = document.createElement('canvas'); c.width = 256; c.height = 384; const x = c.getContext('2d')!; x.fillStyle = '#e9e4d4'; x.font = '700 400px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('9', 128, 200);
    x.globalCompositeOperation = 'destination-out'; const rng = new Rng('nine'); for (let i = 0; i < 420; i++) { x.globalAlpha = rng.next() * 0.7; x.fillRect(rng.next() * 256, rng.next() * 384, rng.next() * 9, 1 + rng.next() * 3); }
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
    this.nine = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 2.85), new THREE.MeshStandardNodeMaterial({ map, transparent: true, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false })); this.nine.receiveShadow = true; this.nine.matrixAutoUpdate = false; this.group.add(this.nine);
  }
  /** every coach where it is, in the frame everything is drawn in */
  draw(cars: readonly THREE.Matrix4[]): void {
    for (const p of this.parts) { cars.forEach((m, i) => p.setMatrixAt(i, m)); p.instanceMatrix.needsUpdate = true; }
    // (to be read by somebody who looks towards the front)
    this.nine.matrix.copy(cars[NINE]).multiply(this.m.makeRotationFromEuler(new THREE.Euler(-Math.PI / 2, 0, Math.PI)).setPosition(0, CAR.roof + 0.014, -4.6)); this.nine.matrixWorldNeedsUpdate = true;
  }
}

const MANY = 1500;
interface Spark { p: THREE.Vector3; v: THREE.Vector3; t: number; span: number }
/** What the brake throws up on both sides of the last cars: the only light there is, on a train with no power */
export class BrakeSparks {
  readonly group = new THREE.Group();
  readonly lights: THREE.PointLight[] = [];
  private readonly mesh: THREE.InstancedMesh; private readonly all: Spark[] = []; private readonly rng = new Rng('brake'); private owed = 0; private t = 0;
  constructor() {
    const mat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }); mat.colorNode = vec3(3.4, 1.25, 0.26);
    this.mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat, MANY); this.mesh.count = 0; this.mesh.frustumCulled = false; this.group.add(this.mesh);
    for (let i = 0; i < 2; i++) { const l = new THREE.PointLight(0xff8a38, 0, 17, 1.6); this.lights.push(l); this.group.add(l); }
  }
  /** steel dragged over a roof: a tail of them, low, and away to that side. It says where the blade will come from */
  scrape(x: number, y: number, z: number, side: number): void {
    const r = (a: number, b: number): number => a + (b - a) * this.rng.next();
    for (let i = 0; i < 3 && this.all.length < MANY; i++) this.all.push({ p: new THREE.Vector3(x, y, z), v: new THREE.Vector3(side * r(0.2, 2.4), r(0.6, 3.2), -r(2.5, 8)), t: 0, span: r(0.16, 0.42) });
  }
  /** `glow` 0 to 1, `car` the frame of the car he is on, `speed` of the train */
  update(dt: number, glow: number, car: THREE.Matrix4, speed: number): void {
    const { rng, all } = this, r = (a: number, b: number): number => a + (b - a) * rng.next(); this.t += dt;
    this.owed += dt * glow * 1350;
    for (; this.owed >= 1; this.owed--) {
      if (all.length >= MANY) all.shift();
      const side = rng.next() < 0.5 ? 1 : -1, bogie = rng.next() < 0.5 ? 6.2 : -6.2, hot = rng.next() < 0.45;
      // (most of it goes along the rail; enough of it comes up over the edge of the roof to see by)
      const p = new THREE.Vector3(side * (CAR.hx + 0.02), -0.95, bogie + r(-1, 1)).applyMatrix4(car), v = new THREE.Vector3(side * r(0.1, hot ? 1.1 : 2.2), hot ? r(8.6, 12.2) : r(1, 6), -r(0.25, 0.6) * speed).transformDirection(car).multiplyScalar(1);
      v.set(side * r(0.1, hot ? 0.9 : 2), hot ? r(8.6, 12) : r(1, 6), -r(0.2, 0.55) * speed).applyMatrix3(new THREE.Matrix3().setFromMatrix4(car));
      all.push({ p, v, t: 0, span: r(0.5, 1.25) });
    }
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), z = new THREE.Vector3(0, 0, 1), d = new THREE.Vector3(), s = new THREE.Vector3();
    for (let i = all.length - 1; i >= 0; i--) { const b = all[i]; if ((b.t += dt) > b.span) { all.splice(i, 1); continue; } b.v.y -= 11 * dt; b.p.addScaledVector(b.v, dt); }
    all.forEach((b, i) => { const l = b.v.length(), thin = 0.017 * (1 - (b.t / b.span) ** 2) + 0.002; q.setFromUnitVectors(z, d.copy(b.v).divideScalar(l || 1)); this.mesh.setMatrixAt(i, m.compose(b.p, q, s.set(thin, thin, 0.04 + l * 0.034))); });
    this.mesh.count = all.length; this.mesh.instanceMatrix.needsUpdate = true;
    this.lights.forEach((l, i) => { const f = 0.78 + 0.22 * Math.sin(this.t * 71 + i * 2) * Math.sin(this.t * 43 + i); l.intensity = 60 * glow * f; l.position.set((i ? -1 : 1) * (CAR.hx + 0.75), CAR.roof + 0.75, (i ? -1 : 1) * 1.5).applyMatrix4(car); });
  }
}

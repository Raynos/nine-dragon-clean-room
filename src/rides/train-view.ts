// The train as it is drawn (row K28): nine coaches of green steel with lit windows, the white 9 on the last roof, and what its
// brake throws up. Four draws for the coaches and as many for their shadows; one for the sparks.
import * as THREE from 'three/webgpu';
import { attribute, cameraPosition, cameraWorldMatrix, float, instanceIndex, mx_noise_float, normalGeometry, normalWorldGeometry, overrideNodes, positionGeometry, positionView, positionWorld, uniform, vec3, vec4 } from 'three/tsl';
import type { Pose } from '../core/rides';
import { Rng } from '../core/rng';
import { Shape, type Paint } from '../look/parts/shape';
import { turned } from '../look/things/make';
import { scanMaterial, weather } from '../look/scans/material';
import type { Surfaces } from './rail-skin';
import { Bake } from './scenery';
import { HATCH } from './car-nine';
import { CAR, CARS, IRONS, NINE, RAIL } from './train';

const hue = (hex: number, k = 1): [number, number, number] => { const c = new THREE.Color(hex); return [c.r * k, c.g * k, c.b * k]; };
const ONE = new THREE.Vector3(1, 1, 1);
type V3 = ReturnType<typeof vec3>;
export const poseMatrix = (p: { x: number; y: number; z: number; rot: Pose['rot'] }, m = new THREE.Matrix4()): THREE.Matrix4 => m.compose(new THREE.Vector3(p.x, p.y, p.z), new THREE.Quaternion(p.rot.x, p.rot.y, p.rot.z, p.rot.w), ONE);

export class TrainView {
  readonly group = new THREE.Group();
  /** the lamps inside: 1 lit, 0 a dead train */
  readonly power = uniform(1);
  /** 1: the hatch in the last roof stands open */ readonly hatch = uniform(0); /** where a coach is there at all, at a place in its own metres */ private readonly whole: (p: V3) => unknown;
  private readonly parts: THREE.InstancedMesh[] = [];
  private readonly nine: THREE.Mesh;
  private readonly m = new THREE.Matrix4(); private readonly back: THREE.Matrix4;
  /** `turn`: how its cars stand in the world for good, about the upright (rad). The scanned surfaces are read along each car's own axes, and those have to be the world's */
  constructor(turn = 0, /** the last one is a room, with a hatch in its roof (car-nine.ts) */ private readonly hollow = false, /** with the low rail along its roofs that is solid there (train.ts, RAIL) */ railed = false) {
    this.whole = (p) => { const c = Math.cos(turn), s = Math.sin(turn), x = p.x.mul(c).sub(p.z.mul(s)), z = p.x.mul(s).add(p.z.mul(c)), H = HATCH; const whole = instanceIndex.notEqual(NINE).or(p.y.lessThan(2.5)).or(this.hatch.lessThan(0.5)).or(x.lessThan(H.x0)).or(x.greaterThan(H.x1)).or(z.lessThan(H.z0)).or(z.greaterThan(H.z1));
      /* (every coach has the rail across both its ends, and it is seen at the train's own two alone) */ return !railed ? whole : whole.and(p.y.lessThan(CAR.roof + 0.03).or(x.abs().greaterThan(CAR.hx - 0.12)).or(z.abs().lessThan(CAR.hz - 0.12)).or(z.abs().greaterThan(CAR.hz + 0.01)).or(instanceIndex.equal(0).and(z.greaterThan(0))).or(instanceIndex.equal(NINE).and(z.lessThan(0)))); };
    this.back = new THREE.Matrix4().makeRotationY(-turn);
    const { hx, hz, roof, rails } = CAR, id = new THREE.Matrix4(), body = new Shape(), top = new Shape(), glow = new Bake(), r = new Rng('nine coaches'), pick = (a: number, z: number): number => a + (z - a) * r.next();
    const P = (scan: string, x: number, y: number, z: number, more: Partial<Paint> = {}): Paint => ({ scan, tint: [x, y, z], grime: 0.8, wet: 0.25, ...more }), b = { box: (_: THREE.Matrix4, x: number, y: number, z: number, hx: number, hy: number, hz: number, c: Paint): void => body.box([x - hx, y - hy, z - hz], [x + hx, y + hy, z + hz], c, { bevel: Math.min(hx, hy, hz) > 0.02 ? 0.012 : 0 }) };
    const green = P('metal-green', 1.7, 2, 1.7), cream = P('plain', 0.42, 0.35, 0.22, { wet: 0.2 }), dark = P('metal-flaking', 0.7, 0.7, 0.75), steel = P('metal-flaking', 1.5, 1.5, 1.5), brass = P('plain', 0.32, 0.2, 0.06, { metal: 0.7, wet: 0.6 });
    // the sides, with a row of windows in them; the ends; the floor with its bogies
    for (const s of [1, -1]) {
      b.box(id, s * (hx - 0.04), 0.55, 0, 0.04, 0.62, hz, green); b.box(id, s * (hx - 0.03), 1.22, 0, 0.045, 0.05, hz, cream); b.box(id, s * (hx - 0.04), 2.5, 0, 0.04, 0.36, hz, green); b.box(id, s * (hx - 0.03), 2.18, 0, 0.045, 0.035, hz, cream);
      for (let k = 0; k < 12; k++) { const z = -hz + (k + 0.5) * (hz / 6); glow.box(id, s * (hx - 0.1), 1.72, z, 0.02, 0.44, 0.52, hue(0xffc07a, k % 5 === 3 ? 0.5 : 1.35)); b.box(id, s * (hx - 0.06), 1.95, z, 0.02, 0.018, 0.55, dark); }
      for (let k = 0; k <= 12; k++) { b.box(id, s * (hx - 0.05), 1.72, -hz + k * (hz / 6), 0.045, 0.46, k % 6 ? 0.2 : 0.42, green); body.tube([[s * (hx + 0.004), 0.02, -hz + k * (hz / 6)], [s * (hx + 0.004), 1.16, -hz + k * (hz / 6)]], 0.012, dark, 4); }
      b.box(id, 0, 1.4, s * (hz - 0.03), hx - 0.02, 1.45, 0.03, green); b.box(id, 0, 1.15, s * (hz + 0.005), 0.42, 1.0, 0.01, dark); glow.box(id, 0, 1.75, s * (hz + 0.02), 0.26, 0.34, 0.01, hue(0xffc07a, 1.1));
      for (const z of [-6.2, 6.2]) { b.box(id, s * 0.95, -0.42, z, 0.09, 0.26, 1.55, dark); for (const w of [-1, 1]) b.box(id, s * 0.78, -rails + 0.42, z + w * 0.95, 0.06, 0.42, 0.42, dark); }
      b.box(id, s * (hx - 0.3), -0.22, 0, 0.12, 0.14, hz - 0.2, dark);
    }
    b.box(id, 0, -0.03, 0, hx - 0.05, 0.05, hz, dark);
    // The roof: sheets of painted iron, each of its own age, with a folded seam between two and rivets along the joints; a boardwalk down the
    // middle for the men who oil her; vents in it, and the soot of them drawn out backwards. None of it is higher than a sole is thick
    const flat = (x0: number, x1: number, z0: number, z1: number, y: number, c: Paint): void => top.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], c, { u0: x0, v0: -z1 }), seam = P('metal-flaking', 1.25, 1.2, 1.15), rivet = P('plain', 0.13, 0.125, 0.115, { metal: 0.5, wet: 0.4 }), nail = (x: number, z: number, y: number = roof): void => top.box([x - 0.012, y, z - 0.012], [x + 0.012, y + 0.007, z + 0.012], rivet, { skip: 'y' });
    top.box([-hx, roof - 0.1, -hz], [hx, roof - 0.012, hz], dark, { skip: 'Yy' }); const VENTS = [-6.3, -0.9, 4.7], LANES = [-hx + 0.05, -1.06, -0.36, 0.36, 1.06, hx - 0.05];
    for (let lane = 0; lane < 5; lane++) {
      const x0 = LANES[lane], x1 = LANES[lane + 1]; if (lane === 2) { flat(x0, x1, -hz, hz, roof - 0.004, dark); continue; }
      for (let z = -hz; z < hz - 0.01;) {
        let z1 = Math.min(hz, z + (z === -hz ? pick(1.2, 3.4) : pick(2.6, 3.8))); if (hz - z1 < 1.1) z1 = hz; const k = pick(0.72, 1.25), odd = r.next(), c = odd < 0.1 ? P('roof-tin', 1.1, 1.3, 1.4) : odd < 0.2 ? P('metal-flaking', 1.7 * k, 1.6 * k, 1.5 * k) : P('metal-green', 1.75 * k, 1.85 * k, 1.75 * k); flat(x0, x1, z, z1, roof, { ...c, wet: pick(0.1, 0.45), grime: 1 });
        if (z1 < hz) { top.box([x0 + 0.01, roof - 0.004, z1 - 0.028], [x1 - 0.01, roof + 0.004, z1 + 0.028], seam, { skip: 'y' }); for (let x = x0 + 0.07; x < x1 - 0.03; x += 0.115) nail(x, z1, roof + 0.004); } z = z1;
      }
    }
    for (const x of [-1.06, 1.06]) top.box([x - 0.011, roof - 0.004, -hz], [x + 0.011, roof + 0.016, hz], seam, { skip: 'y' });
    // the boardwalk: three planks on battens, of the length one gets planks in
    for (let k = 0; k < 3; k++) for (let z = -hz + 0.06; z < hz - 0.1;) { const z1 = Math.min(hz - 0.06, z + pick(2.4, 4.2)), x = -0.335 + k * 0.225, t = pick(0.75, 1.3), cut = VENTS.filter((v) => v + 0.52 > z && v - 0.52 < z1); let from = z; for (const v of [...cut, Infinity]) { const to = Math.min(z1 - 0.012, v - 0.5); if (to > from + 0.05) top.box([x, roof - 0.004, from], [x + 0.218, roof + 0.014 + (k % 2) * 0.002, to], P('wood-planks', 1.15 * t, 1.1 * t, 1.05 * t, { turn: true, grime: 1 }), { skip: 'y' }); from = Math.max(from, v + 0.5); } z = z1; }
    for (const v of VENTS) {
      top.box([-0.36, roof - 0.004, v - 0.47], [0.36, roof + 0.012, v + 0.47], seam, { skip: 'y' }); flat(-0.28, 0.28, v - 0.39, v + 0.39, roof + 0.0125, P('plain', 0.008, 0.008, 0.009)); for (let k = -4; k <= 4; k++) top.box([-0.28, roof + 0.0125, v + k * 0.082 - 0.017], [0.28, roof + 0.018, v + k * 0.082 + 0.017], P('metal-flaking', 1.8, 1.7, 1.6), { skip: 'y' });
      for (const x of [-0.32, 0.32]) for (let z = -0.43; z < 0.45; z += 0.172) nail(x, v + z, roof + 0.012);
      // (soot: it lies where the wind lays it, behind the vent)
      for (const x of [0.62, -0.68]) { turned(top, [x, roof - 0.002, v + 1.4], [[0.15, 0], [0.15, 0.008], [0.1, 0.012], [0, 0.013]], dark, 14); for (let k = 0; k < 8; k++) nail(x + Math.cos(k * 0.785) * 0.125, v + 1.4 + Math.sin(k * 0.785) * 0.125, roof + 0.005); }
    }
    // patches where it leaked, and the gutter's edge
    for (const [x, z, a, c, k] of [[-1.35, -4.4, 0.2, 0.31, 1.5], [0.72, 2.2, 0.24, 0.17, 0.6], [1.38, 6.5, 0.17, 0.36, 1.35], [-0.74, 7.6, 0.21, 0.24, 1.7], [1.3, -2.9, 0.22, 0.2, 0.7]] as const) { top.box([x - a, roof - 0.004, z - c], [x + a, roof + 0.007, z + c], P('metal-flaking', 1.5 * k, 1.45 * k, 1.4 * k), { skip: 'y' }); for (const e of [-1, 1]) { for (let d = -a + 0.03; d < a; d += 0.09) nail(x + d, z + e * (c - 0.025), roof + 0.007); for (let d = -c + 0.1; d < c - 0.06; d += 0.09) nail(x + e * (a - 0.025), z + d, roof + 0.007); } }
    for (const s of [1, -1]) { top.box([s * hx - (s > 0 ? 0.06 : 0), roof - 0.02, -hz], [s * hx + (s > 0 ? 0 : 0.06), roof + 0.018, hz], P('plain', 0.36, 0.3, 0.19, { wet: 0.25 }), { bevel: 0.006 }); top.box([-hx, roof - 0.02, s * hz - (s > 0 ? 0.08 : 0)], [hx, roof + 0.018, s * hz + (s > 0 ? 0 : 0.08)], P('plain', 0.36, 0.3, 0.19, { wet: 0.25 }), { bevel: 0.006 }); }
    // the irons his hook takes
    for (const i of IRONS) if (i.car === 0) { const o = Math.sign(i.at.x); b.box(id, o * (hx + 0.05), roof + 0.1, i.at.z, 0.045, 0.2, 0.045, brass); b.box(id, o * (hx + 0.05), roof + 0.3, i.at.z, 0.09, 0.03, 0.13, brass); glow.box(id, o * (hx + 0.05), roof + 0.24, i.at.z, 0.045, 0.045, 0.045, hue(0xffa040, 1.6)); }
    // the rail along both sides, for a fight up there: two pipes on posts, the upper one of brass, and on over the gap to the next car
    if (railed) for (const s of [1, -1]) {
      const x = s * (hx - RAIL.half), to = hz + CAR.gap / 2; body.tube([[x, roof + RAIL.high - 0.04, -to], [x, roof + RAIL.high - 0.04, to]], 0.04, brass, 8); body.tube([[x, roof + 0.36, -to], [x, roof + 0.36, to]], 0.024, steel, 6);
      for (let k = 0; k <= 12; k++) { const z = (k - 6) * ((hz - 0.1) / 6); b.box(id, x, roof + (RAIL.high - 0.06) / 2, z, 0.024, (RAIL.high - 0.06) / 2, 0.024, steel); b.box(id, x, roof + 0.016, z, 0.05, 0.016, 0.07, dark); }
    }
    if (railed) for (const s of [1, -1]) {
      const z = s * (hz - RAIL.half), to = hx - 0.13; body.tube([[-to, roof + RAIL.high - 0.04, z], [to, roof + RAIL.high - 0.04, z]], 0.04, brass, 8); body.tube([[-to, roof + 0.36, z], [to, roof + 0.36, z]], 0.024, steel, 6); for (const x of [-0.8, 0, 0.8]) b.box(id, x, roof + 0.05 + (RAIL.high - 0.1) / 2, z, 0.024, (RAIL.high - 0.1) / 2, 0.024, steel);
    }
    // the plate over the gap
    b.box(id, 0, roof - 0.06, hz + CAR.gap / 2, hx - 0.25, 0.04, CAR.gap / 2 + 0.1, steel);
    const tint = attribute('color', 'vec3') as unknown as ReturnType<typeof vec3>, plain = new THREE.MeshStandardNodeMaterial({ metalness: 0.15, roughness: 0.6 }); plain.colorNode = (attribute('aTint', 'vec4') as unknown as { rgb: ReturnType<typeof vec3> }).rgb.mul(mx_noise_float(positionGeometry.mul(3)).mul(0.05).add(0.12));
    if (this.hollow) plain.maskNode = this.whole(positionGeometry as unknown as V3) as never; const lamp = new THREE.MeshBasicNodeMaterial(); lamp.colorNode = tint.mul(this.power.mul(0.985).add(0.015));
    for (const [g, mat] of [[body.build(), plain], [top.build(), plain], [glow.geometry(), lamp]] as const) { if (turn) g.rotateY(turn); const mesh = new THREE.InstancedMesh(g, mat, CARS); mesh.frustumCulled = false; mesh.receiveShadow = mat !== lamp; mesh.castShadow = mat !== lamp && this.parts.length === 0; this.parts.push(mesh); this.group.add(mesh); }
    const c = document.createElement('canvas'); c.width = 256; c.height = 384; const x = c.getContext('2d')!; x.fillStyle = '#e9e4d4'; x.font = '700 400px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('9', 128, 200);
    x.globalCompositeOperation = 'destination-out'; const rng = new Rng('nine'); for (let i = 0; i < 420; i++) { x.globalAlpha = rng.next() * 0.7; x.fillRect(rng.next() * 256, rng.next() * 384, rng.next() * 9, 1 + rng.next() * 3); }
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
    this.nine = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 2.85), new THREE.MeshStandardNodeMaterial({ map, transparent: true, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false })); this.nine.receiveShadow = true; this.nine.matrixAutoUpdate = false; this.group.add(this.nine);
  }
  /** Puts the scanned surfaces on, before the first picture. Until then it is painted plainly */
  dress(s: Surfaces, wet = 0.6): void {
    // (the kit's paint reads the place in the world; the train's page has him in the middle of it, whichever coach he is on. So each coach is read in its own metres, and no two alike)
    // (a shader may hand on 16 values from its corners to its dots and no more, or the coach is not drawn at all. So the lens is reckoned from the way to it, which every lit thing has, and the hatch from the same place as the paint)
    const along = vec3(0, 0, float(instanceIndex).mul(18.9)), own = positionGeometry.add(along).toVarying(), eye = own.sub(cameraWorldMatrix.mul(vec4(positionView, 0)).xyz), sky = weather(); sky.wet.value = wet;
    const m = scanMaterial(s.scans, s.dirt, sky), as = <T>(n: T): T => overrideNodes([[positionWorld, own], [normalWorldGeometry, normalGeometry], [cameraPosition, eye]] as never, n as never) as unknown as T; for (const k of ['colorNode', 'roughnessNode', 'metalnessNode', 'aoNode', 'normalNode', 'emissiveNode'] as const) m[k] = as(m[k]) as never;
    if (this.hollow) m.maskNode = this.whole(own.sub(along) as unknown as V3) as never; m.name = 'the coaches'; this.parts[0].material = m; this.parts[1].material = m;
  }
  /** every coach where it is, in the frame everything is drawn in */
  draw(cars: readonly THREE.Matrix4[]): void {
    for (const p of this.parts) { cars.forEach((m, i) => { p.setMatrixAt(i, this.m.multiplyMatrices(m, this.back)); }); p.instanceMatrix.needsUpdate = true; }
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
  /** `lights`: none in the city, where a new lamp makes every shader anew */
  constructor(lights = 2) {
    const mat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }); mat.colorNode = vec3(3.4, 1.25, 0.26);
    this.mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat, MANY); this.mesh.count = 0; this.mesh.frustumCulled = false; this.group.add(this.mesh);
    for (let i = 0; i < lights; i++) { const l = new THREE.PointLight(0xff8a38, 0, 17, 1.6); this.lights.push(l); this.group.add(l); }
  }
  /** steel dragged over a roof: a tail of them, low, away to that side (`out`) and back with the wind (`back`). It says where the blade will come from */
  scrape(x: number, y: number, z: number, side: number, out = { x: 1, z: 0 }, back = { x: 0, z: -1 }): void {
    const r = (a: number, b: number): number => a + (b - a) * this.rng.next();
    for (let i = 0; i < 3 && this.all.length < MANY; i++) { const a = side * r(0.2, 2.4), up = r(0.6, 3.2), b = r(2.5, 8); this.all.push({ p: new THREE.Vector3(x, y, z), v: new THREE.Vector3(out.x * a + back.x * b, up, out.z * a + back.z * b), t: 0, span: r(0.16, 0.42) }); }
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

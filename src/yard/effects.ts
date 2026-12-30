// What a blow leaves in the air for an instant: the blur of the steel, sparks where metal meets metal, a throw of blood
// where it meets a man, and dust under a hard step. The blur is the colour of the blade. Only hot filings shine.
import * as THREE from 'three/webgpu';
import { attribute, float, smoothstep, uv } from 'three/tsl';
import type { WallStrike } from '../combat/events';
import type { Vec } from '../core/hook';
import type { Pose } from '../core/rides';
import type { Deck } from '../move/deck';
import { sends } from './sends';

const KEPT = 12, SMOOTH = 4, SEGS = (KEPT - 1) * SMOOTH, LASTS = 0.085;
/** The blur behind the blade: where its outer half has been in the last few hundredths of a second. */
export class SteelBlur {
  readonly mesh: THREE.Mesh;
  private readonly s: { a: THREE.Vector3; b: THREE.Vector3; age: number }[] = [];
  private readonly pos = new THREE.BufferAttribute(new Float32Array((SEGS + 1) * 6), 3).setUsage(THREE.DynamicDrawUsage);
  private readonly at = new THREE.BufferAttribute(new Float32Array((SEGS + 1) * 4), 2).setUsage(THREE.DynamicDrawUsage);
  constructor() {
    const g = new THREE.BufferGeometry(), idx: number[] = [];
    for (let i = 0; i < SEGS; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    g.setAttribute('position', this.pos); g.setAttribute('uv', this.at); g.setIndex(idx);
    const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, color: 0xaeb6bd });
    // u: how long ago, 0 now to 1 gone; v: 0 at the middle of the blade to 1 at its point
    const old = float(1).sub(uv().x).clamp(0, 1);
    m.opacityNode = old.mul(old).mul(smoothstep(0, 0.75, uv().y)).mul(0.3);
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 6;
  }
  /** once a picture: the blade from its middle to its point, or null while it is not cutting */
  draw(dt: number, a: THREE.Vector3 | null, b: THREE.Vector3 | null): void {
    const { s } = this;
    for (const x of s) x.age += dt;
    while (s.length && s[s.length - 1].age > LASTS) s.pop();
    if (a && b && dt > 0) { s.unshift({ a: a.clone(), b: b.clone(), age: 0 }); if (s.length > KEPT) s.pop(); }
    const p = this.pos.array as Float32Array, t = this.at.array as Float32Array, n = s.length;
    this.mesh.visible = n > 1;
    if (n < 2) return;
    const c = (i: number) => s[Math.max(0, Math.min(n - 1, i))];
    for (let i = 0; i <= SEGS; i++) {
      const w = Math.min(n - 1, (i / SEGS) * (n - 1)), j = Math.min(n - 2, Math.floor(w)), u = w - j;
      for (const [k, e] of [[0, 'a'], [1, 'b']] as const) for (const [q, x] of [[0, 'x'], [1, 'y'], [2, 'z']] as const) {
        const p0 = c(j - 1)[e][x], p1 = c(j)[e][x], p2 = c(j + 1)[e][x], p3 = c(j + 2)[e][x];
        p[i * 6 + k * 3 + q] = 0.5 * (2 * p1 + (p2 - p0) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (3 * p1 - p0 - 3 * p2 + p3) * u * u * u);
      }
      const old = Math.min(1, (c(j).age + (c(j + 1).age - c(j).age) * u) / LASTS);
      t[i * 4] = t[i * 4 + 2] = old; t[i * 4 + 1] = 0; t[i * 4 + 3] = 1;
    }
    this.pos.needsUpdate = this.at.needsUpdate = true;
  }
}

type Kind = 'spark' | 'blood' | 'dust' | 'spray' | 'chip' | 'score';
type Roof = Pick<Deck, 'pose' | 'hx' | 'hz' | 'y'>;
interface Bit { kind: Kind; p: THREE.Vector3; v: THREE.Vector3; t: number; span: number; size: number; floor: number; down: boolean; roof?: Roof; panel?: Pose; hue: THREE.Color }
const HUES: Record<Kind, THREE.Color[]> = {
  spark: [new THREE.Color(1.5, 1.25, 0.85), new THREE.Color(1.4, 0.95, 0.45)],
  blood: [new THREE.Color(0x5c0508), new THREE.Color(0x3d0306), new THREE.Color(0x74090c)],
  dust: [new THREE.Color(0x8d8175)],
  spray: [new THREE.Color(0xd8e6fc), new THREE.Color(0x8eabcb), new THREE.Color(0xf1cfa6)],
  chip: [new THREE.Color(0xbab4a7), new THREE.Color(0x756f6a)],
  score: [new THREE.Color(0x251f1a)],
};
const FRESH = {
  metal: new THREE.Color(0xced7e0), dirt: new THREE.Color(0x795c44), wood: new THREE.Color(0xc29868),
  stone: new THREE.Color(0xa9a099), tile: new THREE.Color(0xedcfb1), wet: new THREE.Color(0x8eabcb),
};
const MAX = 260, G = 9.81, LIFT = .008;
/** Travel along the struck face, projected onto its tangent and up. */
export interface Scrape { along:number; up:number; power:number }

/** Fragments, stains and cut marks all share one mesh and one limit. */
export class Bits {
  readonly mesh: THREE.InstancedMesh;
  private readonly all: Bit[] = [];
  private readonly tint = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4);
  private readonly m = new THREE.Matrix4(); private readonly q = new THREE.Quaternion(); private readonly sc = new THREE.Vector3(); private readonly dir = new THREE.Vector3();
  private readonly mount = new THREE.Quaternion();
  private readonly world = new THREE.Vector3();
  private readonly axis = new THREE.Vector3(0, 0, 1);
  private seed = 1;
  constructor() {
    const g = new THREE.SphereGeometry(0.5, 7, 5), mat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false });
    g.setAttribute('aTint', this.tint);
    const c = attribute('aTint', 'vec4') as unknown as { xyz: never; w: never };
    mat.colorNode = c.xyz; mat.opacityNode = c.w;
    this.mesh = new THREE.InstancedMesh(g, mat, MAX); this.mesh.frustumCulled = false; this.mesh.count = 0;
  }
  private dice(a: number, b: number): number { this.seed = (this.seed * 16807) % 2147483647; return a + (b - a) * (this.seed / 2147483647); }
  private add(kind: Kind, at: Vec, vx: number, vy: number, vz: number, span: number, size: number, floor: number, roof?: Roof, hue?: THREE.Color, panel?:Pose): void {
    if (this.all.length >= MAX) this.all.shift();
    const p = new THREE.Vector3(at.x, at.y, at.z), v = new THREE.Vector3(vx, vy, vz), hues = HUES[kind];
    // The spray inherits the car's motion. Integrate it relative to the
    // roof so both falling drops and their marks travel with the boards.
    if (roof) {
      const { x, y, z, rot } = roof.pose;
      this.mount.set(rot.x, rot.y, rot.z, rot.w).invert();
      p.set(at.x - x, at.y - y, at.z - z).applyQuaternion(this.mount);
      v.applyQuaternion(this.mount);
    }
    this.all.push({ kind, p, v, t: 0, span, size, floor: roof?.y ?? floor, down: false, roof, panel, hue: hue ?? hues[this.seed % hues.length] });
  }
  /** What breaks away from a wall. The cut is a dark groove with a
   * shorter rim of freshly exposed material. Return the flash strength. */
  scrape({ at, normal, floor, heavy, fixture, score:seat }: WallStrike, ground: number, score: boolean, stroke: Scrape, roof?: Roof): number {
    const { x, z } = normal, metal = floor === 'metal', wet = floor === 'wet';
    const hot = fixture==='post' ? 4 : metal ? 9 : floor === 'stone' ? 2 : 0;
    const n = (metal ? 11 : 7) + (heavy ? 4 : 0);
    for (let i=0; i<n; i++) {
      const kind = i < hot ? 'spark' : wet ? 'spray' : 'chip';
      const k = (heavy ? 1.24 : 1) * (i < hot ? 1.85 : 1);
      // Most filings run with the steel. The heavier fragments fall away.
      const drag = stroke.power*(kind==='spark' ? 2.2 : 1.42);
      const back = this.dice(.45,2.2)*k, along = (this.dice(-1.47,1.47)+drag*stroke.along)*k;
      const up = (this.dice(-1.2,1.9)+drag*stroke.up)*k + back*normal.y;
      const span = kind === 'spark' ? this.dice(.075,.17) : this.dice(.31,.71);
      this.add(kind, at, x*back + z*along, up, z*back - x*along, span, this.dice(.006,.015), ground, roof,
        kind === 'chip' && (floor !== 'stone' || i%2) ? FRESH[floor] : undefined);
    }
    if (score) {
      const length = this.dice(.125,.163) * (heavy ? 1.14 : 1);
      const origin = seat ? seat.at : at, face = seat ? seat.normal : normal;
      const p = { x:origin.x + face.x*.002, y:origin.y, z:origin.z + face.z*.002 };
      const line = (len: number, width: number, hue?: THREE.Color) =>
        this.add('score', p, face.z*len*stroke.along, len*stroke.up, -face.x*len*stroke.along, 35, width, ground, undefined, hue, seat ? seat.pose : undefined);
      line(length,.009);
      p.x -= .005*face.z*stroke.up; p.y += .005*stroke.along; p.z += .005*face.x*stroke.up;
      line(length*.8,.004,FRESH[floor]);
    }
    return (fixture==='post' ? .27 : metal ? .52 : hot ? .14 : 0) * (heavy ? 1.33 : 1);
  }
  /** Hot filings along the edge either side of the contact. A few
   *  deflect steeply down and can skip off the floor before cooling. */
  sparks(at: Vec, dx: number, dz: number, n: number, floor: number, roof?: Roof, force = 1): void {
    const length = Math.hypot(dx, dz), x = length ? dx / length : 0, z = length ? dz / length : 1;
    for (let i = 0; i < n; i++) {
      const forward = this.dice(-1, 5) * force, along = (i % 2 ? -1 : 1) * this.dice(1.1, 7) * force;
      const low = i % 7 === 4, up = (low ? this.dice(-8.3, -6.2) : this.dice(-2, 4.6)) * force;
      const span = low ? this.dice(.19, .235) : this.dice(.105, .178);
      this.add('spark', at, forward * x + along * z, up, forward * z - along * x, span, this.dice(.008, .014), floor, roof);
    }
  }
  /** a cut on a man: thrown the way the blade was going, a fan of drops and never a cloud */
  blood(at: Vec, dx: number, dz: number, n: number, floor: number, roof?: Roof): void {
    for (let i = 0; i < n; i++) { const s = this.dice(1.2, 5.2), r = this.dice(-0.9, 0.9); this.add('blood', at, dx * s - dz * r, this.dice(0.3, 2.9), dz * s + dx * r, 5, this.dice(0.009, 0.022), floor, roof); }
  }
  /** A wet pipe flexes out and springs back. Most beads leave on the
   *  first motion, a few on the return, falling back onto the deck. */
  shed(at: Vec, dx: number, dz: number, force: number, roof: Roof): void {
    const n = Math.round(17 * force);
    for (let i = 0; i < n; i++) {
      const along = this.dice(-.44, .44), back = i % 3 === 1;
      const out = (back ? -1 : 1) * this.dice(.35, 1.95) * force * (1 - Math.abs(along));
      const p = { x: at.x + dz * along, y: at.y + .021, z: at.z - dx * along };
      this.add('spray', p, out * dx + along * dz, this.dice(.08, 1.12) * force, out * dz - along * dx, .73, this.dice(.009, .017), at.y, roof);
    }
  }
  /** Water pushed out from the outer edge of a planted sole. A drop
   *  onto both feet gives a centre point instead of a solved boot. */
  splash(at: Vec, facing: number, force: number, roof: Roof, foot?: 'L' | 'R'): void {
    if (force <= 0) return;
    const k = Math.min(1, force), n = Math.ceil(2 + 10 * k);
    const s = Math.sin(facing), c = Math.cos(facing);
    const width = foot ? .048 : .19;
    for (let side = -1; side <= 1; side += 2) {
      if (foot && side !== (foot === 'L' ? 1 : -1)) continue;
      const p = { x: at.x + side * c * width, y: at.y + .017, z: at.z - side * s * width };
      for (let i = 0; i < n; i++) {
        const a = this.dice(-1.32, 1.32), v = this.dice(.7, 1.26) * (.52 + 1.52 * k);
        const across = side * v * Math.cos(a), along = v * Math.sin(a);
        const up = this.dice(.43, 1.07) * (.68 + 1.5 * k);
        this.add('spray', p, across * c + along * s, up, along * c - across * s, .56, this.dice(.009, .019), at.y, roof);
      }
    }
  }
  /** under a hard step */
  dust(at: Vec, n: number): void {
    for (let i = 0; i < n; i++) { const a = this.dice(0, 6.28), s = this.dice(0.3, 1.1); this.add('dust', { x: at.x, y: at.y + 0.03, z: at.z }, Math.cos(a) * s, this.dice(0.1, 0.4), Math.sin(a) * s, this.dice(0.35, 0.7), this.dice(0.1, 0.22), at.y); }
  }
  update(dt: number): void {
    const { all, m, q, sc, dir, axis, world, mount } = this;
    for (let i = all.length - 1; i >= 0; i--) {
      const b = all[i];
      b.t += dt;
      if (b.t > b.span) { all.splice(i, 1); continue; }
      if (b.down || b.kind === 'score') continue;
      if (b.kind === 'dust') { const drag = Math.exp(-3 * dt); b.p.addScaledVector(b.v, (1 - drag) / 3); b.v.multiplyScalar(drag); continue; }
      // Solve the instant of impact rather than advancing to the next
      // picture, which moved a mark a hand's breadth at phone frame rates.
      const h = b.p.y - b.floor - LIFT, vy = b.v.y;
      const hit = h + dt * (vy - .5 * G * dt) <= 0;
      const t = hit ? (vy + Math.sqrt(vy * vy + 2 * G * Math.max(0, h))) / G : dt;
      b.p.addScaledVector(b.v, t);
      b.p.y -= .5 * G * t * t;
      b.v.y -= G * t;
      if (hit) {
        if (b.roof && (Math.abs(b.p.x) > b.roof.hx || Math.abs(b.p.z) > b.roof.hz)) {
          b.floor = -Infinity;
          b.span = Math.min(b.span, b.t + .45);
        } else if (b.kind === 'spark') {
          const left = Math.max(0, dt - t);
          b.v.x *= .62; b.v.z *= .62; b.v.y *= -.31;
          b.p.y = b.floor + LIFT;
          b.p.addScaledVector(b.v, left);
          b.p.y = Math.max(b.floor + LIFT, b.p.y - .5 * G * left * left);
          b.v.y -= G * left;
          b.span = Math.min(b.span, b.t + .055);
        } else {
          b.down = true; b.p.y = b.floor + LIFT;
          if (b.kind === 'spray') b.span = b.t - dt + t + .075;
        }
      }
    }
    this.mesh.count = all.length;
    all.forEach((b, i) => {
      const u = b.t / b.span, speed = b.v.length();
      q.setFromUnitVectors(axis, b.down ? dir.set(b.v.x, 0, b.v.z).normalize() : speed > 0.01 && b.kind !== 'dust' ? dir.copy(b.v).multiplyScalar(1 / speed) : axis);
      // On the wall v is the length and direction of the groove.
      if (b.kind === 'score') sc.set(b.size, b.size, speed);
      else if (b.down) sc.set(b.size * 1.5, .003, b.size * (1.9 + .32 * Math.hypot(b.v.x, b.v.z))); else if (b.kind === 'dust') sc.setScalar(b.size * (1 + 2.2 * u)); else sc.set(b.size, b.size, b.size + speed * (b.kind === 'spark' ? 0.022 : 0.012));
      world.copy(b.p);
      const pose = b.panel ?? b.roof?.pose;
      if (pose) {
        const { x, y, z, rot } = pose;
        mount.set(rot.x, rot.y, rot.z, rot.w);
        world.applyQuaternion(mount);
        world.x += x; world.y += y; world.z += z;
        q.premultiply(mount);
      }
      m.compose(world, q, sc); this.mesh.setMatrixAt(i, m);
      const c = b.hue;
      if (b.kind === 'spark') {
        const heat = 1 - u;
        this.tint.setXYZW(i, c.r * (1 + 1.5 * heat), c.g * 2.4 * heat * heat, c.b * 2.3 * heat ** 4, 1 - u * u);
      } else if (b.kind === 'score') {
        this.tint.setXYZW(i, c.r, c.g, c.b, Math.min(.77, 5*(1-u)));
      } else if (b.kind === 'spray') {
        const a = b.down ? .45 * Math.max(0, (b.span - b.t) / .075) : .71 - u * .28;
        this.tint.setXYZW(i, c.r, c.g, c.b, a);
      } else this.tint.setXYZW(i, c.r, c.g, c.b, b.kind === 'dust' ? .13 * (1 - u) : b.down ? Math.min(.85, (1 - u) * 3) : .95);
    });
    sends(all.length, this.mesh.instanceMatrix, this.tint);
  }
}

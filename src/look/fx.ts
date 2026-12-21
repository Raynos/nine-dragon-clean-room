// Effects: what a cut, a blow, a step, a cloud of smoke and a level look like in this city. A cut is the edge of the
// blade drawn through the air as a brush draws ink, hot where the blade is and dry behind it. A blow throws gold sparks
// and the red paper of firecrackers. Smoke is ink in water. A level is a cinnabar seal pressed on the paving, and gold
// paper going up.
//
// Everything here is made once, before play, and is in the scene from then on: a pool of fixed size for each kind, one
// material each. Nothing is made in a fight, and each pool always draws at least one thing of no size, so that its
// shader is built behind the title with the rest (game/warm.ts).
import * as THREE from 'three/webgpu';
import { abs, attribute, clamp, float, floor, fract, mix, normalView, pow, sin, smoothstep, step, uniform, uv, vec3 } from './tsl';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
type V3 = { x: number; y: number; z: number };

/** a small generator of its own: what an effect throws is for the eye, and must not take a number from the fight's */
class Dice {
  private a = 0x2545f491;
  next(): number { this.a ^= this.a << 13; this.a ^= this.a >>> 17; this.a ^= this.a << 5; return (this.a >>> 0) / 4294967296; }
  range(lo: number, hi: number): number { return lo + (hi - lo) * this.next(); }
}

// ------------------------------------------------------------------------------------------------------- the cut
/** blades kept, pieces drawn between two of them, and so the ribbon's pieces; how long a blade is kept (s) */
const RAW = 14, SUB = 3, SEGS = (RAW - 1) * SUB, TRAIL = 0.2;

/**
 * The cut: a narrow ribbon through where the outer half of the blade has just been. It is hot along the way the point
 * went, a thin line, and for an instant along the blade itself; behind that it is a dry brush's streaks, gone in a
 * fifth of a second. It never covers the blade or whoever holds it: the blade is its leading edge.
 */
export class BladeTrail {
  readonly mesh: THREE.Mesh;
  private readonly tint = uniform(new THREE.Color(0xdff2ff));
  /** newest first: near point, far point, age */
  private readonly s = new Float32Array(RAW * 7);
  private n = 0;
  private readonly pos: THREE.BufferAttribute;
  private readonly uvs: THREE.BufferAttribute;

  constructor() {
    const g = new THREE.BufferGeometry(), idx: number[] = [];
    this.pos = new THREE.BufferAttribute(new Float32Array((SEGS + 1) * 6), 3).setUsage(THREE.DynamicDrawUsage);
    this.uvs = new THREE.BufferAttribute(new Float32Array((SEGS + 1) * 4), 2).setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < SEGS; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    g.setAttribute('position', this.pos); g.setAttribute('uv', this.uvs); g.setIndex(idx);
    const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false });
    // u: how long ago the blade was here, 0 now to 1 gone. v: 0 on the blade to 1 at the cut's far rim.
    const u: N = uv().x, v: N = uv().y, left: N = clamp(float(1).sub(u), 0, 1);
    const lead: N = float(1).sub(smoothstep(0.0, 0.07, u)).mul(smoothstep(0.0, 0.3, v)).mul(0.7);
    const rim: N = smoothstep(0.8, 0.9, v).mul(pow(left, 1.5));
    // (a dry brush: bands along the stroke, some of them bare)
    const band: N = fract(sin(floor(v.mul(30)).mul(91.7)).mul(437.5));
    const wash: N = step(0.42, band).mul(left.mul(left)).mul(v.mul(v)).mul(0.2);
    const hot: N = clamp(lead.add(rim), 0, 1);
    m.colorNode = mix(this.tint, vec3(1, 1, 1), hot.mul(0.75)).mul(hot.mul(1.8).add(1));
    m.opacityNode = clamp(lead.mul(0.8).add(rim.mul(0.95)).add(wash), 0, 1);
    this.mesh = new THREE.Mesh(g, m);
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 6;
    this.write();
  }

  /** the colour of this cut's steel */
  colour(hex: number): void { this.tint.value.setHex(hex); }

  /** before the frame's blade: what is drawn grows older, and what is too old is gone */
  age(dt: number): void {
    const { s } = this;
    for (let i = 0; i < this.n; i++) s[i * 7 + 6] += dt;
    while (this.n && s[(this.n - 1) * 7 + 6] > TRAIL) this.n--;
  }

  /** The blade this frame: from `a`, on it, to `b`, just past its point. */
  feed(a: V3, b: V3): void {
    const { s } = this;
    s.copyWithin(7, 0, (RAW - 1) * 7);
    s[0] = a.x; s[1] = a.y; s[2] = a.z; s[3] = b.x; s[4] = b.y; s[5] = b.z; s[6] = 0;
    this.n = Math.min(RAW, this.n + 1);
  }

  /**
   * After the frame's blade: the ribbon, drawn round through the blades kept and not straight from one to the next. A
   * cut of a tenth of a second is three pictures on a phone, and would be a ribbon with two corners.
   */
  write(): void {
    const { s, n } = this, p = this.pos.array as Float32Array, t = this.uvs.array as Float32Array;
    const spans = Math.max(0, n - 1), at = (i: number, c: number): number => s[Math.max(0, Math.min(n - 1, i)) * 7 + c];
    for (let i = 0; i <= SEGS; i++) {
      const j = Math.min(Math.floor(i / SUB), Math.max(0, spans - 1)), u = spans && i < spans * SUB ? (i % SUB) / SUB : spans ? 1 : 0;
      for (let c = 0; c < 6; c++) {
        const p0 = at(j - 1, c), p1 = at(j, c), p2 = at(j + 1, c), p3 = at(j + 2, c);
        p[i * 6 + c] = 0.5 * (2 * p1 + (p2 - p0) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (3 * p1 - p0 - 3 * p2 + p3) * u * u * u);
      }
      const k = n ? Math.min(1, (at(j, 6) + (at(j + 1, 6) - at(j, 6)) * u) / TRAIL) : 1;
      t[i * 4] = k; t[i * 4 + 1] = 0; t[i * 4 + 2] = k; t[i * 4 + 3] = 1;
    }
    this.pos.needsUpdate = this.uvs.needsUpdate = true;
  }
}

// ------------------------------------------------------------------------------------------- sparks and red paper
const SPARK = 0, PAPER = 1, STREAK = 2, PARRY = 3, BIT = 12;
const JADE: readonly [number, number, number] = [.28, 2.55, 2.17], ICE: readonly [number, number, number] = [1.67, 3.6, 3.4];
const GOLD: readonly [number, number, number] = [3.2, 1.9, 0.55], PALE: readonly [number, number, number] = [3.2, 2.7, 1.7];
const RED: readonly [number, number, number] = [0.62, 0.06, 0.035], LEAF: readonly [number, number, number] = [1.1, 0.78, 0.2];

/**
 * What a blow throws: sparks, which are fast, bright, drawn out along their way and gone in a quarter of a second;
 * scraps of red paper, as a string of firecrackers leaves, which tumble and take a second to come down; and at the
 * place of the blow, for an instant, three bright strokes across each other. One mesh, one material.
 */
export class Bits {
  readonly mesh: THREE.InstancedMesh;
  /** x y z, vx vy vz, life, span, kind, size, spin/width, arc */
  private readonly p: Float32Array;
  private readonly tint: THREE.InstancedBufferAttribute;
  private n = 0;
  private readonly dice = new Dice();
  private readonly m = new THREE.Matrix4();
  private readonly q = new THREE.Quaternion();
  private readonly e = new THREE.Euler();
  private readonly v = new THREE.Vector3();
  private readonly sc = new THREE.Vector3();
  private readonly at = new THREE.Vector3();
  private static readonly Z = new THREE.Vector3(0, 0, 1);

  constructor(readonly max = 96) {
    const g = new THREE.BoxGeometry(1, 1, 1);
    this.p = new Float32Array(max * BIT);
    this.tint = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3).setUsage(THREE.DynamicDrawUsage) as THREE.InstancedBufferAttribute;
    g.setAttribute('aTint', this.tint);
    const mat = new THREE.MeshBasicNodeMaterial({ fog: false });
    mat.colorNode = attribute('aTint', 'vec3');
    this.mesh = new THREE.InstancedMesh(g, mat, max);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.update(0);
  }

  private add(kind: number, at: V3, vx: number, vy: number, vz: number, span: number, size: number, c: readonly [number, number, number]): void {
    if (this.n >= this.max) return;
    const i = this.n++, o = i * BIT, { p } = this;
    p[o] = at.x; p[o + 1] = at.y; p[o + 2] = at.z; p[o + 3] = vx; p[o + 4] = vy; p[o + 5] = vz; p[o + 6] = span; p[o + 7] = span; p[o + 8] = kind; p[o + 9] = size; p[o + 10] = this.dice.range(-1, 1);
    this.tint.setXYZ(i, c[0], c[1], c[2]);
  }

  /** sparks from `at`, thrown mostly along (dx, dz) */
  sparks(at: V3, dx: number, dz: number, n: number, pale = false, speed = 1): void {
    const d = this.dice;
    for (let i = 0; i < n; i++) {
      const s = d.range(2.5, 7.5) * speed;
      this.add(SPARK, at, dx * s + d.range(-3, 3) * speed, d.range(0.5, 4.5) * speed, dz * s + d.range(-3, 3) * speed, d.range(0.16, 0.34), d.range(0.016, 0.03), pale || i % 4 === 3 ? PALE : GOLD);
    }
  }
  /** scraps of paper from `at`: red, and one in five of them gold */
  paper(at: V3, dx: number, dz: number, n: number): void {
    const d = this.dice;
    for (let i = 0; i < n; i++) this.add(PAPER, at, dx * d.range(0.5, 2.5) + d.range(-1.6, 1.6), d.range(1.6, 4.2), dz * d.range(0.5, 2.5) + d.range(-1.6, 1.6), d.range(0.7, 1.2), d.range(0.045, 0.075), i % 5 === 4 ? LEAF : RED);
  }
  /** the place of a blow: three strokes across each other, for less than a tenth of a second */
  strike(at: V3, size = 0.6, pale = false): void {
    const d = this.dice;
    for (let i = 0; i < 3; i++) {
      const x = d.range(-1, 1), y = d.range(-0.6, 0.9), z = d.range(-1, 1), l = Math.hypot(x, y, z) || 1;
      this.add(STREAK, at, x / l, y / l, z / l, 0.085, size * d.range(0.7, 1.15), pale ? PALE : GOLD);
    }
  }

  /** Two opposed sweeps of jade light grow out of a precise contact.
   * Their plane follows the raised blade even when the lens orbits it.
   * Use the same tiny pieces as the sparks and reclaim fading paper first. */
  parry(at: V3, facing: number, near: boolean): void {
    const per = Math.min(10, Math.floor(this.max / 2));
    const dx = Math.sin(facing), dz = Math.cos(facing);
    while (this.n + 2*per > this.max) {
      let oldest = 0, least = Infinity;
      for (let i=0; i<this.n; i++) {
        const o=i*BIT, left=this.p[o+6]/this.p[o+7] + (this.p[o+8] === PAPER ? 0 : 1);
        if (left < least) { least=left; oldest=i; }
      }
      this.release(oldest);
    }
    for (let side=0; side<2; side++) for (let j=0; j<per; j++) {
      const t=(j+.5)/per;
      const arc=(t-.5)*2.24 + side*Math.PI;
      this.add(PARRY, at, dx, arc, dz, (near ? .18 : .14) * (.77+.23*t), near ? .85 : .61, j>per-3 ? ICE : JADE);
      this.p[(this.n-1)*BIT+10] = Math.sin(t*Math.PI);
      this.p[(this.n-1)*BIT+11] = 2.29/per;
    }
  }

  private release(i: number) {
    const last=--this.n;
    if (last === i) return;
    this.p.copyWithin(i*BIT, last*BIT, last*BIT+BIT);
    this.tint.setXYZ(i, this.tint.getX(last), this.tint.getY(last), this.tint.getZ(last));
  }

  update(dt: number): void {
    const { p, m, q, e, v, sc, at } = this;
    for (let i = this.n - 1; i >= 0; i--) {
      const o = i * BIT;
      if ((p[o + 6] -= dt) > 0) continue;
      this.release(i);
    }
    for (let i = 0; i < this.n; i++) {
      const o = i * BIT, kind = p[o + 8], k = p[o + 6] / p[o + 7], size = p[o + 9];
      if (kind === PARRY) {
        const dx=p[o+3], dz=p[o+5], t=1-k;
        const theta=p[o+4]-.22+.63*t, x=Math.cos(theta), y=Math.sin(theta);
        const r=size*(1-.83*k*k), shine=p[o+10];
        // A slight rake gives the stroke width from the side. The tip
        // turns away from the face as the two blades part.
        const lift=.84, rake=.34;
        const along = y*rake*r + t*.08;
        at.set(p[o]+x*dz*r+along*dx, p[o+1]+y*lift*r, p[o+2]-x*dx*r+along*dz);
        q.setFromUnitVectors(Bits.Z, v.set(-y*dz+x*rake*dx, x*lift, y*dx+x*rake*dz).normalize());
        sc.x=.022*(.46+shine)*Math.min(1,k*4);
        sc.y=.044*(.26+shine)*Math.min(1,k*3.5);
        sc.z=p[o+11]*r;
      } else if (kind === STREAK) {
        q.setFromUnitVectors(Bits.Z, v.set(p[o + 3], p[o + 4], p[o + 5]));
        sc.set(0.022 * k, 0.022 * k, size * (1.25 - k * 0.5));
      } else {
        const fall = kind === PAPER ? 5 : 11, drag = Math.exp(-(kind === PAPER ? 2.6 : 1.4) * dt);
        p[o + 3] *= drag; p[o + 5] *= drag; p[o + 4] = p[o + 4] * drag - fall * dt;
        p[o] += p[o + 3] * dt; p[o + 1] += p[o + 4] * dt; p[o + 2] += p[o + 5] * dt;
        if (kind === PAPER) {
          const t = (p[o + 7] - p[o + 6]) * (5 + p[o + 10] * 3);
          // (it slips sideways as it comes down, as paper does)
          p[o] += Math.sin(t * 1.7 + i) * 0.5 * dt; p[o + 2] += Math.cos(t * 1.3 + i) * 0.5 * dt;
          q.setFromEuler(e.set(t * 1.9, t * 1.3 + i, t));
          const s = Math.min(1, p[o + 6] / 0.15);
          sc.set(size * s, 0.004, size * 0.7 * s);
        } else {
          const sp = Math.hypot(p[o + 3], p[o + 4], p[o + 5]) || 1;
          q.setFromUnitVectors(Bits.Z, v.set(p[o + 3] / sp, p[o + 4] / sp, p[o + 5] / sp));
          sc.set(size * (0.4 + 0.6 * k), size * (0.4 + 0.6 * k), Math.min(0.42, Math.max(0.05, sp * 0.035)));
        }
      }
      if (kind !== PARRY) at.set(p[o], p[o + 1], p[o + 2]);
      this.mesh.setMatrixAt(i, m.compose(at, q, sc));
    }
    if (!this.n) this.mesh.setMatrixAt(0, m.makeScale(0, 0, 0));
    this.mesh.count = Math.max(1, this.n);
    this.mesh.instanceMatrix.needsUpdate = true; this.tint.needsUpdate = true;
  }
}

// ------------------------------------------------------------------------------------------------- dust and smoke
const PUFF = 14;
/** dust off paving in the sun; ink smoke, and its darker heart */
export const DUST: readonly [number, number, number] = [0.5, 0.45, 0.38], INK: readonly [number, number, number] = [0.07, 0.07, 0.085], SOOT: readonly [number, number, number] = [0.3, 0.29, 0.31];

/**
 * Puffs: soft balls that are solid in the middle and nothing at the edge, lit as everything else is. Dust underfoot is
 * a few of them, small, that swell and thin out in half a second. A cloud of smoke is a score of them that roll round
 * each other for as long as the cloud stands (put() each frame). One mesh, one material.
 */
export class Puffs {
  readonly mesh: THREE.InstancedMesh;
  /** x y z, vx vy vz, life, span, size, r g b, alpha, - */
  private readonly p: Float32Array;
  private readonly look: THREE.InstancedBufferAttribute;
  private n = 0;
  private w = 0;
  private readonly dice = new Dice();
  private readonly m = new THREE.Matrix4();

  constructor(readonly max = 84, light = true) {
    const g = new THREE.IcosahedronGeometry(1, light ? 1 : 2);
    this.p = new Float32Array(max * PUFF);
    this.look = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(THREE.DynamicDrawUsage) as THREE.InstancedBufferAttribute;
    g.setAttribute('aPuff', this.look);
    const mat = new THREE.MeshStandardNodeMaterial({ transparent: true, depthWrite: false, roughness: 1, metalness: 0 });
    const a: N = attribute('aPuff', 'vec4');
    mat.colorNode = a.xyz;
    // (thick where one looks through its middle, thin at its edge)
    mat.opacityNode = a.w.mul(pow(clamp(abs(normalView.z), 0, 1), 1.7));
    this.mesh = new THREE.InstancedMesh(g, mat, max);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 5;
    this.begin(0); this.end();
  }

  /** `n` puffs of dust from the ground at `at`, about `size` across when they have swollen, going out and a little up */
  dust(at: V3, n: number, size = 0.5, c: readonly [number, number, number] = DUST, alpha = 0.5, out = 1.4): void {
    const d = this.dice;
    for (let i = 0; i < n && this.n < this.max; i++) {
      const o = this.n++ * PUFF, { p } = this, a = d.range(0, 6.283), s = d.range(0.4, 1) * out, span = d.range(0.45, 0.75);
      p[o] = at.x + Math.sin(a) * 0.15; p[o + 1] = at.y + 0.1; p[o + 2] = at.z + Math.cos(a) * 0.15;
      p[o + 3] = Math.sin(a) * s; p[o + 4] = d.range(0.2, 0.7); p[o + 5] = Math.cos(a) * s;
      p[o + 6] = span; p[o + 7] = span; p[o + 8] = size * d.range(0.7, 1.15); p[o + 9] = c[0]; p[o + 10] = c[1]; p[o + 11] = c[2]; p[o + 12] = alpha;
    }
  }

  /** the frame begins: the dust moves on, and is written first */
  begin(dt: number): void {
    const { p } = this;
    for (let i = this.n - 1; i >= 0; i--) if ((p[i * PUFF + 6] -= dt) <= 0) { const l = --this.n; if (l !== i) p.copyWithin(i * PUFF, l * PUFF, l * PUFF + PUFF); }
    this.w = 0;
    for (let i = 0; i < this.n; i++) {
      const o = i * PUFF, k = 1 - p[o + 6] / p[o + 7], drag = Math.exp(-3.2 * dt);
      p[o + 3] *= drag; p[o + 4] *= drag; p[o + 5] *= drag;
      p[o] += p[o + 3] * dt; p[o + 1] += p[o + 4] * dt; p[o + 2] += p[o + 5] * dt;
      this.put(p[o], p[o + 1], p[o + 2], p[o + 8] * (0.35 + 0.65 * Math.sqrt(k)) * 0.5, p[o + 9], p[o + 10], p[o + 11], p[o + 12] * (1 - k) * Math.min(1, k * 8));
    }
  }
  /** one puff for this frame only: a ball of radius `r` */
  put(x: number, y: number, z: number, r: number, cr: number, cg: number, cb: number, alpha: number): void {
    if (this.w >= this.max) return;
    const i = this.w++, e = this.m.elements;
    this.m.identity(); e[0] = e[5] = e[10] = r; e[12] = x; e[13] = y; e[14] = z;
    this.mesh.setMatrixAt(i, this.m);
    this.look.setXYZW(i, cr, cg, cb, alpha);
  }
  /**
   * A cloud of smoke that stands at `at`, `r` across the ground: `n` puffs, the outer ones on its rim so that where it
   * ends is seen, rolling about its middle. `age` since it burst, `left` until it is gone (s).
   */
  cloud(at: V3, r: number, time: number, age: number, left: number, n = 14, seed = 0): void {
    const come = Math.min(1, age / 0.5), go = Math.min(1, left / 0.9), grown = 0.45 + 0.55 * (1 - (1 - come) ** 2);
    for (let j = 0; j < n; j++) {
      const h = fractOf(Math.sin((j + 1) * 12.9898 + seed * 78.233) * 43758.5453), rimmed = j % 3 !== 0;
      const ang = j * 2.39996 + seed + time * (j % 2 ? 0.22 : -0.16) * (rimmed ? 1 : 1.8), rad = r * grown * (rimmed ? 0.66 + 0.1 * h : 0.28 * h);
      const size = r * grown * (rimmed ? 0.36 + 0.1 * Math.sin(time * 0.9 + j) : 0.5 + 0.08 * Math.sin(time * 0.7 + j));
      const y = at.y + size * (rimmed ? 0.62 : 0.9) + (rimmed ? 0 : r * 0.14) + Math.sin(time * 0.6 + j * 1.7) * 0.06 * r;
      const c = rimmed ? SOOT : INK;
      this.put(at.x + Math.sin(ang) * rad, y, at.z + Math.cos(ang) * rad, size, c[0], c[1], c[2], (rimmed ? 0.62 : 0.78) * come * go);
    }
  }
  /** the frame ends */
  end(): void {
    if (!this.w) this.put(0, -1e4, 0, 0, 0, 0, 0, 0);
    this.mesh.count = this.w;
    this.mesh.instanceMatrix.needsUpdate = true; this.look.needsUpdate = true;
  }
}
const fractOf = (v: number): number => v - Math.floor(v);

// --------------------------------------------------------------------------------------------------------- a level
const LEAVES = 30, GROWN = 2.1;

/** the seal's face: a square of cinnabar ink with the word 'rise' cut in it, worn where the stone was rough */
function sealFace(): THREE.CanvasTexture {
  const c = document.createElement('canvas'), g = c.getContext('2d') as CanvasRenderingContext2D | null, S = 256;
  c.width = c.height = S;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const draw = (): void => {
    if (!g || !g.clearRect) return;
    g.clearRect(0, 0, S, S);
    g.fillStyle = '#c0220f';
    g.beginPath(); (g.roundRect ? g.roundRect(10, 10, S - 20, S - 20, 20) : g.rect(10, 10, S - 20, S - 20)); g.fill();
    g.globalCompositeOperation = 'destination-out';
    g.beginPath(); (g.roundRect ? g.roundRect(26, 26, S - 52, S - 52, 10) : g.rect(26, 26, S - 52, S - 52)); g.fill();
    g.globalCompositeOperation = 'source-over';
    g.fillStyle = '#c0220f'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '700 176px "Nine Dragon Kai", "Nine Dragon Song", serif';
    g.fillText('升', S / 2, S / 2 + 8);
    // (where the ink did not take)
    g.globalCompositeOperation = 'destination-out';
    let a = 7;
    const rnd = (): number => { a = (a * 16807) % 2147483647; return a / 2147483647; };
    for (let i = 0; i < 260; i++) { g.globalAlpha = 0.25 + rnd() * 0.6; g.beginPath(); g.arc(rnd() * S, rnd() * S, 0.6 + rnd() * 2.6, 0, 6.283); g.fill(); }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    t.needsUpdate = true;
  };
  draw();
  // (the brush-written face of the signs, once it has this word)
  const fonts = (document as Document).fonts as FontFaceSet | undefined;
  if (fonts?.load) void fonts.load('700 176px "Nine Dragon Kai"', '升').then(draw, () => undefined);
  return t;
}

/**
 * A level: a seal is pressed on the paving under the Courier, in cinnabar, the word 升 in it; a thin ring of gold runs
 * out over the stone; and gold paper goes up round them, turning, and is gone over their head.
 */
export class LevelSeal {
  readonly group = new THREE.Group();
  private readonly seal: THREE.Mesh;
  private readonly ring: THREE.Mesh;
  private readonly leaves: THREE.InstancedMesh;
  private readonly m = new THREE.Matrix4();
  private readonly q = new THREE.Quaternion();
  private readonly e = new THREE.Euler();
  private readonly v = new THREE.Vector3();
  private readonly sc = new THREE.Vector3();
  private t = Infinity;

  constructor() {
    const flat = { transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false } as const;
    this.seal = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicNodeMaterial({ ...flat, map: sealFace(), opacity: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    this.ring = new THREE.Mesh(new THREE.RingGeometry(0.965, 1, 72).rotateX(-Math.PI / 2), new THREE.MeshBasicNodeMaterial({ ...flat, color: new THREE.Color(2.2, 1.5, 0.5), opacity: 0 }));
    this.leaves = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicNodeMaterial({ color: new THREE.Color(1.5, 1.02, 0.28), side: THREE.DoubleSide, fog: false }), LEAVES);
    this.leaves.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.seal.renderOrder = 3; this.ring.renderOrder = 4;
    for (const o of [this.seal, this.ring, this.leaves]) o.frustumCulled = false;
    this.group.add(this.seal, this.ring, this.leaves);
    this.draw(0, { x: 0, y: -1e4, z: 0 });
  }

  burst(): void { this.t = 0; }

  /** `yaw`: the lens's, so that the word stands upright in the picture */
  draw(dt: number, at: V3, yaw = 0): void {
    const on = (this.t += dt) < GROWN, { seal, ring, leaves, m, q, e, v, sc } = this, t = on ? this.t : GROWN;
    this.group.visible = on;
    // the seal comes down, sits, and goes
    const press = Math.min(1, t / 0.12), size = 2.3 * (1.3 - 0.3 * press);
    seal.position.set(at.x, at.y + 0.04, at.z); seal.rotation.y = yaw; seal.scale.set(size, 1, size);
    (seal.material as THREE.Material).opacity = on ? press * Math.min(1, (GROWN - t) / 0.7) * 0.92 : 0;
    const out = 1 - (1 - Math.min(1, t / 1.1)) ** 3;
    ring.position.set(at.x, at.y + 0.06, at.z); ring.scale.setScalar(1.3 + out * 5.2);
    (ring.material as THREE.Material).opacity = on ? 0.9 * (1 - Math.min(1, t / 1.1)) ** 1.5 : 0;
    for (let i = 0; i < LEAVES; i++) {
      const h = fractOf(Math.sin((i + 1) * 12.9898) * 43758.5453), g = fractOf(Math.sin((i + 1) * 78.233) * 12543.123);
      // each one leaves the ground a little after the last, and turns about the Courier as it climbs
      const own = Math.max(0, t - h * 0.5), up = own * (1.25 + g * 0.9) - own * own * 0.22, ang = i * 2.39996 + own * (1.6 + g), rad = 0.55 + 0.5 * g + own * 0.22;
      const s = on && own > 0 ? 0.085 * Math.min(1, own * 8) * Math.min(1, (GROWN - t) / 0.4) : 0;
      q.setFromEuler(e.set(own * (4 + h * 5), ang + own * 3, own * (3 + g * 4)));
      leaves.setMatrixAt(i, m.compose(v.set(at.x + Math.sin(ang) * rad, at.y + 0.1 + up, at.z + Math.cos(ang) * rad), q, sc.set(s, s * 0.72, s)));
    }
    leaves.instanceMatrix.needsUpdate = true;
  }
}

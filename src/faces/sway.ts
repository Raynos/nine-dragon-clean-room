// Long hair hangs from the head on a few chains of bones. Each chain falls, lags behind a turn, keeps its length, and
// slides over the shoulders instead of through them. What it slides over is read off the clothes themselves.
import * as THREE from 'three/webgpu';
import { halfFloats } from '../render/half-floats';

/** the height of the clothes under the hair, on a grid seen from above (m, in the body's own space) */
export class Ground {
  readonly high: Float32Array;
  constructor(readonly x0: number, readonly z0: number, readonly wide: number, readonly deep: number, readonly cell = .005) { this.high = new Float32Array(wide * deep).fill(-9); }
  /** the same field of a back, seen from behind: a plait hangs down it, and would only pile up on what is seen from above */
  static behind(meshes: THREE.Mesh[], cell = .005): Ground { return Ground.turned(meshes, cell, BEHIND); }
  /** and of a chest, for a braid that comes forward over the shoulder */
  static before(meshes: THREE.Mesh[], cell = .005): Ground { return Ground.turned(meshes, cell, CHEST); }
  private static turned(meshes: THREE.Mesh[], cell: number, way: THREE.Matrix4): Ground {
    const g = Ground.field(meshes, cell, 2, way); g.way = way; g.home = way.clone().invert(); return g;
  }
  private way: THREE.Matrix4 | null = null; private home: THREE.Matrix4 | null = null;
  /** as `lift`, for a field made by `behind` or `before` */
  push(p: THREE.Vector3, radius: number): boolean { p.applyMatrix4(this.way!); const hit = this.lift(p, radius); p.applyMatrix4(this.home!); return hit; }
  /** `meshes` stand in the space of the body; `past`: how many cells further than its edge the cloth is carried */
  static under(meshes: THREE.Mesh[], cell = .005, past = 2): Ground { return Ground.field(meshes, cell, past); }
  private static field(meshes: THREE.Mesh[], cell: number, past: number, way?: THREE.Matrix4): Ground {
    const g = new Ground(-.36, -.34, Math.ceil(.72 / cell), Math.ceil(.64 / cell), cell), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), C = cell;
    for (const m of meshes) {
      const index = m.geometry.index!; if (!index.count) continue;
      m.updateMatrix();
      let p = m.geometry.attributes.position;
      if (way) {
        // Keep both transforms at the precision of the sewn positions. A
        // second mesh, index and all its other attributes would be wasted.
        p = 'isInterleavedBufferAttribute' in p ? p.clone({}) : p.clone();
        p.applyMatrix4(m.matrix).applyMatrix4(way);
      }
      for (let i = 0; i < index.count; i += 3) {
        a.fromBufferAttribute(p, index.getX(i)); b.fromBufferAttribute(p, index.getX(i + 1)); c.fromBufferAttribute(p, index.getX(i + 2));
        if (!way) { a.applyMatrix4(m.matrix); b.applyMatrix4(m.matrix); c.applyMatrix4(m.matrix); }
        const area = (b.x - a.x) * (c.z - a.z) - (c.x - a.x) * (b.z - a.z); if (Math.abs(area) < 1e-12) continue;
        const left = Math.max(0, Math.ceil((Math.min(a.x, b.x, c.x) - g.x0) / C));
        const right = Math.min(g.wide - 1, Math.floor((Math.max(a.x, b.x, c.x) - g.x0) / C));
        const top = Math.max(0, Math.ceil((Math.min(a.z, b.z, c.z) - g.z0) / C));
        const bottom = Math.min(g.deep - 1, Math.floor((Math.max(a.z, b.z, c.z) - g.z0) / C));
        for (let k = top; k <= bottom; k++) for (let j = left; j <= right; j++) {
          const x = g.x0 + j * C, z = g.z0 + k * C, v = ((x - a.x) * (c.z - a.z) - (c.x - a.x) * (z - a.z)) / area, w = ((b.x - a.x) * (z - a.z) - (x - a.x) * (b.z - a.z)) / area;
          if (v < -1e-6 || w < -1e-6 || v + w > 1 + 1e-6) continue;
          const at = k * g.wide + j; g.high[at] = Math.max(g.high[at], a.y + (b.y - a.y) * v + (c.y - a.y) * w);
        }
      }
    }
    // carry the edge of the cloth a few cells further, so that no height is ever mixed with "nothing here"
    if (past <= 0) return g;
    const was = new Float32Array(g.high.length);
    for (let r = 0; r < past; r++) {
      was.set(g.high);
      for (let k = 1; k < g.deep - 1; k++) for (let j = 1; j < g.wide - 1; j++) {
        const at = k * g.wide + j; if (was[at] > -8) continue;
        g.high[at] = Math.max(was[at], was[at - 1], was[at + 1], was[at - g.wide], was[at + g.wide]);
      }
    }
    return g;
  }
  /** height at a place, or -9 where there is no cloth */
  at(x: number, z: number): number {
    const u = (x - this.x0) / this.cell, v = (z - this.z0) / this.cell, i = Math.floor(u), k = Math.floor(v);
    if (i < 0 || k < 0 || i >= this.wide - 1 || k >= this.deep - 1) return -9;
    const o = k * this.wide + i, h = this.high, a = h[o], b = h[o + 1], c = h[o + this.wide], d = h[o + this.wide + 1], fu = u - i, fv = v - k;
    if (Math.min(a, b, c, d) < -8) return Math.max(a, b, c, d) < -8 ? -9 : Math.max(a, b, c, d);
    return (a * (1 - fu) + b * fu) * (1 - fv) + (c * (1 - fu) + d * fu) * fv;
  }
  /** the last word, for each point of hair by itself: never under the cloth. The page does this on the graphics card (hair.ts) */
  static readonly CLEAR = .0025;
  over(p: THREE.Vector3): void { p.y = Math.max(p.y, this.at(p.x, p.z) + Ground.CLEAR); }
  /** the same heights as a picture */
  picture(): THREE.DataTexture {
    const t = new THREE.DataTexture(halfFloats(this.high), this.wide, this.deep, THREE.RedFormat, THREE.HalfFloatType);
    t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
  }
  /** move a ball out of the cloth, along the slope; true when it touched */
  lift(p: THREE.Vector3, radius: number): boolean {
    const h = this.at(p.x, p.z), e = .008; if (h < -8 || p.y > h + radius * 1.6) return false;
    const side = (x: number, z: number): number => { const q = this.at(x, z); return q < -8 ? h : q; };
    const nx = side(p.x - e, p.z) - side(p.x + e, p.z), nz = side(p.x, p.z - e) - side(p.x, p.z + e), l = Math.hypot(nx, 2 * e, nz), ny = 2 * e / l, in_ = radius - (p.y - h) * ny;
    if (in_ <= 0) return false;
    p.x += nx / l * in_; p.y += ny * in_; p.z += nz / l * in_; return true;
  }
}

/** one chain as it hangs at rest: places in the head's own space (m), and how thick the hair round each is */
export interface Chain {
  rest: THREE.Vector3[];
  fat: number[];
  /** Maximum travel of each cross section relative to the head, in metres. */
  swing?: number[];
  /** the first joint that lies on the chest, of a braid that comes forward over the shoulder */
  front?: number;
}

/** what lies behind becomes up, and up becomes forward, moved so that a back lies on the grid */
const BEHIND = new THREE.Matrix4().set(1, 0, 0, 0, 0, 0, -1, 0, 0, 1, 0, .30, 0, 0, 0, 1);
/** the same for a chest: what lies in front becomes up */
const CHEST = new THREE.Matrix4().set(1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, -.40, 0, 0, 0, 1);
const G = new THREE.Vector3(0, -9.81, 0), STEP = 1 / 120;

export class Sway {
  private readonly now: THREE.Vector3[][];
  private readonly was: THREE.Vector3[][];
  private left = 0;
  private readonly head = new THREE.Matrix4();
  private readonly q = new THREE.Quaternion();
  /** the way things fall, in the space the hair swings in */
  readonly down = G.clone();
  /** the chains that hang down the back */
  private readonly plait: boolean[];
  constructor(readonly chains: Chain[], readonly ground: Ground | null, readonly back: Ground | null = null, readonly chest: Ground | null = null) {
    this.plait = chains.map((c) => { const tip = c.rest[c.rest.length - 1]; return !!back && Math.abs(tip.x) < .04 && tip.z < -.15; });
    this.now = chains.map((c) => c.rest.map((p) => p.clone())); this.was = chains.map((c) => c.rest.map((p) => p.clone()));
  }
  /** where the joints of every chain are, in the body's space */
  places(): readonly (readonly THREE.Vector3[])[] { return this.now; }
  /** let everything hang still where the head now is */
  settle(head: THREE.Matrix4): void {
    this.chains.forEach((c, k) => c.rest.forEach((p, i) => { this.now[k][i].copy(p).applyMatrix4(head); this.was[k][i].copy(this.now[k][i]); }));
    for (let i = 0; i < 180; i++) this.one(head, .80);
  }
  /** `head`: from the head's space to the body's */
  step(head: THREE.Matrix4, dt: number): void {
    this.left = Math.min(this.left + dt, .1);
    while (this.left >= STEP) { this.left -= STEP; this.one(head, .955); }
  }
  private one(head: THREE.Matrix4, keep: number): void {
    const want = new THREE.Vector3(), d = new THREE.Vector3();
    this.chains.forEach((c, k) => {
      const now = this.now[k], was = this.was[k], n = now.length, nape = !!this.back && c.front !== undefined && c.rest[0].z < -.09; // (a braid that comes forward from the nape goes round the collar first)
      now[0].copy(c.rest[0]).applyMatrix4(head); was[0].copy(now[0]);
      for (let i = 1; i < n; i++) {
        d.copy(now[i]).sub(was[i]).multiplyScalar(keep); was[i].copy(now[i]);
        now[i].add(d).addScaledVector(this.down, STEP * STEP * .35);
        // wet hair holds the way it was laid, strongly near the head and hardly at the tip
        want.copy(c.rest[i]).applyMatrix4(head); now[i].lerp(want, .16 * (1 - i / n) ** 2.2 + .0015);
      }
      for (let r = 0; r < 5; r++) for (let i = 1; i < n; i++) {
        const long = c.rest[i].distanceTo(c.rest[i - 1]);
        now[i].sub(now[i - 1]).setLength(long).add(now[i - 1]);
        if (this.chest && c.front !== undefined && i >= c.front ? this.chest.push(now[i], c.fat[i]) : this.plait[k] ? this.back!.push(now[i], c.fat[i]) : (nape && i < 3 && this.back!.push(now[i], c.fat[i])) || this.ground?.lift(now[i], c.fat[i])) was[i].lerp(now[i], .12); // it drags on the cloth
      }
    });
  }
  /** one matrix for each joint: from where the hair was laid (the head's space) to where it is (the body's) */
  bones(head: THREE.Matrix4, to: THREE.Matrix4[]): void {
    let o = 0; const a = new THREE.Vector3(), b = new THREE.Vector3(), turn = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1);
    this.head.copy(head); this.q.setFromRotationMatrix(head);
    this.chains.forEach((c, k) => {
      const now = this.now[k], n = now.length;
      for (let i = 0; i < n; i++) {
        if (c.swing) {
          // Move the whole cross section together. Rotating it around the joint
          // could swing the inner edge through the cheek even if the joint clears.
          a.copy(c.rest[i]).applyMatrix4(head);
          b.copy(now[i]).sub(a).clampLength(0, c.swing[i]);
          to[o++].copy(head).setPosition(a.setFromMatrixPosition(head).add(b));
          continue;
        }
        const u = Math.max(i - 1, 0), v = Math.min(i + 1, n - 1);
        a.copy(c.rest[v]).sub(c.rest[u]).applyQuaternion(this.q).normalize(); b.copy(now[v]).sub(now[u]).normalize();
        turn.setFromUnitVectors(a, b).multiply(this.q);
        a.copy(c.rest[i]).applyQuaternion(turn); to[o++].compose(b.copy(now[i]).sub(a), turn, one);
      }
    });
  }
}

// What flies when something of wood breaks: splinters, whatever lay on it, and dust. For a stall (M1, wreck.ts).
//
//   const s = new Smash(); scene.add(s.group);
//   s.wood({ x, y, z }, { x: dx, z: dz }, 1.2, .5);   // the middle of it on the floor, the way it went, half its length and depth; `yaw` turns it
//   s.draw(dt);                                       // once a picture
//
// Whatever has come to rest stays there: a market after a fight is a floor full of oranges.
// Three draws, and two more for the shadows; the script does nothing once all of them lie. (Its time is not measured yet.)
import * as THREE from 'three/webgpu';
import type { Vec } from '../core/hook';
import { Rng } from '../core/rng';
import { Puffs } from '../look/fx';

interface Bit { p: THREE.Vector3; v: THREE.Vector3; q: THREE.Quaternion; w: THREE.Vector3; w0: number; s: THREE.Vector3; /** its half height when it lies */ lie: number; floor: number; col: THREE.Color; round: boolean; rest: boolean }
// (the planks and the fruit of the drawn market, look/kit/wreck.ts: linear, as they are there)
const rgb = (r: number, g: number, b: number): THREE.Color => new THREE.Color(r, g, b);
const WOODS = [rgb(0.07, 0.042, 0.024), rgb(0.1, 0.062, 0.036), rgb(0.045, 0.028, 0.017)], GOODS = [rgb(0.62, 0.2, 0.015), rgb(0.6, 0.36, 0.05), rgb(0.45, 0.03, 0.02), rgb(0.2, 0.26, 0.04)];
const FALL = 13, MOST = 200;

/** Fruit by itself. Greens: limes only. Fish: no fruit at all, more wood */
export type Sold = 'greens' | 'fish';

export class Smash {
  readonly group = new THREE.Group(); private readonly bits: Bit[] = []; private readonly rng = new Rng('smash'); private moving = false;
  private readonly meshes = [false, true].map((round) => {
    const mesh = new THREE.InstancedMesh(round ? new THREE.IcosahedronGeometry(1, 2) : new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardNodeMaterial({ roughness: round ? 0.55 : 0.85 }), MOST);
    mesh.setColorAt(0, WOODS[0]); mesh.count = 0; mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; this.group.add(mesh); return mesh;
  });
  private readonly puffs = new Puffs(90); private dusty = 0.2;
  private readonly m = new THREE.Matrix4(); private readonly turn = new THREE.Quaternion(); private readonly axis = new THREE.Vector3();
  /** (one of each lies far below, so that its shader is there before the first stall breaks) */
  constructor() { this.group.add(this.puffs.mesh); this.clear(); this.dust({ x: 0, y: -60, z: 0 }, 1); }
  /** nothing lies here any more */
  clear(): void { this.bits.length = 0; for (const mesh of this.meshes) { mesh.setMatrixAt(0, this.m.makeTranslation(0, -60, 0)); mesh.count = 1; mesh.instanceMatrix.needsUpdate = true; } }

  wood(at: Vec, way: { x: number; z: number }, hx: number, hz: number, yaw = 0, what?: Sold): void {
    const { rng } = this, c = Math.cos(yaw), s = Math.sin(yaw), sold = what === 'greens' ? [GOODS[3], GOODS[3]] : [GOODS[rng.int(0, GOODS.length - 1)], GOODS[rng.int(0, GOODS.length - 1)]]; // (two kinds to a stall)
    for (let i = 0; i < 24; i++) {
      const round = i > 11 && what !== 'fish', a = rng.range(-hx, hx), b = rng.range(-hz, hz), k = rng.range(0.6, 3.4), r = rng.range(0.032, 0.043);
      const size = round ? new THREE.Vector3(r, r, r) : new THREE.Vector3(rng.range(0.03, 0.09), rng.range(0.012, 0.028), rng.range(0.16, 0.62));
      const bit: Bit = {
        p: new THREE.Vector3(at.x + a * c + b * s, at.y + rng.range(0.6, 0.95), at.z - a * s + b * c), v: new THREE.Vector3(way.x * k + rng.range(-1.1, 1.1), rng.range(0.8, 3.6), way.z * k + rng.range(-1.1, 1.1)),
        q: new THREE.Quaternion().setFromAxisAngle(this.axis.set(0, 1, 0), rng.range(0, 6.28)), w: new THREE.Vector3(rng.range(-1, 1), rng.range(-1, 1), rng.range(-1, 1)).normalize(), w0: rng.range(4, 13), s: size, lie: round ? r : size.y / 2, floor: at.y, col: round ? sold[i % 2] : WOODS[i % 3], round, rest: false,
      };
      this.bits.push(bit);
    }
    this.puffs.dust(at, 9, 0.85, [0.34, 0.3, 0.25], 0.32, 1.9); this.dusty = 1; this.moving = true;
  }
  /** a cloth that comes down pushes the dust out under its edge */
  dust(at: Vec, n = 12): void { this.puffs.dust(at, n, 1, [0.34, 0.3, 0.25], 0.3, 2.6); this.dusty = 1; }

  draw(dt: number): void {
    if (this.dusty > 0) { this.dusty -= dt; this.puffs.begin(dt); this.puffs.end(); }
    if (!this.moving || dt <= 0) return; this.moving = false;
    const n = [0, 0];
    for (const b of this.bits) {
      if (!b.rest) {
        this.moving = true; b.v.y -= FALL * dt; b.p.addScaledVector(b.v, dt); b.q.premultiply(this.turn.setFromAxisAngle(b.w, b.w0 * dt));
        if (b.p.y < b.floor + b.lie && b.v.y < 0) {
          b.p.y = b.floor + b.lie; const hard = b.v.y < -1.2; b.v.y = hard ? -b.v.y * (b.round ? 0.42 : 0.22) : 0;
          // (what is round rolls on; a splinter lies flat and scrapes to a stop)
          const drag = b.round ? (hard ? 0.8 : Math.exp(-1.5 * dt)) : hard ? 0.45 : Math.exp(-9 * dt); b.v.x *= drag; b.v.z *= drag; const v = Math.hypot(b.v.x, b.v.z);
          if (b.round) { b.w0 = v / b.lie; if (v > 0.01) b.w.set(b.v.z / v, 0, -b.v.x / v); } else { const y = 2 * Math.atan2(b.q.y, b.q.w); b.q.setFromAxisAngle(this.axis.set(0, 1, 0), y); b.w.set(0, 1, 0); b.w0 = v * 2; }
          if (!hard && v < 0.06) b.rest = true;
        }
      }
      const i = b.round ? 1 : 0, mesh = this.meshes[i]; if (n[i] >= MOST) continue;
      mesh.setMatrixAt(n[i], this.m.compose(b.p, b.q, b.s)); mesh.setColorAt(n[i]++, b.col);
    }
    this.meshes.forEach((mesh, i) => { mesh.count = n[i]; mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor!.needsUpdate = true; });
  }
  stop(): void { this.group.removeFromParent(); for (const m of [...this.meshes, this.puffs.mesh]) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); m.dispose(); } }
}

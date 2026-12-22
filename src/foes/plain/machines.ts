// Plain bodies for the machines: the same four shapes, put together by hand. Company machines are pale grey with one amber
// band, so that they are never taken for people, and each has one large thing that no other has: a ring, wings, four legs, forks.
import * as THREE from 'three/webgpu';
import { clamp } from '../../core/rng';
import type { Doing } from './body';
import type { Pool, Shape } from './pool';

type V3 = readonly [number, number, number];
/** anything the crowd can draw */
export interface Figure { draw(d: Doing, dt: number, pool: Pool): void; readonly tip: THREE.Vector3; /** where fire shows through it, two ends to a slot */ readonly fire?: readonly THREE.Vector3[] }
const PALE = 0xb4bbbe, PLATE = 0x7d878d, DARK = 0x23282d, AMBER = 0xe0982e, GLASS = 0x57c4d8, RED = 0xff4a2a;
const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(), u = new THREE.Vector3(), w = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1);

abstract class Machine implements Figure {
  readonly tip = new THREE.Vector3();
  protected readonly root = new THREE.Matrix4();
  protected t = 0;
  protected step = 0;
  protected pool!: Pool;
  protected lie = 0;
  /** how far each blow is drawn back, 0 to 1, and through, 1 to 2, eased */
  protected u = 0;
  draw(d: Doing, dt: number, pool: Pool): void {
    this.pool = pool; this.t += dt; this.u = d.blow?.u ?? 0;
    this.lie += (d.lie - this.lie) * (1 - Math.exp(-dt * 8));
    this.step += Math.hypot(d.ahead, d.aside) * dt;
    this.pose(d, dt);
  }
  protected abstract pose(d: Doing, dt: number): void;
  protected frame(d: Doing, up: number, ahead: number, aside: number): THREE.Matrix4 {
    return this.root.compose(p.set(d.x, d.y + up, d.z), q.setFromEuler(e.set(ahead, d.facing, -aside, 'YXZ')), s.set(1, 1, 1));
  }
  protected put(shape: Shape, at: V3, size: V3, hue: number, turn: V3 = [0, 0, 0], on = this.root): void {
    m.compose(p.set(...at), q.setFromEuler(e.set(...turn)), s.set(...size)).premultiply(on);
    this.pool.add(shape, m, hue);
  }
  protected bar(a: V3, b: V3, thick: number, hue: number, shape: Shape = 'rod', on = this.root): void {
    u.set(...b).sub(w.set(...a));
    const l = u.length();
    m.compose(p.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), q.setFromUnitVectors(Z, u.normalize()), s.set(thick, thick, l)).premultiply(on);
    this.pool.add(shape, m, hue);
  }
}

class Watcher extends Machine {
  protected pose(d: Doing): void {
    const wild = this.lie > 0.1 || d.reel > 0.2 ? Math.sin(this.t * 23) * 0.4 : 0;
    this.frame(d, 0.28 + Math.sin(this.t * 1.7) * 0.05 * (1 - this.lie), clamp(d.ahead * 0.06, -0.4, 0.4) + wild, clamp(d.aside * 0.06, -0.4, 0.4) + this.lie * 0.9);
    // the ring, in eight pieces, with four fans in it
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, b = ((i + 1) / 8) * Math.PI * 2; this.bar([Math.cos(a) * 0.62, 0, Math.sin(a) * 0.62], [Math.cos(b) * 0.62, 0, Math.sin(b) * 0.62], 0.13, i % 4 === 1 ? AMBER : PALE); }
    for (let i = 0; i < 4; i++) { const a = (i / 4 + 0.125) * Math.PI * 2, x = Math.cos(a) * 0.34, z = Math.sin(a) * 0.34, r = this.t * 31 * (1 - this.lie); this.bar([0, 0, 0], [Math.cos(a) * 0.6, 0, Math.sin(a) * 0.6], 0.05, DARK); this.put('box', [x, 0.04, z], [0.4, 0.012, 0.05], DARK, [0, r + i, 0]); }
    this.put('ball', [0, -0.08, 0], [0.3, 0.26, 0.3], PLATE);
    this.put('ball', [0, -0.22, 0.07], [0.2, 0.2, 0.2], DARK); this.put('ball', [0, -0.27, 0.13], [0.12, 0.12, 0.12], GLASS);
    this.tip.set(0, -0.28, 0.12).applyMatrix4(this.root);
  }
}
class GunDrone extends Machine {
  protected pose(d: Doing): void {
    const wild = this.lie > 0.1 || d.reel > 0.2 ? Math.sin(this.t * 27) * 0.4 : 0;
    this.frame(d, 0.3 + Math.sin(this.t * 2.3) * 0.04 * (1 - this.lie), 0.2 + clamp(d.ahead * 0.06, -0.3, 0.5) + wild, clamp(d.aside * 0.09, -0.6, 0.6) + this.lie * 0.8);
    this.put('ball', [0, 0, 0.05], [0.3, 0.3, 1.2], PALE); this.put('box', [0, 0.2, -0.45], [0.04, 0.3, 0.26], AMBER, [-0.5, 0, 0]);
    for (const x of [-1, 1]) {
      this.put('box', [x * 0.45, 0.06, -0.08], [0.72, 0.045, 0.3], PLATE, [0, x * 0.35, x * 0.2]); this.put('rod', [x * 0.78, 0.14, -0.2], [0.34, 0.34, 0.1], DARK, [Math.PI / 2, 0, 0]);
      this.put('rod', [x * 0.34, -0.12, 0.28], [0.09, 0.09, 0.8], DARK); this.put('ball', [x * 0.34, -0.12, 0.68], [0.1, 0.1, 0.1], d.blow ? RED : DARK);
    }
    this.put('ball', [0, 0.02, 0.55], [0.17, 0.15, 0.2], GLASS);
    this.tip.set(0, -0.12, 0.7).applyMatrix4(this.root);
  }
}
class Hound extends Machine {
  protected pose(d: Doing): void {
    const pace = Math.hypot(d.ahead, d.aside), run = clamp(pace / 6, 0, 1), crouch = d.stance === 'crouch' ? 1 : 0, leap = d.stance === 'leap' || (this.u >= 1 && pace > 6) ? 1 : 0, ph = this.step * 2.3;
    this.frame(d, 0.62 - crouch * 0.2 + leap * 0.18 + Math.abs(Math.sin(ph)) * 0.06 * run - this.lie * 0.32, (crouch ? -0.16 : 0) + Math.sin(ph + 0.6) * 0.1 * run + leap * 0.08, d.reel * 0.3 + this.lie * 1.35);
    // the wedge in front, the bare middle, the haunches
    this.put('box', [0, 0.04, 0.44], [0.5, 0.36, 0.34], PLATE, [0.5, 0, 0]); this.put('box', [0, -0.06, 0.62], [0.42, 0.2, 0.22], PALE, [0.75, 0, 0]); this.put('box', [0, 0.06, 0.63], [0.34, 0.04, 0.05], RED, [0.6, 0, 0]);
    this.put('rod', [0, 0, 0], [0.24, 0.24, 0.72], DARK); this.put('box', [0, 0.13, -0.05], [0.12, 0.08, 0.6], AMBER); this.put('ball', [0, 0.02, -0.45], [0.42, 0.36, 0.42], PLATE);
    for (const [i, x, z] of [[0, -0.24, 0.36], [1, 0.24, 0.36], [2, -0.22, -0.46], [3, 0.22, -0.46]] as const) {
      const g = ph + (i === 0 || i === 3 ? 0 : Math.PI) + (z < 0 ? 0.5 : 0), back = z < 0 ? -1 : 1, sw = Math.sin(g) * 0.34 * run + leap * back * 0.42, up = Math.max(0, Math.cos(g)) * 0.2 * run + leap * 0.2, foot: V3 = [x * 1.15, -0.58 + crouch * 0.2 + up, z + sw], hip: V3 = [x, -0.02, z], knee: V3 = [x * 1.2, -0.26 + up * 0.4, z + sw * 0.5 - 0.24];
      this.bar(hip, knee, 0.13, PALE); this.bar(knee, foot, 0.085, DARK); this.put('box', foot, [0.11, 0.07, 0.16], DARK);
    }
    this.tip.set(0, 0, 0.75).applyMatrix4(this.root);
  }
}
class Loader extends Machine {
  /** the arms: 0 hanging, 1 over its head, -1 in the floor */
  private arms = 0;
  readonly fire = Array.from({ length: 6 }, () => new THREE.Vector3());
  protected pose(d: Doing, dt: number): void {
    const press = d.blow?.id === 'press', v = this.u, to = d.stance === 'stuck' ? -1 : press ? (v < 1 ? clamp(v * 1.5, 0, 1) : -1) : 0;
    this.arms += (to - this.arms) * (1 - Math.exp(-dt * (to < 0 ? 26 : 6)));
    const a = this.arms, turn = d.blow?.id === 'swing' ? (v < 1 ? -0.9 * clamp(v * 1.4, 0, 1) : -0.9 + clamp((v - 1) * 5, 0, 1) * (Math.PI * 2 + 0.9)) : 0, k = this.step * 1.9, sw = Math.sin(k);
    this.frame(d, Math.abs(Math.cos(k)) * 0.05 * clamp(Math.hypot(d.ahead, d.aside), 0, 1), this.lie * -0.5 - a * 0.05 * (a > 0 ? 1 : 0), sw * 0.03);
    for (const x of [-1, 1]) {
      const g = x * sw * 0.28, lift = Math.max(0, x * Math.cos(k)) * 0.12, foot: V3 = [x * 0.5, 0.14 + lift, g];
      this.bar([x * 0.4, 1.12, -0.05], [x * 0.52, 0.66, g * 0.5 + 0.2], 0.34, PLATE); this.bar([x * 0.52, 0.66, g * 0.5 + 0.2], foot, 0.28, DARK); this.put('box', [x * 0.5, 0.1 + lift, g + 0.06], [0.42, 0.2, 0.68], DARK);
    }
    this.put('box', [0, 1.12, -0.03], [0.95, 0.3, 0.5], DARK);
    const top = upper.multiplyMatrices(this.root, m2.makeRotationFromEuler(e.set((a < 0 ? 0.42 : -0.12 * a) + d.reel * -0.05, turn, 0, 'YXZ')).setPosition(0, 1.2, 0));
    this.put('box', [0, 0.62, 0.08], [1.5, 1.06, 0.82], PALE, [0, 0, 0], top); this.put('box', [0, 0.62, 0.5], [1.34, 0.9, 0.08], PLATE, [0, 0, 0], top); this.put('box', [0, 0.2, 0.55], [1.5, 0.14, 0.03], AMBER, [0, 0, 0], top);
    this.put('box', [0, 0.98, 0.55], [0.46, 0.1, 0.03], d.blow ? RED : GLASS, [0, 0, 0], top);
    // the engine, behind: a red grille, and the pipe
    this.put('box', [0, 0.55, -0.46], [0.86, 0.72, 0.34], DARK, [0, 0, 0], top); this.put('box', [0, 0.55, -0.62], [0.7, 0.56, 0.05], 0x5a1a10, [0, 0, 0], top); for (const y of [0.36, 0.55, 0.74]) this.put('box', [0, y, -0.69], [0.74, 0.05, 0.05], DARK, [0, 0, 0], top);
    // the fire behind the bars: three slots, end to end (whoever draws light draws it, crowd.ts)
    for (let i = 0; i < 3; i++) for (const k of [0, 1]) this.fire[i * 2 + k].set(k ? 0.34 : -0.34, [0.27, 0.455, 0.645][i], -0.66).applyMatrix4(top);
    this.bar([0.55, 0.6, -0.42], [0.55, 1.62, -0.5], 0.17, DARK, 'rod', top);
    for (const x of [-1, 1]) {
      const sh: V3 = [x * 0.92, 0.86, 0.05], el: V3 = a > 0 ? [x * 1.08, 0.5 + a * 0.75, 0.5 - a * 0.35] : [x * 1.02, 0.4 + a * 0.05, 0.42 + a * -0.3], hand: V3 = a > 0 ? [x * 0.72, 0.02 + a * 1.75, 0.86 - a * 0.75] : [x * 0.62, 0.02 + a * 0.55, 0.86 + a * -0.55], far = a > 0 ? 1 - a * 0.7 : 1, tip: V3 = [hand[0], hand[1] + (a > 0 ? a * 0.75 : a * 0.35), hand[2] + 1.05 * far];
      this.put('ball', sh, [0.5, 0.5, 0.5], PLATE, [0, 0, 0], top); this.bar(sh, el, 0.3, PALE, 'rod', top); this.bar(el, hand, 0.26, DARK, 'rod', top); this.bar(hand, tip, 0.13, AMBER, 'box', top);
    }
    this.tip.set(0, 0.2, 1.9).applyMatrix4(top);
  }
}
const upper = new THREE.Matrix4(), m2 = new THREE.Matrix4();
export const MACHINES: Readonly<Record<string, new () => Figure>> = { watcher: Watcher, gundrone: GunDrone, hound: Hound, loader: Loader };

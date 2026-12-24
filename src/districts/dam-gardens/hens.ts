// The hens of the dam gardens: each goes a few steps, scratches, pecks, and looks up. One draw for all of them, laid out anew only while he is near.
import * as THREE from 'three/webgpu';
import { RUNS, Y } from './where';

const MANY = 15, HENS: readonly (readonly [run: 0 | 1, x: number, z: number, tint: number])[] = Array.from({ length: MANY }, (_, i) => [i < 6 ? 0 : 1, (i * 37 % 17) / 17, (i * 53 % 19) / 19, [0xb5602a, 0xe9e2d2, 0x5a3420, 0xc98a4a, 0x2e2a2c][i % 5]!] as const);
/** a hen in one piece, looking along +z, its foot at 0: body, breast, tail, neck, head, comb, beak, legs. The tint is the hen's own; comb, beak and legs keep theirs */
export function hen(): THREE.BufferGeometry {
  const p: number[] = [], n: number[] = [], c: number[] = [], add = (g: THREE.BufferGeometry, at: readonly [number, number, number], size: readonly [number, number, number], lean: number, tint: readonly [number, number, number]): void => {
    const q = (g.index ? g.toNonIndexed() : g).applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), lean), new THREE.Vector3(...size))), a = q.getAttribute('position'), b = q.getAttribute('normal');
    for (let i = 0; i < a.count; i++) { p.push(a.getX(i), a.getY(i), a.getZ(i)); n.push(b.getX(i), b.getY(i), b.getZ(i)); c.push(...tint); }
  }, round = (): THREE.BufferGeometry => new THREE.SphereGeometry(1, 9, 7), W = [1, 1, 1] as const, RED = [2.2, .12, .08] as const, HORN = [1.5, .95, .25] as const;
  add(round(), [0, .2, -.01], [.085, .09, .135], -.12, W); add(round(), [0, .225, .075], [.065, .075, .07], .2, W); add(new THREE.ConeGeometry(1, 1, 6), [0, .285, -.15], [.028, .17, .065], -.95, [.75, .75, .75]);
  add(new THREE.CylinderGeometry(.6, 1, 1, 7), [0, .3, .115], [.04, .12, .042], .35, W); add(round(), [0, .372, .142], [.034, .036, .04], 0, W); add(new THREE.BoxGeometry(1, 1, 1), [0, .415, .142], [.01, .034, .05], 0, RED); add(new THREE.ConeGeometry(1, 1, 5), [0, .368, .19], [.012, .035, .012], 1.57, HORN); add(new THREE.BoxGeometry(1, 1, 1), [0, .34, .168], [.014, .03, .01], 0, RED);
  for (const x of [-.035, .035]) add(new THREE.CylinderGeometry(1, 1, 1, 4), [x, .06, 0], [.007, .12, .007], 0, HORN);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g;
}
export class Hens {
  readonly mesh: THREE.InstancedMesh; private t = 0; private readonly m = new THREE.Matrix4(); private readonly p = new THREE.Vector3(); private readonly q = new THREE.Quaternion(); private readonly e = new THREE.Euler(0, 0, 0, 'YXZ'); private readonly one = new THREE.Vector3(1, 1, 1);
  constructor() {
    this.mesh = new THREE.InstancedMesh(hen(), new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: .8 }), MANY); this.mesh.name = 'hens of the dam gardens'; this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false;
    HENS.forEach(([, , , tint], i) => this.mesh.setColorAt(i, new THREE.Color(tint))); this.lay();
  }
  /** where hen `i` is at the end of its n-th walk: anywhere in its run, a good step from the fence and from the coops */
  private goes(i: number, n: number): readonly [number, number] { const [run, x, z] = HENS[i]!, r = RUNS[run], f = (v: number): number => v - Math.floor(v), [z0, z1] = run ? [r.z0 + 1.9 - 1.4, r.z1 - 2] : [r.z0 + .5, r.z1 - 3]; return [r.x0 + .5 + f(x + n * .381966) * (r.x1 - r.x0 - 1), z0 + f(z + n * .27) * (z1 - z0)]; }
  private lay(): void {
    HENS.forEach((_, i) => {
      const every = 5.5 + i % 4 * 1.3, t = this.t / every + i * .37, n = Math.floor(t), s = (t - n) * every, [ax, az] = this.goes(i, n), [bx, bz] = this.goes(i, n + 1), long = Math.hypot(bx - ax, bz - az), secs = Math.min(every * .6, long / .75), k = Math.min(1, s / secs), walks = k < 1;
      const pecks = !walks && Math.sin((s - secs) * 1.9 + i) > -.2, nod = walks ? Math.sin(s * 14) * .05 : pecks ? .55 + .35 * Math.max(0, Math.sin(s * 9 + i)) : 0;
      this.e.set(nod, Math.atan2(bx - ax, bz - az) + (walks ? 0 : Math.sin(s * .8 + i) * .5 * Math.min(1, s - secs)), walks ? Math.sin(s * 14) * .06 : 0); this.p.set(ax + (bx - ax) * k, Y - (pecks ? .012 : 0), az + (bz - az) * k); this.mesh.setMatrixAt(i, this.m.compose(this.p, this.q.setFromEuler(this.e), this.one));
    }); this.mesh.instanceMatrix.needsUpdate = true;
  }
  draw(dt: number, eye: { x: number; z: number }): void { if (Math.hypot(eye.x - 105, eye.z + 222) > 70) return; this.t += dt; this.lay(); }
}

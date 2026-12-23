// The lamps in the wet paving: a film over a floor that gives back the nearest lamps and signs where the eye would see them in water, drawn out toward
// him as a wet stone does it, whole in the puddles and faint between them. One draw. Nothing is mirrored but light: no house and no person.
import * as THREE from 'three/webgpu';
import { Loop, uniformArray } from 'three/tsl';
import type { Lamp } from '../../look/parts/shape';
import { bakeNoise } from '../../look/noise';
import { cameraPosition, clamp, dot, exp, float, Fn, length, normalize, positionWorld, smoothstep, texture, vec2, vec3 } from '../../look/tsl';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
/** how many lamps it knows at a time, and how long their light is followed over the ground (m) */
const MOST = { desk: 20, phone: 8 } as const, FAR = 34;
export class Shine {
  readonly mesh = new THREE.Group(); private readonly m: THREE.Material; private readonly at: THREE.Vector4[]; private readonly tint: THREE.Vector4[]; private wait = 0; private readonly noise = bakeNoise();
  /** `floor`: its tiles, as `cut` gives them (src/zone/city/shapes.ts): one draw each */
  constructor(private readonly floor: readonly THREE.BufferGeometry[], private readonly lamps: readonly Lamp[], phone: boolean) {
    const most = phone ? MOST.phone : MOST.desk; this.at = Array.from({ length: most }, () => new THREE.Vector4(0, -999, 0, 0)); this.tint = Array.from({ length: most }, () => new THREE.Vector4());
    const A: N = uniformArray(this.at), T: N = uniformArray(this.tint), m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
    m.colorNode = Fn(() => {
      const P: N = positionWorld, to: N = P.sub(cameraPosition), far: N = length(to), V: N = to.div(far), n1: N = texture(this.noise, P.xz.mul(0.071)), n2: N = texture(this.noise, P.xz.mul(0.53)), n3: N = texture(this.noise, P.xz.mul(2.3));
      // where water stands, and how the film between shakes the picture
      const pool: N = smoothstep(0.43, 0.56, n1.r.mul(0.8).add(n2.r.mul(0.2))), rough: N = float(1).sub(pool), shake: N = vec2(n3.r, n3.g).sub(0.5).mul(rough.mul(0.16).add(0.012));
      const R: N = normalize(vec3(V.x.add(shake.x), V.y.negate(), V.z.add(shake.y))), flat: N = normalize(R.xz), sum: N = vec3(0).toVar();
      Loop(most, ({ i }: { i: N }) => {
        const s: N = A.element(i), c: N = T.element(i), L: N = s.xyz.sub(P), d: N = length(L).max(0.3), l: N = L.div(d), side: N = float(1).sub(dot(flat, normalize(l.xz))), up: N = R.y.sub(l.y), size: N = s.w.div(d);
        // narrow across, long toward him
        sum.addAssign(c.xyz.mul(exp(side.div(size.mul(size).mul(0.5).add(rough.mul(0.004)).add(0.0004)).negate())).mul(exp(up.mul(up).div(size.mul(size).add(rough.mul(0.05)).add(0.004)).negate())).mul(clamp(float(1).sub(d.div(FAR)), 0, 1)));
      });
      const graze: N = float(1).sub(V.y.abs()).pow(4).mul(0.9).add(0.1);
      return sum.mul(graze).mul(pool.mul(1.25).add(0.4)).mul(float(1).sub(smoothstep(40, 60, far)));
    })();
    this.m = m; for (const g of floor) { const t = new THREE.Mesh(g, m); t.name = 'Shine'; t.renderOrder = 2; this.mesh.add(t); } this.mesh.position.y = 0.004; this.near(new THREE.Vector3());
  }
  /** the nearest lamps, chosen anew a few times a second */
  draw(dt: number, eye: THREE.Vector3): void { this.wait -= dt; if (this.wait > 0) return; this.wait = 0.25; this.near(eye); }
  private near(eye: THREE.Vector3): void {
    const d = (l: Lamp): number => (l.at[0] - eye.x) ** 2 + (l.at[1] - eye.y) ** 2 + (l.at[2] - eye.z) ** 2, all = this.lamps.filter((l) => l.at[1] < 262).sort((a, b) => d(a) - d(b));
    for (const [i, a] of this.at.entries()) { const l = all[i], t = this.tint[i]!; if (!l) { a.set(0, -999, 0, 0); t.set(0, 0, 0, 0); continue; } const k = Math.min(1.6, l.power / 26); a.set(l.at[0], l.at[1], l.at[2], l.kind === 'lamp' ? 0.2 : 0.5); t.set(l.colour[0] * k, l.colour[1] * k, l.colour[2] * k, 0); }
  }
  end(): void { for (const g of this.floor) g.dispose(); this.m.dispose(); this.noise.dispose(); }
}

import * as THREE from 'three/webgpu';
import type { CanopyRim } from './canopy-rim';
import type { Rain } from './rain';
import { DROPS, Runoff, type Hit } from './runoff';
import { smooth } from '../../core/rng';
import { attribute, smoothstep, uv } from '../tsl';

const STRIDE = 12;

/** Short streaks along the relative motion of each drop. The same
 * irradiance and temporal rejection as the rain around the player. */
export class CanopySpray extends Runoff {
  private readonly data = new THREE.InstancedInterleavedBuffer(new Float32Array(DROPS * STRIDE), STRIDE, 1);
  private readonly geo = new THREE.InstancedBufferGeometry();
  readonly mesh = new THREE.Mesh(this.geo, new THREE.MeshBasicNodeMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false,
  }));
  private readonly ray = new THREE.Vector3();
  private readonly along = new THREE.Vector3();
  private readonly side = new THREE.Vector3();
  private warm = 4;
  hit?: Hit;

  constructor(rain: Pick<Rain, 'beads'>) {
    super();
    const { geo: g, mesh } = this;
    const m = mesh.material;
    this.data.setUsage(THREE.DynamicDrawUsage);
    for (const [i, name] of ['iBead', 'iSide', 'iFall'].entries())
      g.setAttribute(name, new THREE.InterleavedBufferAttribute(this.data, 4, i * 4));
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1,-1,0, 1,-1,0, 1,1,0, -1,1,0], 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute([0,0, 1,0, 1,1, 0,1], 2));
    g.setIndex([0,1,2, 0,2,3]); g.instanceCount = 1;
    mesh.frustumCulled = false;
    mesh.name = m.name = 'Rain • silk runoff';
    mesh.renderOrder = 2;
    m.forceSinglePass = true;
    const p = attribute('iBead', 'vec4'), across = attribute('iSide', 'vec4'), along = attribute('iFall', 'vec4');
    const q = uv().mul(2).sub(1);
    m.positionNode = p.xyz.add(across.xyz.mul(q.x)).add(along.xyz.mul(q.y));
    m.opacityNode = smoothstep(.01, 1, q.dot(q)).oneMinus().mul(p.w.toVarying());
    rain.beads(m, p.xyz, across.w);
  }

  draw(eye: THREE.Vector3, dt: number, rim: CanopyRim, rain: number, wind: THREE.Vector3): void {
    this.advance(dt, rim, rain, wind, this.hit);
    const { side, ray, along } = this, a = this.data.array;
    let n = 0;
    if (this.count) for (const d of this.drops) {
      if (d.age >= d.life) continue;
      ray.subVectors(eye, d.pos);
      const dist = ray.length();
      if (dist < .38 || dist > 16) continue;
      ray.multiplyScalar(1 / dist);
      along.copy(d.vel);
      if (d.tip < -1) along.sub(this.brim.velocity);
      else if (rim.radius) along.sub(rim.velocity);
      along.addScaledVector(ray, -ray.dot(along));
      const speed = along.length();
      if (speed < .01) along.set(0,1,0);
      else along.multiplyScalar(1/speed);
      const w = Math.max(d.width * 1.8, dist * .002);
      side.crossVectors(ray, along).normalize().multiplyScalar(w);
      along.multiplyScalar(w + Math.min(.076, speed * .009));
      const flash = Math.cos(36 * d.age + d.tip * 2 + ray.x * 3);
      const fade = smooth(d.life, .64 * d.life, d.age) * smooth(16, 8, dist);
      let i = n++ * STRIDE;
      a[i++] = d.pos.x; a[i++] = d.pos.y; a[i++] = d.pos.z; a[i++] = fade * 1.62 * d.width / w;
      a[i++] = side.x; a[i++] = side.y; a[i++] = side.z; a[i++] = 1.84 + 2.66 * flash**4;
      a[i++] = along.x; a[i++] = along.y; a[i++] = along.z; a[i] = 0;
    }
    this.geo.instanceCount = Math.max(n, this.warm > 0 ? 1 : 0);
    if (this.warm) this.warm--;
    this.mesh.visible = this.geo.instanceCount > 0;
    if (n) {
      this.data.clearUpdateRanges(); this.data.addUpdateRange(0, n*STRIDE);
      this.data.needsUpdate = true;
    }
  }

  dispose(): void { this.mesh.removeFromParent(); this.geo.dispose(); this.mesh.material.dispose(); }
}

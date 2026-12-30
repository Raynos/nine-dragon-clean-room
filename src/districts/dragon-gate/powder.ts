// Gunpowder smoke stays behind the moving stars. A single sheet of
// instanced, backlit wisps in world space, depth tested against the city.
import * as THREE from 'three/webgpu';
import type { Vec } from '../../core/hook';
import { smooth } from '../../core/rng';
import { bakeNoise } from '../../look/noise';
import { attribute, smoothstep, texture, uv, vec2 } from '../../look/tsl';
import { fall, type FireSky, type Flower } from './festival-sky';

const STRIDE = 16, THREAD = 18, COUNT = 6 * (1 + 22 + THREAD);

function ash(map: THREE.Texture) {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false });
  m.forceSinglePass = true;
  m.name = 'Burnt powder';
  const p = attribute('iCloud', 'vec4'), right = attribute('iRight', 'vec4'), up = attribute('iUp', 'vec4');
  const light = attribute('iGlow', 'vec4');
  const q = uv().mul(2).sub(1);
  m.positionNode = p.xyz.add(right.xyz.mul(q.x)).add(up.xyz.mul(q.y));
  const offset = vec2(right.w, up.w).toVarying(), t = light.w.toVarying();
  // Large rolls behind a frayed edge. The two frequencies advect at
  // slightly different speeds as each pocket expands.
  const coarse = texture(map, q.mul(.32).add(offset).sub(vec2(0, t.mul(.057))));
  const curl = texture(map, q.mul(.57).add(offset.yx).add(coarse.rg.mul(.076)).sub(vec2(t.mul(.046), 0)));
  const weight = coarse.g.mul(.52).add(coarse.r.mul(.24)).add(curl.r.mul(.24));
  const round = q.dot(q).add(weight.sub(.5).mul(1.08));
  const density = smoothstep(.17, .78, weight).mul(smoothstep(.02, .98, round).oneMinus());
  m.colorNode = light.xyz.toVarying().mul(curl.g.mul(.33).add(.84));
  m.opacityNode = density.mul(p.w.toVarying());
  return m;
}

export class Powder {
  private readonly map = bakeNoise();
  private readonly data = new THREE.InstancedInterleavedBuffer(new Float32Array(COUNT * STRIDE), STRIDE, 1);
  private readonly g = new THREE.InstancedBufferGeometry();
  readonly mesh = new THREE.Mesh(this.g, ash(this.map));
  private n = 0;
  constructor(private readonly sky: FireSky, private readonly phone: boolean) {
    this.data.setUsage(THREE.DynamicDrawUsage);
    for (const [i, name] of ['iCloud', 'iRight', 'iUp', 'iGlow'].entries())
      this.g.setAttribute(name, new THREE.InterleavedBufferAttribute(this.data, 4, i * 4));
    this.g.setAttribute('position', new THREE.Float32BufferAttribute([-1,-1,0, 1,-1,0, 1,1,0, -1,1,0], 3));
    this.g.setAttribute('uv', new THREE.Float32BufferAttribute([0,0, 1,0, 1,1, 0,1], 2));
    this.g.setIndex([0,1,2, 0,2,3]);
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    this.mesh.name = 'Dragon Gate, drifting powder';
    this.mesh.renderOrder = 1;
  }

  private wisp(eye: Vec, x: number, y: number, z: number, radius: number, a: number, seed: number, t: number) {
    const dx = eye.x - x, dy = eye.y - y, dz = eye.z - z, flat = Math.sqrt(dx*dx + dz*dz) || 1;
    const r = radius / flat, u = .84 * radius / Math.sqrt(flat*flat + dy*dy);
    const A = this.data.array;
    let i = this.n++ * STRIDE;
    A[i++] = x; A[i++] = y; A[i++] = z; A[i++] = a;
    A[i++] = dz*r; A[i++] = 0; A[i++] = -dx*r; A[i++] = seed;
    A[i++] = -dy*dx/flat*u; A[i++] = flat*u; A[i++] = -dy*dz/flat*u; A[i++] = seed * .618;
    let red = .14, green = .125, blue = .16;
    for (const b of this.sky.shells) {
      if (b.power < .001) continue;
      const d2 = (x-b.x)**2 + (y-b.y)**2 + (z-b.z)**2;
      const e = b.power * 6.1 / (1 + d2 * .017);
      red += (b.tint[0] + .16)*e; green += (b.tint[1] + .12)*e; blue += (b.tint[2] + .09)*e;
    }
    A[i++] = red; A[i++] = green; A[i++] = blue; A[i] = t;
  }

  private plume(eye: Vec, b: Flower) {
    const t = b.age;
    if (t <= -b.flight || t >= 4.8) return;
    const n = this.phone ? 12 : 22;
    if (t > 0) {
      const fade = (1 - smooth(.54, 4.8, t)) * smooth(0, .085, t);
      const radius = b.room * (1 - Math.exp(-4.7 * t));
      this.wisp(eye, b.x + .81*t, b.y + .94*t, b.z, .51 * radius + t, fade * .38, b.x, t);
      for (let j = 0; j < n; j++) {
        // Follow individual products of the burst with much more drag
        // and a slow thermal rise. Heavier fragments fall through them.
        const star = b.stars[j * 4];
        const age = t - star.start;
        if (age <= 0) continue;
        const d = fall(age, 2.27 + .47 * Math.sin(star.phase));
        const x = b.x + star.vx*d + .81*(age-d), y = b.y + star.vy*d + .63*(age-d), z = b.z + star.vz*d;
        const w = (.27 + .074 * Math.sin(star.phase * 2)) * radius + age * .79;
        this.wisp(eye, x, y, z, w, fade * (this.phone ? .29 : .21) * star.power, star.phase, age);
      }
    }
    // The lifting charge leaves a narrow, broken thread below the burst.
    const length = this.phone ? 12 : THREAD;
    for (let j = 0; j < length; j++) {
      const a = b.stars[j], u = (j + .5 + Math.sin(a.phase)*.28) / length, age = t + (1-u)*b.flight;
      if (age <= 0 || age > 2.85) continue;
      const y = b.foot.y + (b.y - b.foot.y) * u * (1.5 - .5*u);
      const drift = .81*age + .19*Math.sin(u*7) * (1-u) + .46 * age * Math.sin(u*18 + b.x);
      this.wisp(eye, b.x + drift, y + .53*age, b.z + (1-u)*2, (.61 + age*1.18)*(.52 + .48*a.power),
        .174 * a.power * (1 - smooth(0, 2.31, age)), a.phase, age);
    }
  }

  draw(eye: Vec, warm: boolean): void {
    this.n = 0;
    for (const b of this.sky.shells) this.plume(eye, b);
    if (warm && !this.n) this.wisp(eye, 1, 252, 115, 0, 0, 0, 0);
    this.mesh.visible = this.n > 0;
    this.g.instanceCount = this.n;
    if (this.n) {
      this.data.clearUpdateRanges();
      this.data.addUpdateRange(0, this.n * STRIDE);
      this.data.needsUpdate = true;
    }
  }
  dispose(): void { this.mesh.material.dispose(); this.g.dispose(); this.map.dispose(); }
}

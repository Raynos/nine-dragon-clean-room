// Ink from a sole, two capillary waves and the water thrown by the heel
// share one transparent draw. Quantities on the CPU are metres and seconds.
// The waves also bend reflections in the desktop water film.
import * as THREE from 'three/webgpu';
import type { Vec } from '../../core/hook';
import { abs, attribute, clamp, float, fract, fwidth, length, min, mix, sin, smoothstep, step, uv, vec2 } from '../tsl';
import { airborne, DryingSteps, front, MEMORY, waveStrength, type Impression, type Support } from './wet-steps';
import type { Ripples } from './reflections';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
const STRIDE = 16, COUNT = MEMORY + 90;
const wet = () => {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false });
  m.name = 'wet footfalls';
  const base: N = attribute('iPoint', 'vec4'), right: N = attribute('iAcross', 'vec4'),
    axis: N = attribute('iAlong', 'vec4'), light: N = attribute('iLight', 'vec4');
  const q = uv().mul(2).sub(1);
  m.positionNode = base.xyz.add(right.xyz.mul(q.x)).add(axis.xyz.mul(q.y));
  const kind = light.w.toVarying(), side = right.w.toVarying(), variation = axis.w.toVarying();
  // A narrower heel, the flex groove under the ball, and a medial cutout
  // on the corresponding side. Fade the tread at a distance.
  const v = q.y, u = q.x.mul(side);
  const toe = length(vec2(u.add(.08), v.sub(.42).mul(1.62))).mul(1.12);
  const heel = length(vec2(u.sub(.04).mul(1.26), v.add(.59).mul(2.44)));
  const instep = length(vec2(u.sub(.33).mul(1.92), v.add(.13).mul(2.18)));
  const width = clamp(fwidth(q).length(), .04, .44);
  const rim = smoothstep(float(.91).sub(width), float(1).add(width), min(min(toe, heel), instep)).oneMinus();
  const cut = fract(v.mul(6.3).sub(abs(u).mul(.73))).sub(.5).abs();
  const lug = mix(float(.71), smoothstep(.08, .19, cut).mul(.64).add(.36), smoothstep(.04, .12, width).oneMinus());
  const print = rim.mul(lug).mul(smoothstep(.02, .08, v.add(.255).abs()).mul(.7).add(.3));
  const r = length(q);
  // Only little facets along the crest catch a lamp. The broad moving
  // reflection comes from perturbing the water normal in the street pass.
  const broken = sin(q.x.mul(13).add(q.y.mul(4)).add(variation)).add(sin(q.y.mul(19).sub(variation)));
  const edge = abs(r.sub(.85).add(broken.mul(.011)));
  const wave = smoothstep(.013, .072, edge).oneMinus().mul(smoothstep(-1.25, 1.42, broken));
  const mist = smoothstep(.15, 1, r).oneMinus();
  m.opacityNode = base.w.toVarying().mul(mix(mix(print, wave, step(.5, kind)), mist, step(1.5, kind)));
  m.colorNode = light.xyz.toVarying();
  return m;
};

export class StepSpray extends DryingSteps {
  private readonly buffer = new THREE.InstancedInterleavedBuffer(new Float32Array(COUNT * STRIDE), STRIDE, 1);
  private readonly geo = new THREE.InstancedBufferGeometry();
  readonly mesh = new THREE.Mesh(this.geo, wet());
  private n = 0;
  private warm = 4;

  constructor(floor: Support, private readonly phone: boolean) {
    super(floor);
    const g = this.geo;
    this.buffer.setUsage(THREE.DynamicDrawUsage);
    for (const [i, name] of ['iPoint', 'iAcross', 'iAlong', 'iLight'].entries()) {
      g.setAttribute(name, new THREE.InterleavedBufferAttribute(this.buffer, 4, i * 4));
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1], 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
    g.setIndex([0, 2, 1, 0, 3, 2]); g.instanceCount = 1;
    this.mesh.frustumCulled = false; this.mesh.name = 'wet footfalls'; this.mesh.renderOrder = 2;
  }

  private put(x: number, y: number, z: number, alpha: number,
    rx: number, ry: number, rz: number, side: number, dx: number, dy: number, dz: number, variation: number,
    r: number, g: number, b: number, kind: number): void {
    if (this.n >= COUNT) return;
    let k = this.n++ * STRIDE;
    const a = this.buffer.array;
    a[k++] = x; a[k++] = y; a[k++] = z; a[k++] = alpha;
    a[k++] = rx; a[k++] = ry; a[k++] = rz; a[k++] = side;
    a[k++] = dx; a[k++] = dy; a[k++] = dz; a[k++] = variation;
    a[k++] = r; a[k++] = g; a[k++] = b; a[k++] = kind;
  }

  draw(eye: Vec, dt: number, ripples?: Ripples): void {
    this.n = 0;
    ripples?.reset();
    for (let i = this.marks.length - 1; i >= 0; i--) {
      const m = this.marks[i]!, { pos: { x, y, z }, age, cos, sin, life, water, splash } = m;
      if (Math.abs(y - eye.y) > 7 || (x - eye.x) ** 2 + (z - eye.z) ** 2 > 180 || eye.y < y) continue;
      // The decorative slate stands up to 23 mm above the physical floor.
      const floor = y + .026;
      const ink = water * (1 - age / life) ** 1.5 * (splash > 0 ? .37 : .53);
      if (ink > .03) this.put(x, floor, z, ink, cos * .062, 0, -sin * .062, m.side,
        sin * .153, 0, cos * .153, 1, .011, .015, .019, 0);
      if (age > .64 || splash === 0) continue;
      for (let j = 0; j <= (this.phone ? 0 : 1); j++) {
        const t = age - j * .092;
        if (t < 0) continue;
        const r = front(t), amount = waveStrength(m, t);
        if (!amount) continue;
        if (!j) ripples?.add(m.pos, r, amount);
        const size = r / .85;
        this.put(x, floor + .001, z, amount * (j ? .053 : .16),
          size, 0, 0, 1, 0, 0, size, m.seed * 6.28 + j * 1.72, .84, .8, .75, 1);
      }
      if (age < .47) this.drops(m, eye);
    }
    this.advance(dt);
    if (this.warm > 0) this.warm--;
    this.geo.instanceCount = Math.max(this.n, this.warm > 0 ? 1 : 0);
    this.mesh.visible = this.geo.instanceCount > 0;
    if (this.n) {
      this.buffer.clearUpdateRanges(); this.buffer.addUpdateRange(0, this.n * STRIDE);
      this.buffer.needsUpdate = true;
    }
  }

  private drops(m: Impression, eye: Vec): void {
    const { pos, splash, sin, cos, age: t, seed } = m;
    const n = Math.floor((this.phone ? 4 : 8) + splash * (this.phone ? 5 : 13));
    const dx = eye.x - pos.x, dz = eye.z - pos.z, l = Math.max(.1, Math.hypot(dx, dz));
    for (let j = 0; j < n; j++) {
      const u = (seed + .61803399 * j) % 1, v = (.3183 * j + seed * 7) % 1;
      const a = j * 2.39996 + seed * 6.28, vy = .48 + u * (splash * 1.57 + .23);
      const h = airborne(t, vy);
      if (!h) continue;
      const side = Math.sin(a) * (.054 + t * (.3 + v * splash * 1.13));
      const ahead = Math.cos(a) * (.114 + t * (.19 + u * splash)) - t * Math.min(.49, m.speed * .072);
      const w = .0031 + v * .0067, height = w + Math.abs(vy - 9.81 * t) * .008;
      const glint = .29 + u * (1.12 + .84 * (dx * side + dz * ahead) / (l * Math.hypot(side, ahead) || 1));
      this.put(pos.x + cos * side + sin * ahead, pos.y + .026 + h, pos.z - sin * side + cos * ahead,
        (.43 + .47 * v) * Math.min(1, h * 33), -dz / l * w, 0, dx / l * w, 1,
        0, height, 0, 1, glint, glint * .96, glint * .87, 2);
    }
  }

  dispose(): void { this.mesh.removeFromParent(); this.geo.dispose(); this.mesh.material.dispose(); }
}

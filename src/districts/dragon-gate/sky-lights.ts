// One additive sheet for all the light in the sky. Integrating each
// strand at a few ages keeps the burner, afterglow and glowing grains
// on the same arc. No full-screen pass and no draw between salutes.
import * as THREE from 'three/webgpu';
import type { Vec } from '../../core/hook';
import { smooth } from '../../core/rng';
import { attribute, exp, uv } from '../../look/tsl';
import { fall, FireSky, type Flower, G, heatAt, type Hear, split } from './festival-sky';
import { Powder } from './powder';

const STRIDE = 8;
const KNOTS = [0, .064, .192, .42, .7, 1];
// Pattern stars keep less than 84 ms of trail. Even at full speed the
// mid-span sag from gravity is under 6 mm with these two segments.
const SHORT = [0, .19, 1];
type Star = Flower['stars'][number];
type RGB = readonly [number, number, number];
const HOT: RGB = [1, .84, .54];
const light = () => {
  const m = new THREE.MeshBasicNodeMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
  });
  m.forceSinglePass = true;
  m.name = 'Trailing fire';
  const r2 = uv().dot(uv());
  m.colorNode = attribute('aHeat', 'vec3').toVarying();
  m.opacityNode = exp(r2.mul(-5.8)).mul(r2.oneMinus().saturate());
  return m;
};

export class SkyLights {
  readonly flow: FireSky;
  readonly smoke: Powder;
  private readonly g = new THREE.BufferGeometry();
  private readonly data: THREE.InterleavedBuffer;
  readonly mesh = new THREE.Mesh(this.g, light());
  private eye: Vec = { x: 0, y: 0, z: 0 };
  private readonly grain: Vec = { x: 0, y: 0, z: 0 };
  private n = 0;
  private priming = 0;
  private readonly reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');

  constructor(phone: boolean) {
    this.flow = new FireSky(phone);
    this.smoke = new Powder(this.flow, phone);
    // Five trail spans, three concentric lights and at most two shed grains.
    const count = this.flow.shells.reduce((a, b) => a + 32 + b.stars.length * (KNOTS.length + 4), 0);
    const g = this.g;
    this.data = new THREE.InterleavedBuffer(new Float32Array(count * STRIDE * 4), STRIDE);
    this.data.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', new THREE.InterleavedBufferAttribute(this.data, 3, 0));
    g.setAttribute('uv', new THREE.InterleavedBufferAttribute(this.data, 2, 3));
    g.setAttribute('aHeat', new THREE.InterleavedBufferAttribute(this.data, 3, 5));
    const index = new Uint16Array(count * 6);
    for (let i = 0; i < count; i++) {
      const k = 6 * i, v = i * 4;
      index[k] = v; index[k + 1] = v + 1; index[k + 2] = v + 2;
      index[k + 3] = v + 2; index[k + 4] = v + 1; index[k + 5] = v + 3;
    }
    g.setIndex(new THREE.BufferAttribute(index, 1));
    g.setDrawRange(0, 0);
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(-18, 269, 92), 67);
    // The upload queue sees only a unit quad at zero for the instanced
    // smoke. Give it the same world bounds and priority as the sparks.
    this.smoke.mesh.geometry.boundingSphere = g.boundingSphere.clone();
    this.mesh.visible = false;
    // The first streamed positions are a dummy quad. A static occlusion
    // box fitted to them would erase the next volley during a turn.
    this.mesh.frustumCulled = false;
    this.mesh.name = 'Dragon Gate, festival sky';
    this.mesh.renderOrder = 2;
  }

  /** Compile under the first paper release. A single degenerate quad. */
  warm(): void {
    if (!this.flow.live) this.priming = 10;
  }

  private vertex(x: number, y: number, z: number, u: number, v: number, tint: RGB, e: number): void {
    const a = this.data.array;
    let i = this.n++ * STRIDE;
    a[i++] = x; a[i++] = y; a[i++] = z; a[i++] = u; a[i++] = v;
    a[i++] = tint[0] * e; a[i++] = tint[1] * e; a[i] = tint[2] * e;
  }

  private spot(x: number, y: number, z: number, w: number, tint: RGB, e: number): void {
    const dx = this.eye.x - x, dy = this.eye.y - y, dz = this.eye.z - z;
    const d = Math.sqrt(dx * dx + dz * dz) || 1;
    const k = w / d, rx = dz * k, rz = -dx * k;
    const l = w / Math.sqrt(d * d + dy * dy), ux = -dx / d * dy * l, uy = d * l, uz = -dz / d * dy * l;
    this.vertex(x - rx - ux, y - uy, z - rz - uz, -1, -1, tint, e);
    this.vertex(x + rx - ux, y - uy, z + rz - uz, 1, -1, tint, e);
    this.vertex(x - rx + ux, y + uy, z - rz + uz, -1, 1, tint, e);
    this.vertex(x + rx + ux, y + uy, z + rz + uz, 1, 1, tint, e);
  }

  private streak(x: number, y: number, z: number, a: number, b: number, c: number,
    w: number, tint: RGB, p: number, q: number): void {
    const dx = this.eye.x - x, dy = this.eye.y - y, dz = this.eye.z - z;
    const rx = dy * (c - z) - dz * (b - y);
    const ry = dz * (a - x) - dx * (c - z);
    const rz = dx * (b - y) - dy * (a - x);
    const k = w / Math.max(.001, Math.sqrt(rx * rx + ry * ry + rz * rz));
    const i = rx * k, j = ry * k, l = rz * k;
    this.vertex(x - i, y - j, z - l, -1, 0, tint, p);
    this.vertex(x + i, y + j, z + l, 1, 0, tint, p);
    this.vertex(a - i, b - j, c - l, -1, 0, tint, q);
    this.vertex(a + i, b + j, c + l, 1, 0, tint, q);
  }

  private ember(b: Flower, a: Star): void {
    const t = b.age - a.start;
    if (t <= 0 || t >= a.life) return;
    const heat = heatAt(a, t);
    if (heat < .007) return;
    // Keep the long arcs as a navigation cue with reduced motion.
    // Lose the ignition flash, the pulsing tips and the flying dross.
    const gentle = this.flow.gentle;
    const glow = heat * (gentle ? .19 * smooth(.02, .46, t) : 1 + .24 * Math.sin(a.phase + t * 36.5));
    // The camera can resolve a few orange flecks behind a hot trail.
    // Two generations, each alive for under half a second.
    if (!gentle && a.trail > .29) {
      const period = .184 + .05 * Math.cos(a.phase);
      const offset = (t + a.phase) % period;
      for (let j = 0; j < 2; j++) {
        const age = offset + j * period;
        if (t < age) break;
        const f = age / period;
        const light = heat * smooth(.04, .64, f) * (1 - smooth(.62, 2, f));
        if (light < .05) continue;
        const p = this.grain;
        split(p, a, t - age, age);
        this.spot(b.x + p.x, b.y + p.y, b.z + p.z, a.width * 1.63, HOT, light * 7.2);
      }
    }
    const tail = Math.min(t, a.trail);
    let x = 0, y = 0, z = 0, e = 0;
    for (const u of b.patterned ? SHORT : KNOTS) {
      const age = t - tail * u, d = fall(age, a.drag), w = age - d;
      const px = b.x + a.vx * d + .81 * w;
      const py = b.y + a.vy * d - G / a.drag * w;
      const pz = b.z + a.vz * d;
      const cinder = gentle ? .64 : .64 + .36 * Math.sin(a.phase + age * 55);
      const f = glow * (1 - u) * (1 - u) * (u === 0 ? 8.2 : 3.36 * cinder);
      if (u > 0) this.streak(x, y, z, px, py, pz, a.width * (1.12 - u * .42), a.flare ? HOT : a.colour, e, f);
      else if (a.flare) {
        // A tiny white tip followed by a much dimmer veil of coloured light.
        // Green has far more luminance than red at equal radiometric power.
        const jade = a.colour[1] > .5;
        this.spot(px, py, pz, a.width * 1.34, HOT, glow * 14);
        this.spot(px, py, pz, a.width * 2.58, a.colour, glow * (jade ? 9 : 14));
        this.spot(px, py, pz, a.width * (jade ? 9.7 : 12.8), a.colour, glow * (jade ? .63 : 1.08));
      } else this.spot(px, py, pz, a.width * 2.36, a.colour, glow * 9.1);
      x = px; y = py; z = pz; e = f;
    }
  }

  private flower(b: Flower): void {
    const t = b.age;
    if (t < -b.flight || t >= 2.6) return;
    if (t < .22) {
      let x = 0, y = 0, z = 0, e = 0;
      for (let j = 0; j <= 11; j++) {
        const behind = .023 * j, u = 1 + (t - behind) / b.flight;
        if (u < 0) break;
        if (u > 1) continue;
        const px = b.x + Math.sin(u * 7) * .19 * (1 - u);
        const py = b.foot.y + (b.y - b.foot.y) * u * (1.5 - .5 * u);
        const pz = b.z + (1 - u) * 2;
        const f = (this.flow.gentle ? .33 : 5 + 2 * Math.sin(u * 138)) * (1 - j / 11) ** 2;
        if (e) this.streak(x, y, z, px, py, pz, .094, HOT, e, f);
        else this.spot(px, py, pz, .37, HOT, f * 2.7);
        x = px; y = py; z = pz; e = f;
      }
    }
    if (t < 0) return;
    if (b.power > .001 && !this.flow.gentle) {
      this.spot(b.x, b.y, b.z, 1.3 + 7 * t, HOT, b.power * 12 * Math.exp(-7.2 * t));
      this.spot(b.x, b.y, b.z, 6 + 8 * t, b.tint, b.power * (b.tint[0] < .3 ? .78 : 1.5));
    }
    for (const a of b.stars) this.ember(b, a);
  }

  advance(dt: number, eye: Vec, hear?: Hear): void {
    if (!this.flow.live && !this.priming) { this.mesh.visible = this.smoke.mesh.visible = false; return; }
    if (this.reduced) this.flow.gentle = this.reduced.matches;
    this.flow.advance(dt, eye, hear);
    this.smoke.draw(eye, this.priming > 0);
    this.eye = eye;
    this.n = 0;
    if (this.priming) {
      this.priming--;
      this.spot(1, 252, 115, 0, HOT, 0);
    }
    for (const b of this.flow.shells) this.flower(b);
    this.mesh.visible = this.n > 0;
    this.g.setDrawRange(0, this.n / 4 * 6);
    if (this.n) {
      this.data.clearUpdateRanges();
      this.data.addUpdateRange(0, this.n * STRIDE);
      this.data.needsUpdate = true;
    }
  }

  clear(): void { this.priming = 0; this.flow.clear(); this.mesh.visible = this.smoke.mesh.visible = false; }
  dispose(): void { this.clear(); this.mesh.material.dispose(); this.g.dispose(); this.smoke.dispose(); }
}

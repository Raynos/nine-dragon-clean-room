// Many lamps (bible 2.7, 2.8, law 7). Every neon tube, lantern and bulb is a Lamp.
//  - All of them are baked once on the CPU into a 3D irradiance field with shadows
//    from a coarse occupancy grid, read by every lit material for no draws.
//  - A fixed pool of real point lights (clustered on WebGPU) follows the nearest
//    lamps for crisp diffuse and specular. The pool never grows or shrinks.
import * as THREE from 'three/webgpu';
import { texture3D, vec2, vec3, float, smoothstep, uniform, exp, max, abs, length, mix } from './tsl';
import type { LookTier } from './tier';

export interface Lamp {
  x: number; y: number; z: number;
  /** linear colour, peak near 1 */
  r: number; g: number; b: number;
  /** candela: irradiance at 1 m */
  power: number;
  /** reach in metres; the light is zero beyond it */
  radius: number;
  /** 0 steady; else a seed for a slow flicker in the pool light */
  flicker?: number;
}

type N = any;

export class LampField {
  readonly lamps: Lamp[] = [];
  readonly min: THREE.Vector3;
  readonly max: THREE.Vector3;
  readonly cell: number;
  readonly nx: number; readonly ny: number; readonly nz: number;
  /** occupancy at half the cell size */
  private occ: Uint8Array;
  private ox: number; private oy: number; private oz: number;
  texture: THREE.Data3DTexture;
  bakeMs = 0;
  /** gain on the field where materials read it (the soft fill and bounce) */
  readonly gain = uniform(0.34);
  /**
   * The opening overhead: where the sky shows and its light and rain come in. Every opening in
   * the city reuses these (a ribbon over a canyon, a rain well, a crack over a market): give the
   * footprint, the height of its lip, the sky's colour and how fast its light dies going down.
   */
  readonly opening = {
    /** the sky's own radiance: cloud lit by the city, cool */
    color: uniform(new THREE.Color(0.062, 0.1, 0.15)),
    /** the city's glow on the underside of the cloud, warm */
    cityGlow: uniform(new THREE.Color(0.085, 0.04, 0.045)),
    /** footprint: centre x, centre z, half width, half depth, metres */
    rect: uniform(new THREE.Vector4(0, 0, 30, 30)),
    /** height of the opening's lip */
    top: uniform(100),
    /** metres of depth below the lip for the sky's light to fall to 1/e */
    falloff: uniform(95),
    /** how much the shaft of light widens per metre of depth */
    spread: uniform(0.3),
    /** share of the sky's light that reaches places outside the shaft, by bounce */
    bounce: uniform(0.18),
    /** gain from sky radiance to light on a surface */
    gain: uniform(0.42),
  };

  /** TSL: the sky's light on a surface at `p` with normal `n`: strongest under the opening, weaker with depth. */
  skyLight(p: N, n: N): N {
    const o = this.opening;
    const depth = max(o.top.sub(p.y), 0);
    const out = length(vec2(max(abs(p.x.sub(o.rect.x)).sub(o.rect.z), 0), max(abs(p.z.sub(o.rect.y)).sub(o.rect.w), 0)));
    const shaft = float(1).sub(smoothstep(0, depth.mul(o.spread).add(3), out));
    return o.color.mul(o.gain).mul(exp(depth.div(o.falloff).negate())).mul(mix(o.bounce, float(1), shaft)).mul(n.y.mul(0.5).add(0.6));
  }
  private pool: THREE.PointLight[] = [];
  private scored: { l: Lamp; s: number }[] = [];

  constructor(min: THREE.Vector3, max: THREE.Vector3, cell = 1) {
    this.min = min.clone(); this.max = max.clone(); this.cell = cell;
    this.nx = Math.ceil((max.x - min.x) / cell);
    this.ny = Math.ceil((max.y - min.y) / cell);
    this.nz = Math.ceil((max.z - min.z) / cell);
    this.ox = this.nx * 2; this.oy = this.ny * 2; this.oz = this.nz * 2;
    this.occ = new Uint8Array(this.ox * this.oy * this.oz);
    const data = new Uint16Array(this.nx * this.ny * this.nz * 4);
    this.texture = new THREE.Data3DTexture(data, this.nx, this.ny, this.nz);
    this.texture.format = THREE.RGBAFormat;
    this.texture.type = THREE.HalfFloatType;
    this.texture.minFilter = this.texture.magFilter = THREE.LinearFilter;
    this.texture.wrapS = this.texture.wrapT = this.texture.wrapR = THREE.ClampToEdgeWrapping;
    this.texture.unpackAlignment = 1;
  }

  add(l: Lamp): Lamp { this.lamps.push(l); return l; }

  /** A solid the bake treats as a wall. Thin things still fill one half-cell. */
  occlude(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): void {
    const h = this.cell / 2;
    const i0 = Math.max(0, Math.floor((Math.min(x0, x1) - this.min.x) / h)), i1 = Math.min(this.ox - 1, Math.ceil((Math.max(x0, x1) - this.min.x) / h) - 1);
    const j0 = Math.max(0, Math.floor((Math.min(y0, y1) - this.min.y) / h)), j1 = Math.min(this.oy - 1, Math.ceil((Math.max(y0, y1) - this.min.y) / h) - 1);
    const k0 = Math.max(0, Math.floor((Math.min(z0, z1) - this.min.z) / h)), k1 = Math.min(this.oz - 1, Math.ceil((Math.max(z0, z1) - this.min.z) / h) - 1);
    for (let k = k0; k <= Math.max(k0, k1); k++) for (let j = j0; j <= Math.max(j0, j1); j++) {
      if (k >= this.oz || j >= this.oy) continue;
      const row = (k * this.oy + j) * this.ox;
      for (let i = i0; i <= Math.max(i0, i1) && i < this.ox; i++) this.occ[row + i] = 1;
    }
  }

  private solid(x: number, y: number, z: number): boolean {
    const h = this.cell / 2;
    const i = Math.floor((x - this.min.x) / h), j = Math.floor((y - this.min.y) / h), k = Math.floor((z - this.min.z) / h);
    if (i < 0 || j < 0 || k < 0 || i >= this.ox || j >= this.oy || k >= this.oz) return false;
    return this.occ[(k * this.oy + j) * this.ox + i] === 1;
  }

  /** Bake every lamp into the field. About 0.1 s for 200 lamps in a 64 x 32 x 80 m box. */
  bake(): void {
    const t0 = performance.now();
    const { nx, ny, nz, cell, min } = this;
    const acc = new Float32Array(nx * ny * nz * 3);
    const step = cell * 0.5;
    for (const l of this.lamps) {
      const R = l.radius;
      const i0 = Math.max(0, Math.floor((l.x - R - min.x) / cell)), i1 = Math.min(nx - 1, Math.floor((l.x + R - min.x) / cell));
      const j0 = Math.max(0, Math.floor((l.y - R - min.y) / cell)), j1 = Math.min(ny - 1, Math.floor((l.y + R - min.y) / cell));
      const k0 = Math.max(0, Math.floor((l.z - R - min.z) / cell)), k1 = Math.min(nz - 1, Math.floor((l.z + R - min.z) / cell));
      for (let k = k0; k <= k1; k++) for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const px = min.x + (i + 0.5) * cell, py = min.y + (j + 0.5) * cell, pz = min.z + (k + 0.5) * cell;
        const dx = l.x - px, dy = l.y - py, dz = l.z - pz;
        const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (d >= R) continue;
        const w = 1 - Math.pow(d / R, 4);
        let e = (l.power * w * w) / Math.max(d * d, 0.36);
        // shadow: march to the lamp, skipping the ends so a lamp on a wall still lights it
        if (d > 1.6) {
          const n = Math.floor((d - 1.3) / step);
          const sx = (dx / d) * step, sy = (dy / d) * step, sz = (dz / d) * step;
          let qx = px + (dx / d) * 0.7, qy = py + (dy / d) * 0.7, qz = pz + (dz / d) * 0.7;
          let block = 0;
          for (let s = 0; s < n; s++) {
            if (this.solid(qx, qy, qz)) { block++; if (block >= 2) break; }
            qx += sx; qy += sy; qz += sz;
          }
          if (block >= 2) e *= 0.04; else if (block === 1) e *= 0.45;
        }
        const o = ((k * ny + j) * nx + i) * 3;
        acc[o] += l.r * e; acc[o + 1] += l.g * e; acc[o + 2] += l.b * e;
      }
    }
    const data = this.texture.image.data as Uint16Array;
    const H = THREE.DataUtils.toHalfFloat;
    for (let v = 0, o = 0; v < nx * ny * nz; v++, o += 3) {
      data[v * 4] = H(Math.min(acc[o], 60));
      data[v * 4 + 1] = H(Math.min(acc[o + 1], 60));
      data[v * 4 + 2] = H(Math.min(acc[o + 2], 60));
      data[v * 4 + 3] = H(1);
    }
    this.texture.needsUpdate = true;
    this.bakeMs = performance.now() - t0;
  }

  /** TSL: irradiance at a world point, zero outside the field. */
  at(p: N): N {
    const size = vec3(this.max.x - this.min.x, this.max.y - this.min.y, this.max.z - this.min.z);
    const u = p.sub(vec3(this.min.x, this.min.y, this.min.z)).div(size);
    const edge = float(2 * this.cell);
    const d = u.min(u.oneMinus()).mul(size); // metres inside the box
    const inside = smoothstep(0, edge, d.x).mul(smoothstep(0, edge, d.y)).mul(smoothstep(0, edge, d.z));
    return texture3D(this.texture, u.clamp(0, 1)).rgb.mul(inside);
  }

  /** TSL: the soft lamp light on a surface, sampled a step off it so a wall never reads its own inside. */
  fill(p: N, n: N): N {
    return this.at(p.add(n.mul(this.cell * 0.75))).mul(this.gain).mul(1 / Math.PI);
  }

  /** Create the fixed pool. Call once; the count never changes (no recompiles). */
  makePool(scene: THREE.Scene, tier: LookTier): void {
    for (let i = 0; i < tier.lights; i++) {
      const l = new THREE.PointLight(0xffffff, 0, 10, 2);
      this.pool.push(l);
      scene.add(l);
    }
  }

  /** Give the pool to the lamps that matter most from this camera. Lights fade out before they are re-used. */
  assign(camera: THREE.Camera, time = 0): void {
    const n = this.pool.length;
    if (!n) return;
    const c = camera.position;
    const f = new THREE.Vector3();
    camera.getWorldDirection(f);
    if (this.scored.length !== this.lamps.length) this.scored = this.lamps.map(l => ({ l, s: 0 }));
    for (const e of this.scored) {
      const l = e.l;
      const dx = l.x - c.x, dy = l.y - c.y, dz = l.z - c.z;
      const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
      const ahead = dx * f.x + dy * f.y + dz * f.z > -l.radius ? 1 : 3;
      e.s = (Math.max(d - l.radius, 0) + d * 0.25) * ahead / Math.sqrt(l.power);
    }
    this.scored.sort((a, b) => a.s - b.s);
    const cut = this.scored[Math.min(n, this.scored.length - 1)]?.s ?? 1;
    for (let i = 0; i < n; i++) {
      const p = this.pool[i];
      const e = this.scored[i];
      if (!e) { p.intensity = 0; continue; }
      const l = e.l;
      p.position.set(l.x, l.y, l.z);
      p.color.setRGB(l.r, l.g, l.b);
      p.distance = l.radius;
      const fade = this.scored.length > n ? 1 - THREE.MathUtils.smoothstep(e.s / Math.max(cut, 1e-4), 0.75, 1) : 1;
      const fl = l.flicker ? 0.9 + 0.1 * Math.sin(time * 11 + l.flicker * 40) * Math.sin(time * 23.7 + l.flicker * 13) : 1;
      p.intensity = l.power * fade * fl;
    }
  }
}

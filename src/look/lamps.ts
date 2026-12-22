// Many lamps (bible 2.7, 2.8, law 7). Every neon tube, lantern and bulb is a Lamp.
//  - All of them are baked once on the CPU into a 3D irradiance field with shadows
//    from a coarse occupancy grid, read by every lit material for no draws.
//  - A fixed pool of real point lights (clustered on WebGPU) follows the nearest
//    lamps for crisp diffuse and specular. The pool never grows or shrinks.
import * as THREE from 'three/webgpu';
import { texture3D, vec2, vec3, float, smoothstep, uniform, exp, max, abs, length, mix, dot, clamp } from './tsl';
import type { LookTier } from './tier';
import { citySky } from './street-day';


// 26 points on a shell one cell out and 6 two cells out: the neighbourhood openness is counted in
const AO: [number, number, number][] = [];
for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) if (x || y || z) AO.push([x * 0.9, y * 0.9, z * 0.9]);
for (const a of [[2, 0, 0], [-2, 0, 0], [0, 2, 0], [0, 0, 2], [0, 0, -2], [0, 3, 0]] as [number, number, number][]) AO.push(a);
const ADJACENT = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]] as const;
const SAMPLES = AO.length + 1;
/** Actual half-cell offsets for every sample in one axis of the bake.
 * Preserve the same floating-point coordinates as solid(), even at a cell boundary. */
function sampleCells(origin: number, n: number, cell: number, axis: number, stride: number): Int32Array {
  const offsets = new Int32Array(n * SAMPLES), half = cell / 2;
  for (let i = 0; i < n; i++) {
    const p = origin + (i + 0.5) * cell;
    for (let j = 0; j < SAMPLES; j++) {
      const x = Math.floor((p + (j ? AO[j - 1][axis] * cell : 0) - origin) / half);
      offsets[i * SAMPLES + j] = x < 0 || x >= n * 2 ? -1 : x * stride;
    }
  }
  return offsets;
}
// the ways a cell looks for the sky and for sunlit walls: evenly over the sphere
const RAYS: [number, number, number][] = [];
for (let i = 0; i < 40; i++) { const y = 1 - (2 * (i + 0.5)) / 40, r = Math.sqrt(1 - y * y), a = i * 2.39996323; RAYS.push([Math.cos(a) * r, y, Math.sin(a) * r]); }
/** the sun's first bounce, in the field's own unit: a cell that sees sunlit wall all round has this much */
const BOUNCE = 14;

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

type Bounds = [number, number, number, number, number, number];
interface SunPatch {
  region: THREE.Box3;
  sun: THREE.Vector3;
  k: number;
  color: number[];
  light: Float32Array;
  direction: Float32Array;
}

export class LampField {
  readonly lamps: Lamp[] = [];
  /** the field's box. It is a window: `move` slides it, in whole cells, to follow whoever walks. */
  min: THREE.Vector3;
  max: THREE.Vector3;
  /** `min`, for the shaders */
  readonly origin = uniform(new THREE.Vector3());
  readonly cell: number;
  readonly nx: number; readonly ny: number; readonly nz: number;
  /** occupancy at half the cell size */
  private occ: Uint8Array;
  private ox: number; private oy: number; private oz: number;
  /** Streets over streets: a floor, however thin, lets no lamp through, even one hung right under it. Without this a single
   *  thin layer only dims a lamp, and none within 1.3 m of it counts, which is right for the wall it hangs on. Set it before
   *  the first solid is given. */
  floors = false;
  /** those floors: x0, z0, x1, z1 and the height of their middle */
  private slabs: (readonly [number, number, number, number, number])[] = [];
  texture: THREE.Data3DTexture;
  dirTexture: THREE.Data3DTexture;
  bakeMs = 0;
  /** in full day the lamps are out and the field is not read: nothing is baked until they are lit again */
  out = false;
  /** gain on the field where materials read it (the soft fill and bounce) */
  readonly gain = uniform(0.44);
  /** 0..1: how much the lamp light keeps its direction (0 is the old even fill) */
  readonly shape = uniform(1);
  /** 0..1: how dark corners and undersides go */
  readonly contact = uniform(1);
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
  /** A moving practical light can borrow a slot. Never bake it into the street. */
  passing?: Lamp;
  private scored: { l: Lamp; s: number }[] = [];

  constructor(min: THREE.Vector3, max: THREE.Vector3, cell = 1, private readonly keepBakeScratch = true) {
    this.min = min.clone(); this.max = max.clone(); this.cell = cell;
    (this.origin.value as THREE.Vector3).copy(min);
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
    // where the light comes from at each cell (its length says how one-sided it is)
    this.dirTexture = new THREE.Data3DTexture(new Uint16Array(this.nx * this.ny * this.nz * 4), this.nx, this.ny, this.nz);
    this.dirTexture.format = THREE.RGBAFormat;
    this.dirTexture.type = THREE.HalfFloatType;
    this.dirTexture.minFilter = this.dirTexture.magFilter = THREE.LinearFilter;
    this.dirTexture.wrapS = this.dirTexture.wrapT = this.dirTexture.wrapR = THREE.ClampToEdgeWrapping;
    this.dirTexture.unpackAlignment = 1;
  }

  /** every lamp added is multiplied by this: a District's own cast of light */
  tint: [number, number, number] = [1, 1, 1];

  add(l: Lamp): Lamp { l.r *= this.tint[0]; l.g *= this.tint[1]; l.b *= this.tint[2]; if (this.owner !== null) (l as Lamp & { owner?: string }).owner = this.owner; this.lamps.push(l); this.scored = []; return l; }

  /** While set, every lamp added and every solid given belongs to this owner (a streamed cell), and `drop` takes them away. */
  owner: string | null = null;
  private boxes: { b: number[]; owner: string }[] = [];

  /** Forget an owner's lamps and solids. Bake the region again afterwards. */
  drop(owner: string): void {
    for (let i = this.lamps.length - 1; i >= 0; i--) if ((this.lamps[i] as Lamp & { owner?: string }).owner === owner) this.lamps.splice(i, 1);
    this.scored = [];
    const before = this.boxes.length;
    this.boxes = this.boxes.filter(x => x.owner !== owner);
    if (this.boxes.length === before) return;
    // solids overlap, so the grid is drawn again from what is left
    this.redraw();
  }

  private redraw(): void {
    this.patch = null;
    this.occ.fill(0); this.slabs = [];
    const keep = this.boxes, was = this.owner;
    this.boxes = []; this.owner = null;
    for (const x of keep) { this.owner = x.owner; this.occlude(x.b[0], x.b[1], x.b[2], x.b[3], x.b[4], x.b[5]); }
    this.owner = was;
  }

  /**
   * Slide the window so its low corner is at `to` (rounded to whole cells). What stays inside is kept as it
   * was; the slabs that come in are baked from the lamps there now. False when it did not need to move.
   */
  move(to: THREE.Vector3): boolean {
    const c = this.cell, { nx, ny, nz } = this;
    const sx = Math.round((to.x - this.min.x) / c), sy = Math.round((to.y - this.min.y) / c), sz = Math.round((to.z - this.min.z) / c);
    if (!sx && !sy && !sz) return false;
    if (!this.acc) { this.acc = new Float32Array(nx * ny * nz * 3); this.dir = new Float32Array(nx * ny * nz * 4); }
    const slide = (a: Float32Array | Uint16Array, ch: number) => {
      const was = a.slice(), x0 = Math.max(0, -sx), x1 = Math.min(nx, nx - sx);
      a.fill(0);
      if (x1 <= x0) return;
      for (let k = 0; k < nz; k++) {
        const ks = k + sz;
        if (ks < 0 || ks >= nz) continue;
        for (let j = 0; j < ny; j++) {
          const js = j + sy;
          if (js < 0 || js >= ny) continue;
          const from = ((ks * ny + js) * nx + x0 + sx) * ch;
          a.set(was.subarray(from, from + (x1 - x0) * ch), ((k * ny + j) * nx + x0) * ch);
        }
      }
    };
    slide(this.acc, 3); slide(this.dir!, 4);
    slide(this.texture.image.data as Uint16Array, 4); slide(this.dirTexture.image.data as Uint16Array, 4);
    this.min.x += sx * c; this.min.y += sy * c; this.min.z += sz * c;
    this.max.x += sx * c; this.max.y += sy * c; this.max.z += sz * c;
    (this.origin.value as THREE.Vector3).copy(this.min);
    this.redraw();
    const { min, max } = this, e = 0.01;
    if (Math.abs(sx) >= nx || Math.abs(sy) >= ny || Math.abs(sz) >= nz) { this.bake(); return true; }
    const slab = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) => this.bake(new THREE.Box3(new THREE.Vector3(x0 + e, y0 + e, z0 + e), new THREE.Vector3(x1 - e, y1 - e, z1 - e)));
    if (sx > 0) slab(max.x - sx * c, min.y, min.z, max.x, max.y, max.z); else if (sx < 0) slab(min.x, min.y, min.z, min.x - sx * c, max.y, max.z);
    if (sy > 0) slab(min.x, max.y - sy * c, min.z, max.x, max.y, max.z); else if (sy < 0) slab(min.x, min.y, min.z, max.x, min.y - sy * c, max.z);
    if (sz > 0) slab(min.x, min.y, max.z - sz * c, max.x, max.y, max.z); else if (sz < 0) slab(min.x, min.y, min.z, max.x, max.y, min.z - sz * c);
    this.texture.needsUpdate = true; this.dirTexture.needsUpdate = true;
    return true;
  }

  /** A solid the bake treats as a wall. Thin things still fill one half-cell. */
  occlude(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): void {
    this.patch = null;
    const h = this.cell / 2;
    if (this.owner !== null) this.boxes.push({ b: [x0, y0, z0, x1, y1, z1], owner: this.owner });
    if (Math.max(x0, x1) <= this.min.x || Math.min(x0, x1) >= this.max.x || Math.max(y0, y1) <= this.min.y || Math.min(y0, y1) >= this.max.y || Math.max(z0, z1) <= this.min.z || Math.min(z0, z1) >= this.max.z) return;
    const i0 = Math.max(0, Math.floor((Math.min(x0, x1) - this.min.x) / h)), i1 = Math.min(this.ox - 1, Math.ceil((Math.max(x0, x1) - this.min.x) / h) - 1);
    const j0 = Math.max(0, Math.floor((Math.min(y0, y1) - this.min.y) / h)), j1 = Math.min(this.oy - 1, Math.ceil((Math.max(y0, y1) - this.min.y) / h) - 1);
    const k0 = Math.max(0, Math.floor((Math.min(z0, z1) - this.min.z) / h)), k1 = Math.min(this.oz - 1, Math.ceil((Math.max(z0, z1) - this.min.z) / h) - 1);
    if (this.floors && Math.abs(x1 - x0) > this.cell && Math.abs(z1 - z0) > this.cell) this.slabs.push([Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1), (y0 + y1) / 2]);
    for (let k = k0; k <= Math.max(k0, k1); k++) for (let j = j0; j <= Math.max(j0, j1); j++) {
      if (k >= this.oz || j >= this.oy) continue;
      const row = (k * this.oy + j) * this.ox;
      for (let i = i0; i <= Math.max(i0, i1) && i < this.ox; i++) this.occ[row + i] = 1;
    }
  }

  private acc: Float32Array | null = null;
  private dir: Float32Array | null = null;
  private baked = false;

  // ---- the day in the same field (a deep street lit by shafts): how much of the sky each cell sees, and the sun come
  // back off whatever it falls on. Both are found by rays through the occupancy the lamps' shadows use.
  /** towards the sun, its colour times its power, and how much day there is (0 none); null: no day in the field */
  daylight: { dir: THREE.Vector3; color: [number, number, number]; k: number; left: number; city?: boolean; circuit?: THREE.Box3 } | null = null;
  private patch: SunPatch | null = null;
  /** the share of the sky each cell sees, 0 to 1 */
  sky: Float32Array | null = null;
  private sunSeen: Uint8Array | null = null;
  /** is the open air at this point in the sun? */
  private sunny(x: number, y: number, z: number): boolean {
    const h = this.cell / 2, s = this.daylight!.dir, seen = this.sunSeen!;
    const i = Math.floor((x - this.min.x) / h), j = Math.floor((y - this.min.y) / h), k = Math.floor((z - this.min.z) / h);
    const at = i < 0 || j < 0 || k < 0 || i >= this.ox || j >= this.oy || k >= this.oz ? -1 : (k * this.oy + j) * this.ox + i;
    if (at >= 0 && seen[at]) return seen[at] === 1;
    let lit = true, qx = x, qy = y, qz = z;
    for (let n = 0; n < 400; n++) {
      qx += s.x * h; qy += s.y * h; qz += s.z * h;
      if (qy >= this.max.y || qx < this.min.x || qx >= this.max.x || qz < this.min.z || qz >= this.max.z) break;
      if (this.solid(qx, qy, qz)) { lit = false; break; }
    }
    if (at >= 0) seen[at] = lit ? 1 : 2;
    return lit;
  }
  /** The sky's share of every cell, and the sun's first bounce added to the field. */
  private bakeDay(acc: Float32Array, dir: Float32Array): void {
    const { nx, ny, nz } = this, d = this.daylight!, n = nx * ny * nz;
    const sky = (this.sky ??= new Float32Array(n));
    if (d.city) citySky(this, this.occ, sky, d, acc, dir);
    else this.traceDay(acc, dir, sky);
    this.extendSky(sky);
  }
  private traceDay(acc: Float32Array, dir: Float32Array, sky: Float32Array): void {
    const { nx, ny, nz, cell, min } = this, d = this.daylight!, h = cell / 2;
    this.sunSeen = new Uint8Array(this.ox * this.oy * this.oz);
    const far = Math.ceil(36 / h);
    for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const v = (k * ny + j) * nx + i, px = min.x + (i + 0.5) * cell, py = min.y + (j + 0.5) * cell, pz = min.z + (k + 0.5) * cell;
      if (this.solid(px, py, pz)) { sky[v] = -1; continue; }
      let up = 0, upW = 0, lit = 0, lx = 0, ly = 0, lz = 0;
      for (const r of RAYS) {
        let qx = px, qy = py, qz = pz, hit = false, out = 0;
        for (let s = 0; s < far; s++) {
          qx += r[0] * h; qy += r[1] * h; qz += r[2] * h;
          if (qy >= this.max.y) { out = 1; break; }
          if (qx < min.x || qx >= this.max.x || qz < min.z || qz >= this.max.z || qy < min.y) { out = 2; break; }
          if (this.solid(qx, qy, qz)) { hit = true; break; }
        }
        // (a ray that leaves by the side goes on into more city: a third of it is sky)
        if (r[1] > 0) { upW += r[1]; if (!hit) up += r[1] * (out === 2 ? 0.34 : 1); }
        if (hit && d.k > 0 && this.sunny(qx - r[0] * h * 1.5, qy - r[1] * h * 1.5, qz - r[2] * h * 1.5)) { lit++; lx += r[0]; ly += r[1]; lz += r[2]; }
      }
      sky[v] = up / upW;
      if (lit) {
        const e = (BOUNCE * d.k * lit) / RAYS.length, o = v * 3, q = v * 4, lum = (d.color[0] * 0.3 + d.color[1] * 0.55 + d.color[2] * 0.15) * e;
        acc[o] += d.color[0] * e; acc[o + 1] += d.color[1] * e; acc[o + 2] += d.color[2] * e;
        dir[q] += (lx / lit) * lum; dir[q + 1] += (ly / lit) * lum; dir[q + 2] += (lz / lit) * lum; dir[q + 3] += lum;
      }
    }
  }
  private extendSky(sky: Float32Array): void {
    const { nx, ny, nz } = this, n = nx * ny * nz;
    // inside a wall: what the air beside it has, so that a read between the two is the air's
    for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const v = (k * ny + j) * nx + i;
      if (sky[v] >= 0) continue;
      let sum = 0, w = 0;
      for (const [a, b, c] of ADJACENT) {
        const x = i + a, y = j + b, z = k + c;
        if (x < 0 || y < 0 || z < 0 || x >= nx || y >= ny || z >= nz) continue;
        const s = sky[(z * ny + y) * nx + x];
        if (s >= 0) { sum += s; w++; }
      }
      sky[v] = w ? -2 - sum / w : -1;
    }
    for (let v = 0; v < n; v++) if (sky[v] < 0) sky[v] = sky[v] <= -2 ? -2 - sky[v] : 0;
  }
  /** how much of a lamp's light is left in a cell that sees this much sky */
  private lampLeft(sky: number): number {
    const d = this.daylight;
    if (!d) return 1;
    const t = Math.min(1, Math.max(0, (sky - 0.06) / 0.3));
    // (and under any day a lamp is less than it is at night: the eye is set for the sun)
    return (1 - (1 - d.left) * d.k * t * t * (3 - 2 * t)) * (1 - 0.5 * d.k);
  }
  /** the sky's share at a point, for whoever sets the exposure (1 outside the field) */
  skyAtPoint(x: number, y: number, z: number): number {
    if (!this.sky) return 1;
    const i = Math.floor((x - this.min.x) / this.cell), j = Math.floor((y - this.min.y) / this.cell), k = Math.floor((z - this.min.z) / this.cell);
    if (i < 0 || j < 0 || k < 0 || i >= this.nx || j >= this.ny || k >= this.nz) return 1;
    return this.sky[(k * this.ny + j) * this.nx + i];
  }
  /** TSL: the sky's share at `p`, 1 outside the field */
  skyAt(p: N): N {
    const u = this.uvw(p);
    const inside = max(max(abs(u.x.sub(0.5)), abs(u.y.sub(0.5))), abs(u.z.sub(0.5))).step(0.5);
    return mix(float(1), texture3D(this.dirTexture, u.clamp(0, 1)).a, inside);
  }

  private solid(x: number, y: number, z: number): boolean {
    const h = this.cell / 2;
    const i = Math.floor((x - this.min.x) / h), j = Math.floor((y - this.min.y) / h), k = Math.floor((z - this.min.z) / h);
    if (i < 0 || j < 0 || k < 0 || i >= this.ox || j >= this.oy || k >= this.oz) return false;
    return this.occ[(k * this.oy + j) * this.ox + i] === 1;
  }
  private bounds(region?: THREE.Box3): Bounds {
    const { nx, ny, nz, cell, min } = this;
    if (!region) return [0,nx-1,0,ny-1,0,nz-1];
    const cl = (v: number, lo: number, n: number) => Math.max(0, Math.min(n - 1, Math.floor((v-lo)/cell)));
    return [
      cl(region.min.x,min.x,nx), cl(region.max.x,min.x,nx),
      cl(region.min.y,min.y,ny), cl(region.max.y,min.y,ny),
      cl(region.min.z,min.z,nz), cl(region.max.z,min.z,nz),
    ];
  }

  // A breaker changes the lamps, but the same roofs still hide the sun.
  // Save just the daylight in this circuit before adding any lamp energy.
  private saveSun(region: THREE.Box3, acc: Float32Array, dir: Float32Array): void {
    const [a,b,c,d,e,f] = this.bounds(region), width = b-a+1;
    const n = width * (d-c+1) * (f-e+1), sun = this.daylight!;
    const light = new Float32Array(3*n), direction = new Float32Array(4*n);
    let at = 0;
    for (let z=e; z<=f; z++) for (let y=c; y<=d; y++) {
      const start = (z*this.ny+y)*this.nx+a;
      light.set(acc.subarray(start*3,(start+width)*3),at*3);
      direction.set(dir.subarray(start*4,(start+width)*4),at*4);
      at += width;
    }
    this.patch = { region: region.clone(), sun: sun.dir.clone(), k: sun.k, color: [...sun.color], light, direction };
  }

  /** Bake every lamp into the field. About 0.1 s for 200 lamps in a 64 x 32 x 80 m box. */
  bake(region?: THREE.Box3): void {
    // (the first bake always runs: the textures must be filled once)
    if (this.out && this.baked) { this.bakeMs = 0; return; }
    const t0 = performance.now();
    const { nx, ny, nz, cell, min } = this;
    // a region bakes only its own block of the field: a streamed cell and the reach of its lamps
    const [a0,a1,b0,b1,c0,c1] = this.bounds(region);
    if (!this.acc) { this.acc = new Float32Array(nx * ny * nz * 3); this.dir = new Float32Array(nx * ny * nz * 4); }
    const acc = this.acc, dir = this.dir!;
    const sun = this.daylight, patch = this.patch;
    if (sun?.city && region && patch && patch.region.equals(region) && patch.sun.equals(sun.dir)
        && sun.k === patch.k && sun.color.every((v,i) => v === patch.color[i])) {
      const width = a1-a0+1;
      let at = 0;
      for (let k=c0; k<=c1; k++) for (let j=b0; j<=b1; j++) {
        const start = (k*ny+j)*nx+a0;
        acc.set(patch.light.subarray(at*3,(at+width)*3),start*3);
        dir.set(patch.direction.subarray(at*4,(at+width)*4),start*4);
        at += width;
      }
    } else if (sun) {
      this.patch = null;
      acc.fill(0); dir.fill(0);
      this.bakeDay(acc, dir);
      if (sun.city && sun.circuit) this.saveSun(sun.circuit,acc,dir);
    } else {
      this.patch = null;
      for (let k = c0; k <= c1; k++) for (let j = b0; j <= b1; j++) {
        const row = (k * ny + j) * nx;
        acc.fill(0, (row + a0) * 3, (row + a1 + 1) * 3); dir.fill(0, (row + a0) * 4, (row + a1 + 1) * 4);
      }
    }
    const step = cell * 0.5;
    const sky = this.daylight ? this.sky : null;
    for (const l of this.lamps) {
      const R = l.radius;
      const near = this.slabs.filter(([x0, z0, x1, z1, y]) => Math.abs(y - l.y) < R && x0 < l.x + R && x1 > l.x - R && z0 < l.z + R && z1 > l.z - R);
      const i0 = Math.max(a0, Math.floor((l.x - R - min.x) / cell)), i1 = Math.min(a1, Math.floor((l.x + R - min.x) / cell));
      const j0 = Math.max(b0, Math.floor((l.y - R - min.y) / cell)), j1 = Math.min(b1, Math.floor((l.y + R - min.y) / cell));
      const k0 = Math.max(c0, Math.floor((l.z - R - min.z) / cell)), k1 = Math.min(c1, Math.floor((l.z + R - min.z) / cell));
      for (let k = k0; k <= k1; k++) for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const px = min.x + (i + 0.5) * cell, py = min.y + (j + 0.5) * cell, pz = min.z + (k + 0.5) * cell;
        const dx = l.x - px, dy = l.y - py, dz = l.z - pz;
        const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (d >= R) continue;
        const w = 1 - Math.pow(d / R, 4);
        let e = (l.power * w * w) / Math.max(d * d, 0.36);
        // (by day a lamp is seen where the sky is not)
        if (sky) e *= this.lampLeft(sky[(k * ny + j) * nx + i]);
        if (near.some(([x0, z0, x1, z1, y]) => { if ((py - y) * (l.y - y) >= 0) return false; const t = (y - py) / dy, x = px + dx * t, z = pz + dz * t; return x > x0 && x < x1 && z > z0 && z < z1; })) continue;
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
        const lum = (l.r * 0.3 + l.g * 0.55 + l.b * 0.15) * e, q = ((k * ny + j) * nx + i) * 4, dn = Math.max(d, 0.3);
        dir[q] += (dx / dn) * lum; dir[q + 1] += (dy / dn) * lum; dir[q + 2] += (dz / dn) * lum; dir[q + 3] += lum;
      }
    }
    const data = this.texture.image.data as Uint16Array;
    const H = THREE.DataUtils.toHalfFloat;
    const dd = this.dirTexture.image.data as Uint16Array;
    const { ox, oy, occ } = this;
    const ax = sampleCells(min.x, nx, cell, 0, 1), ay = sampleCells(min.y, ny, cell, 1, ox), az = sampleCells(min.z, nz, cell, 2, ox * oy);
    for (let kk = c0; kk <= c1; kk++) for (let jj = b0; jj <= b1; jj++) for (let ii = a0; ii <= a1; ii++) {
      const v = (kk * ny + jj) * nx + ii, o = v * 3;
      data[v * 4] = H(Math.min(acc[o], 60));
      data[v * 4 + 1] = H(Math.min(acc[o + 1], 60));
      data[v * 4 + 2] = H(Math.min(acc[o + 2], 60));
      // openness: how much of the space round the cell is air. Corners, feet of walls and the
      // undersides of things come out dark: contact shadow for every tier, for no draws.
      const ix = ii * SAMPLES, iy = jj * SAMPLES, iz = kk * SAMPLES;
      let open = 0;
      if (occ[ax[ix] + ay[iy] + az[iz]]) open = 0.55 * AO.length;
      else for (let sample = 1; sample < SAMPLES; sample++) {
        const a = ax[ix + sample], b = ay[iy + sample], c = az[iz + sample];
        if (a < 0 || b < 0 || c < 0 || !occ[a + b + c]) open++;
      }
      data[v * 4 + 3] = H(open / AO.length);
      const w = dir[v * 4 + 3];
      dd[v * 4] = H(w > 1e-5 ? dir[v * 4] / w : 0); dd[v * 4 + 1] = H(w > 1e-5 ? dir[v * 4 + 1] / w : 0); dd[v * 4 + 2] = H(w > 1e-5 ? dir[v * 4 + 2] / w : 0); dd[v * 4 + 3] = H(sky ? sky[v] : 1);
    }
    this.dirTexture.needsUpdate = true;
    this.texture.needsUpdate = true;
    this.baked = true;
    if (!this.keepBakeScratch) this.acc = this.dir = null;
    this.bakeMs = performance.now() - t0;
  }

  /** TSL: irradiance at a world point, zero outside the field. */
  at(p: N): N {
    const size = vec3(this.max.x - this.min.x, this.max.y - this.min.y, this.max.z - this.min.z);
    const u = p.sub(this.origin).div(size);
    const edge = float(2 * this.cell);
    const d = u.min(u.oneMinus()).mul(size); // metres inside the box
    const inside = smoothstep(0, edge, d.x).mul(smoothstep(0, edge, d.y)).mul(smoothstep(0, edge, d.z));
    return texture3D(this.texture, u.clamp(0, 1)).rgb.mul(inside);
  }

  private uvw(p: N): N {
    const size = vec3(this.max.x - this.min.x, this.max.y - this.min.y, this.max.z - this.min.z);
    return p.sub(this.origin).div(size);
  }

  /** TSL: openness at a point, 0 in a tight corner to 1 in the open; 1 outside the field. */
  openAt(p: N): N {
    const u = this.uvw(p);
    const out = max(max(abs(u.x.sub(0.5)), abs(u.y.sub(0.5))), abs(u.z.sub(0.5))).step(0.5); // 1 inside
    return mix(float(1), smoothstep(0.18, 0.66, texture3D(this.texture, u.clamp(0, 1)).a), out.mul(this.contact));
  }

  /**
   * TSL: lamp light on a surface with normal `n`, read a step off it so a wall never reads its own
   * inside. The light has a direction (faces turned from the lamps go dark) and loses strength in
   * corners. `sided` 0 lights both faces alike (cloth).
   */
  fill(p: N, n: N, sided: N = float(1)): N {
    const q = p.add(n.mul(sided).mul(this.cell * 0.75));
    const u = this.uvw(q).clamp(0, 1);
    const d = texture3D(this.dirTexture, u).xyz;
    const len = length(d);
    const facing = max(dot(n, d.div(len.add(1e-4))), 0);
    const shape = mix(float(1), facing.mul(1.25).add(0.06), clamp(len.mul(1.15), 0, 0.94).mul(sided).mul(this.shape));
    return this.at(q).mul(this.gain).mul(1 / Math.PI).mul(shape).mul(this.openAt(q));
  }

  /** Create the fixed pool. Call once; the count never changes (no recompiles). */
  /**
   * Two lights held for an actor in a cutscene: a key and a rim. They are taken from the pool while set
   * (no new light, so no shader is rebuilt), and the rain, splashes and steam catch them too.
   */
  readonly actor: { at: N; color: N; radius: N; on: boolean }[] = [0, 1].map(() => ({ at: uniform(new THREE.Vector3()), color: uniform(new THREE.Color(0, 0, 0)), radius: uniform(8), on: false }));

  /** TSL: the actor lights' radiance at a point in the air (zero when none is set). */
  actorAt(p: N): N {
    let sum: N = vec3(0);
    for (const a of this.actor) {
      const d = length(p.sub(a.at)), w = max(float(1).sub(d.div(a.radius)), 0);
      sum = sum.add(a.color.mul(w.mul(w)).div(d.mul(d).add(1)));
    }
    return sum;
  }

  makePool(scene: THREE.Scene, tier: LookTier): void {
    for (let i = 0; i < tier.lights; i++) {
      const l = new THREE.PointLight(0xffffff, 0, 10, 2);
      this.pool.push(l);
      scene.add(l);
    }
  }

  /** Give the pool to the lamps that matter most from this camera. Lights fade out before they are re-used. */
  assign(camera: THREE.Camera, time = 0): void {
    const held = this.actor.filter(a => a.on);
    let n = this.pool.length - held.length;
    held.forEach((a, i) => {
      const p = this.pool[n + i], v = a.at.value as THREE.Vector3, col = a.color.value as THREE.Color, pk = Math.max(col.r, col.g, col.b, 1e-4);
      if (!p) return;
      p.position.copy(v);
      p.color.setRGB(col.r / pk, col.g / pk, col.b / pk);
      p.distance = a.radius.value;
      p.intensity = pk;
    });
    const lamp = this.passing;
    if (n > 0 && lamp && lamp.power > .002 && !this.out) {
      const p = this.pool[--n];
      p.position.set(lamp.x,lamp.y,lamp.z);
      p.color.setRGB(lamp.r,lamp.g,lamp.b);
      p.distance = lamp.radius;
      p.intensity = lamp.power;
    }
    if (n <= 0) return;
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
      p.intensity = this.out ? 0 : l.power * fade * fl * (this.sky && this.daylight ? this.lampLeft(this.skyAtPoint(l.x, l.y, l.z)) : 1);
    }
  }
}

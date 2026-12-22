// One overhead surface per column. A drop striking the top walk cannot also
// land on the market, catwalk and cellar stacked beneath it. The daylight
// shadow map deliberately cuts through high roofs and can't answer this.
import * as T from 'three/webgpu';
import { canvasTop } from '../core/canvas-roof';
import { CARRIAGE } from '../course/cars';
import { CARS } from '../course/car-plan';
import type { PlaceInput, PlacePart } from './place-parts';
import { abs, dot, max, step, texture, uniform, vec2 } from './tsl';

type Node = any;
const SIZE = 1024, SPAN = 256;
const rate = SIZE / SPAN;
const pixel = (m: number) => Math.floor(m * rate + SIZE / 2);
const metre = (i: number) => (i + 0.5 - SIZE / 2) / rate;

/** Which piece of a city the map holds: its middle, and the height over
 * which a roof no longer keeps the rain off. In a city 500 m high something
 * crosses nearly every column, and one bridge at the top would leave every
 * street under it dry. Rain blows in again under a roof this far up. */
export interface Window { x: number; z: number; ceiling: number }
const WHOLE: Window = { x: 0, z: 0, ceiling: Infinity };
/** m over his head that a roof still shelters him (a guess, for the look to judge) */
const SHELTERS = 60;
/** the map is made again when he has gone so far from its middle, or so far up or down (m) */
const GONE = 48, RISEN = 12;
/** parts looked at in one frame while the next map is made (two maps of 2 MB: one shown, one being made) */
const BATCH = 1500;

// Where a vertical line exits the top of a turned slab, in the slab's own
// frame. The displacement along each local axis is a linear function of y.
function exit(p: PlacePart, m: number[], dx: number, dz: number): number {
  let lo = -Infinity, hi = Infinity;
  for (let a = 0; a < 3; a++) {
    const h = a === 0 ? p.hx : a === 1 ? p.hy : p.hz;
    const d = m[4 * a] * dx + m[4 * a + 2] * dz, k = m[4 * a + 1];
    if (Math.abs(k) < 1e-6) {
      if (Math.abs(d) > h) return 0;
    } else {
      const mid = -d / k, r = h / Math.abs(k);
      lo = Math.max(lo, mid - r);
      hi = Math.min(hi, mid + r);
      if (lo > hi) return 0;
    }
  }
  return p.y + hi;
}

/** The playable stack spans -112..114, -80..122. Two bytes store
 * centimetres without requiring a filterable float texture on a phone. */
export function catchment(builds: readonly PlaceInput[], window = WHOLE): Uint8Array<ArrayBuffer> {
  const data = new Uint8Array(SIZE * SIZE * 2);
  for (const _ of catching(data, builds, window));
  return data;
}

/** The same, a batch of parts at a time. */
export function* catching(data: Uint8Array, builds: readonly PlaceInput[], window: Window): Generator<void> {
  const pixelX = (m: number) => pixel(m - window.x), pixelZ = (m: number) => pixel(m - window.z);
  let seen = 0;
  const rotation = new T.Matrix4(), q = new T.Quaternion();
  for (const b of builds) for (const p of b.parts as readonly (PlacePart & { veil?: true | 'fixed' })[]) {
    // Wide thin visibility stops stand for the fabric shop shades and train
    // canopies. Ignore invisible room bounds, handrails, wires and foliage.
    if (p.ghost && !p.canopy && !(p.veil && p.hy < .45 && Math.min(p.hx, p.hz) > .5)) continue;
    // A lantern-line mark counts its lights with luminous cylinders.
    // These placeholders can sit above the actual sagging paper bulbs.
    if (p.mark !== undefined && p.shade === 'glow' && p.drum && p.soft) continue;
    if (p.hx < .14 || p.hz < .14 || p.shade === 'plant' || p.shade === 'folk') continue;
    if (++seen % BATCH === 0) yield;
    if (p.y - p.hy > window.ceiling) continue;
    const r = p.rot, m = r ? rotation.makeRotationFromQuaternion(q.set(r.x,r.y,r.z,r.w)).elements : null;
    const reach = (i: number) => Math.abs(m![i]) * p.hx + Math.abs(m![i+4]) * p.hy + Math.abs(m![i+8]) * p.hz;
    const hx = m ? reach(0) : p.hx, hz = m ? reach(2) : p.hz;
    const x0 = Math.max(0, pixelX(p.x - hx)), x1 = Math.min(SIZE-1, pixelX(p.x + hx));
    const z0 = Math.max(0, pixelZ(p.z - hz)), z1 = Math.min(SIZE-1, pixelZ(p.z + hz));
    for (let j = z0; j <= z1; j++) {
      const dz = metre(j) + window.z - p.z;
      if (Math.abs(dz) > hz) continue;
      for (let i = x0; i <= x1; i++) {
        const dx = metre(i) + window.x - p.x;
        if (Math.abs(dx) > hx || (p.drum && !m && (dx/hx)**2 + (dz/hz)**2 > 1)) continue;
        const y = p.canopy ? canvasTop(p.canopy, p, dx, dz) : m ? exit(p, m, dx, dz) : p.y + p.hy;
        const cm = Math.round(y * 100), k = 2 * (j * SIZE + i);
        if (cm <= data[k] * 256 + data[k+1]) continue;
        data[k] = cm >> 8;
        data[k+1] = cm & 255;
      }
    }
  }
}

// Project the interpolated lid to x,z. Invert that 2D basis rather than
// assuming yaw only: the train pitches through the station approaches.
export class CarRoof {
  readonly centre = uniform(new T.Vector3(0, -1000, 0));
  readonly basis = uniform(new T.Vector4());
  readonly slope = uniform(new T.Vector2());
  private rotation = new T.Matrix4();

  follow(car?: T.Object3D) {
    const lid = CARRIAGE.lid!, centre: T.Vector3 = this.centre.value;
    if (!car) { centre.y = -1000; return; }
    centre.set(lid.x, lid.y + lid.hy, lid.z).applyQuaternion(car.quaternion).add(car.position);
    const m = this.rotation.makeRotationFromQuaternion(car.quaternion).elements;
    const det = m[0]*m[10] - m[8]*m[2];
    this.basis.value.set(m[10]/det, -m[8]/det, -m[2]/det, m[0]/det);
    this.slope.value.set(m[1], m[9]);
  }

  height(xz: Node): Node {
    const d = xz.sub(this.centre.xz), lid = CARRIAGE.lid!;
    const local = vec2(dot(d, this.basis.xy), dot(d, this.basis.zw));
    const inside = step(abs(local.x), lid.hx).mul(step(abs(local.y), lid.hz));
    return inside.mul(this.centre.y.add(dot(local, this.slope)));
  }
  at(x: number, z: number): number {
    const c: T.Vector3 = this.centre.value, a: T.Vector4 = this.basis.value, lid = CARRIAGE.lid!;
    if (c.y < 0) return 0;
    const u = a.x*(x-c.x) + a.y*(z-c.z), v = a.z*(x-c.x) + a.w*(z-c.z);
    if (Math.abs(u) > lid.hx || Math.abs(v) > lid.hz) return 0;
    return c.y + u*this.slope.value.x + v*this.slope.value.y;
  }
}

export class Showers {
  readonly amount = uniform(0);
  private data: Uint8Array<ArrayBuffer>;
  private spare: Uint8Array<ArrayBuffer> | null = null;
  private making: { window: Window; work: Generator<void> } | null = null;
  /** the middle of the map, for the shaders */
  private readonly middle = uniform(new T.Vector2());
  private window = WHOLE;
  private readonly map: T.DataTexture;
  readonly lids = CARS.map(() => new CarRoof());
  cars?: readonly { group: T.Object3D }[];

  constructor(private readonly builds: readonly PlaceInput[]) {
    this.data = catchment(builds);
    this.map = new T.DataTexture(this.data, SIZE, SIZE, T.RGFormat, T.UnsignedByteType);
    this.map.name = 'Rain catchment';
    this.map.minFilter = this.map.magFilter = T.NearestFilter;
    this.map.needsUpdate = true;
  }
  follow(): void {
    for (let i = 0; i < this.lids.length; i++) this.lids[i].follow(this.cars?.[i]?.group);
  }
  /** For a city larger than the map or many streets deep: keep the map round
   * him. Call once a frame with his feet. A street that never calls it keeps
   * the one map of the whole place, with every roof in it. */
  near(at: { x: number; y: number; z: number }): void {
    const ceiling = at.y + SHELTERS, w = this.making?.window ?? this.window;
    const far = (o: Window) => Math.max(Math.abs(at.x - o.x), Math.abs(at.z - o.z)) > GONE || Math.abs(ceiling - o.ceiling) > RISEN;
    if (far(w)) {
      const data = this.spare ??= new Uint8Array(this.data.length);
      data.fill(0);
      const window = { x: Math.round(at.x * rate) / rate, z: Math.round(at.z * rate) / rate, ceiling };
      this.making = { window, work: catching(data, this.builds, window) };
    }
    if (!this.making?.work.next().done) return;
    [this.data, this.spare] = [this.spare!, this.data];
    this.window = this.making.window; this.making = null;
    this.map.image.data = this.data; this.map.needsUpdate = true;
    this.middle.value.set(this.window.x, this.window.z);
  }
  /** The listener hears what is drawn, including a passing train. */
  at(x: number, z: number): number {
    const i = pixel(x - this.window.x), j = pixel(z - this.window.z);
    if (i < 0 || i >= SIZE || j < 0 || j >= SIZE) return 0;
    const k = 2*(j*SIZE+i), data = this.data;
    let y = (data[k]*256 + data[k+1])/100;
    for (const lid of this.lids) y = Math.max(y,lid.at(x,z));
    return y;
  }
  staticTop(xz: Node): Node {
    const at = xz.sub(this.middle).div(SPAN).add(0.5);
    const pair = texture(this.map, at).level(0).rg;
    return dot(pair, vec2(652.8, 2.55));
  }
  top(xz: Node): Node {
    let top = this.staticTop(xz);
    for (const lid of this.lids) top = max(top, lid.height(xz));
    return top;
  }
}

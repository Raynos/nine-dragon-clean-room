// Light returning through a moving paper shade onto nearby cloth. A broad
// emitter has a softer response than the point lamp at its centre. Retain
// its incident colour and average direction at two heights on the wearer.
import { Vector3, Vector4 } from 'three/webgpu';
import type { Vec } from '../core/hook';

interface Solid {
  cast(x: number, y: number, z: number, dx: number, dy: number, dz: number, max: number): { t: number } | null;
}
interface Paper extends Vec { readonly size: number; readonly heat: number }
interface Lantern { readonly at: Vec; readonly along: Vec; readonly size: number }
interface Flash extends Vec { readonly power: number; readonly tint: readonly [number, number, number] }
const dark: readonly Flash[] = [];
const scenes = new WeakMap<object, ClothLight>();
const empty = { axis: new Vector4(0, 0, 0, 0), light: new Vector3(), source: new Vector3(), burst: new Vector3() };
export function fabricAt(scene: object | null, canopy: boolean): typeof empty {
  const glow = scene && scenes.get(scene);
  return glow ? canopy ? glow.canopy : glow.coat : empty;
}

class Shade {
  readonly axis: Vector4;
  readonly light = new Vector3();
  readonly source = new Vector3();
  readonly burst = new Vector3();
  private energy = 0;
  private readonly incident = new Vector3();
  private readonly colour = new Vector3();
  constructor(private readonly height: number, canopy: boolean) {
    this.axis = new Vector4(0, 0, 0, canopy ? 1 : 0);
  }
  add(x: number, y: number, z: number, strength: number, green: number): void {
    const dy = y - this.height, r2 = x * x + dy * dy + z * z;
    const e = strength / (.95 + r2), k = e / Math.sqrt(.35 + r2);
    this.incident.x += k * x; this.incident.y += k * dy; this.incident.z += k * z;
    this.colour.x += e; this.colour.y += e * green; this.colour.z += e * (.071 + .08 * green);
  }
  // A shell has its own time envelope. Averaging it into the paper would
  // miss the ignition and turn the highlights orange on a blue flash.
  flash(x: number, y: number, z: number, f: Flash): void {
    const dy = y - this.height, r2 = x * x + dy * dy + z * z;
    const e = 17800 * f.power / (200 + r2), k = e / Math.sqrt(1 + r2);
    this.energy += e;
    this.source.x += k * x; this.source.y += k * dy; this.source.z += k * z;
    this.burst.x += e * f.tint[0]; this.burst.y += e * f.tint[1]; this.burst.z += e * f.tint[2];
  }
  resetFlash(): void {
    if (!this.energy) return;
    this.source.set(0, 0, 0); this.burst.set(0, 0, 0); this.energy = 0;
  }
  finish(k: number): void {
    const v = this.incident.multiplyScalar(1 / Math.max(.0001, this.colour.x));
    this.axis.x += (v.x - this.axis.x) * k;
    this.axis.y += (v.y - this.axis.y) * k;
    this.axis.z += (v.z - this.axis.z) * k;
    this.light.lerp(this.colour.multiplyScalar(7.4 / (1 + this.colour.x * 1.15)), k);
    this.incident.set(0, 0, 0); this.colour.set(0, 0, 0);
    if (this.energy) {
      this.source.multiplyScalar(1 / this.energy);
      this.burst.multiplyScalar(1 / (1 + .058 * this.energy));
    }
  }
}

/** Select by incident energy. Occlusion costs at most four short rays for
 * the whole school and both lantern galleries, shared across all clothing. */
export class ClothLight {
  readonly canopy = new Shade(2.66, true);
  readonly coat = new Shade(1.27, false);
  private readonly best = Array.from({ length: 4 }, () => ({ x: 0, y: 0, z: 0, power: 0, green: 0, rank: 0 }));
  private readonly last = new Vector3(Infinity, Infinity, Infinity);
  constructor(private readonly scene: object, private readonly solid: Solid) {
    scenes.set(scene, this);
  }

  private offer(x: number, y: number, z: number, power: number, green: number): void {
    const d = y - 1.84, r2 = x * x + z * z + d * d;
    if (r2 >= 49) return;
    power *= (1 - r2 / 49) ** 2;
    const rank = power / (1 + r2), a = this.best, slot = a[a.length - 1]!;
    if (rank <= slot.rank) return;
    slot.x = x; slot.y = y; slot.z = z; slot.rank = rank; slot.green = green; slot.power = power;
    let j = a.length - 1;
    while (j && a[j - 1]!.rank < rank) { a[j] = a[j - 1]!; j--; }
    a[j] = slot;
  }

  draw(dt: number, at: Vec, lanterns: readonly Lantern[], paper: readonly Paper[], flashes: readonly Flash[] = dark): void {
    const reset = (this.last.x - at.x) ** 2 + (this.last.y - at.y) ** 2 + (this.last.z - at.z) ** 2 > 4;
    this.last.set(at.x, at.y, at.z);
    if (!reset && dt <= 0) return;
    this.coat.resetFlash(); this.canopy.resetFlash();
    for (const f of flashes) {
      if (f.power <= .002) continue;
      const x = f.x - at.x, y = f.y - at.y, z = f.z - at.z, dy = y - 1.61, d = Math.hypot(x, dy, z);
      if (d > .22 && this.solid.cast(at.x, at.y + 1.61, at.z, x / d, dy / d, z / d, d - .18)) continue;
      this.coat.flash(x, y, z, f); this.canopy.flash(x, y, z, f);
    }
    for (const s of this.best) s.rank = 0;
    for (const { at: p, along, size } of lanterns) {
      // Ribs over the nose and back filter the light towards jade.
      const dx = p.x - at.x, dy = p.y - at.y, dz = p.z - at.z;
      const toward = Math.max(0, -(dx * along.x + (dy - 1.84) * along.y + dz * along.z) / Math.sqrt(1 + dx * dx + dy * dy + dz * dz));
      this.offer(dx, dy, dz, 5.6 * size * size, .234 + .42 * toward);
    }
    for (const w of paper) if (w.heat > 0) this.offer(w.x - at.x, w.y - at.y, w.z - at.z, .66 * w.heat * w.size ** 2, .356);
    for (const s of this.best) {
      if (!s.rank) break;
      const dy = s.y - 1.61, d = Math.hypot(s.x, dy, s.z);
      if (d > .22 && this.solid.cast(at.x, at.y + 1.61, at.z, s.x / d, dy / d, s.z / d, d - .18)) continue;
      this.coat.add(s.x, s.y, s.z, s.power, s.green);
      this.canopy.add(s.x, s.y, s.z, s.power, s.green);
    }
    const k = reset ? 1 : 1 - Math.exp(-15 * dt);
    this.coat.finish(k); this.canopy.finish(k);
  }

  /** The district can stay loaded behind an interior or a cutaway. */
  cover(): void {
    if (!Number.isFinite(this.last.x)) return;
    this.last.set(Infinity, Infinity, Infinity);
    this.coat.resetFlash(); this.canopy.resetFlash();
    this.coat.finish(1); this.canopy.finish(1);
  }

  end(): void {
    if (scenes.get(this.scene) === this) scenes.delete(this.scene);
  }
}

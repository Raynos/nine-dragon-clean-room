// Light returning through a moving paper shade onto nearby cloth. A broad
// emitter has a softer response than the point lamp at its centre. Retain
// its incident colour and average direction at two heights on the wearer.
import { type Object3D, Vector3, Vector4 } from 'three/webgpu';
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

/** The three levels of a resident's mesh share their parent's light. */
export function onStreet(scene: object | null, object: Object3D | null): typeof empty {
  const glow = scene && scenes.get(scene);
  return glow && object ? glow.resident(object.parent ?? object) : empty;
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

// The square can carry dozens of lanterns. A resident sees the two with
// most incident energy and the strongest shell. Recheck shelter as either
// end of the ray moves, and periodically for a moving awning.
class Sight {
  private readonly eye = new Vector3();
  private readonly source = new Vector3();
  private until = -1;
  private clear = false;
  sees(world: Solid, time: number, at: Vector3, x: number, y: number, z: number): boolean {
    if (time < this.until && at.distanceToSquared(this.eye) < .04 &&
        (x + at.x - this.source.x) ** 2 + (y + at.y - this.source.y) ** 2 + (z + at.z - this.source.z) ** 2 < .16) return this.clear;
    this.eye.copy(at); this.source.set(x + at.x, y + at.y, z + at.z);
    this.until = time + .12;
    const dy = y - 1.5, d = Math.hypot(x, dy, z);
    this.clear = d <= .22 || !world.cast(at.x, at.y + 1.5, at.z, x / d, dy / d, z / d, d - .18);
    return this.clear;
  }
}

class Neighbour {
  readonly lamp = [new Sight(), new Sight()];
  readonly sky = new Sight();
  readonly shade = new Shade(1.5, false);
  readonly at = new Vector3();
  when = -1;
  private ready = 0;
  private until = 0;
  private peak = 0;

  // On a resident the spare component carries pupil contraction. A short
  // flash has passed by the time the iris starts to close. The two meshes
  // share one response so a change of distance cannot reset the eyes.
  adapt(time: number, dt: number, reset: boolean, x: number, z: number): void {
    const { axis, light, burst, source } = this.shade;
    if (reset) { this.peak = this.until = axis.w = 0; }
    const lamp = Math.max(0, .21 + .79 * (axis.x * x + axis.z * z));
    const shell = Math.max(0, .21 + .79 * (source.x * x + source.z * z));
    const energy = lamp * (.21 * light.x + .72 * light.y + .07 * light.z)
      + shell * (.21 * burst.x + .72 * burst.y + .07 * burst.z);
    const level = energy / (.86 + energy);
    if (level > .04 && level >= this.peak) {
      if (!this.peak) this.ready = time + .2;
      this.peak = level;
      this.until = time + .75;
    } else if (time >= this.until) this.peak = level > .04 ? level : 0;
    if (!this.peak && axis.w < .001) { axis.w = 0; return; }
    const aim = time < this.ready ? 0 : this.peak;
    axis.w += (aim - axis.w) * (1 - Math.exp(-(aim > axis.w ? 5.5 : .88) * dt));
  }
}

/** Select by incident energy. Occlusion costs at most four short rays for
 * the whole school and both lantern galleries, shared across all clothing. */
export class ClothLight {
  readonly canopy = new Shade(2.66, true);
  readonly coat = new Shade(1.27, false);
  private readonly best = Array.from({ length: 4 }, () => ({ x: 0, y: 0, z: 0, power: 0, green: 0, rank: 0 }));
  private readonly neighbours = new WeakMap<Object3D, Neighbour>();
  private clock = 0;
  private lanterns: readonly Lantern[] = [];
  private paper: readonly Paper[] = [];
  private shell: Flash | null = null;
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

  private gather(at: Vec): void {
    for (const s of this.best) s.rank = 0;
    for (const { at: p, along, size } of this.lanterns) {
      // Ribs over the nose and back filter the light towards jade.
      const dx = p.x - at.x, dy = p.y - at.y, dz = p.z - at.z;
      if (dx * dx + dz * dz > 49) continue;
      const toward = Math.max(0, -(dx * along.x + (dy - 1.84) * along.y + dz * along.z) / Math.sqrt(1 + dx * dx + dy * dy + dz * dz));
      this.offer(dx, dy, dz, 5.6 * size * size, .234 + .42 * toward);
    }
    for (const w of this.paper) if (w.heat > 0) this.offer(w.x - at.x, w.y - at.y, w.z - at.z, .66 * w.heat * w.size ** 2, .356);
  }

  resident(body: Object3D): typeof empty {
    if (!Number.isFinite(this.last.x)) return empty;
    let actor = this.neighbours.get(body);
    if (!actor) { actor = new Neighbour(); this.neighbours.set(body, actor); }
    const { at, shade } = actor;
    if (actor.when === this.clock) return shade;
    const m = body.matrixWorld.elements, dt = this.clock - actor.when;
    const reset = dt > .25 || (at.x - m[12]) ** 2 + (at.y - m[13]) ** 2 + (at.z - m[14]) ** 2 > 1;
    at.setFromMatrixPosition(body.matrixWorld); actor.when = this.clock;
    this.gather(at);
    for (let i = 0; i < actor.lamp.length; i++) {
      const s = this.best[i]!;
      if (s.rank < .001) break;
      if (actor.lamp[i]!.sees(this.solid, this.clock, at, s.x, s.y, s.z)) shade.add(s.x, s.y, s.z, s.power, s.green);
    }
    shade.resetFlash();
    const f = this.shell;
    if (f) {
      const x = f.x - at.x, y = f.y - at.y, z = f.z - at.z;
      if (actor.sky.sees(this.solid, this.clock, at, x, y, z)) shade.flash(x, y, z, f);
    }
    shade.finish(reset ? 1 : 1 - Math.exp(-15 * dt));
    actor.adapt(this.clock, dt, reset, m[8], m[10]);
    return shade;
  }

  draw(dt: number, at: Vec, lanterns: readonly Lantern[], paper: readonly Paper[], flashes: readonly Flash[] = dark): void {
    const reset = (this.last.x - at.x) ** 2 + (this.last.y - at.y) ** 2 + (this.last.z - at.z) ** 2 > 4;
    this.last.set(at.x, at.y, at.z);
    if (!reset && dt <= 0) return;
    this.clock += reset ? 1 : dt;
    this.lanterns = lanterns; this.paper = paper; this.shell = null;
    this.coat.resetFlash(); this.canopy.resetFlash();
    for (const f of flashes) {
      if (f.power <= .002) continue;
      if (!this.shell || f.power > this.shell.power) this.shell = f;
      const x = f.x - at.x, y = f.y - at.y, z = f.z - at.z, dy = y - 1.61, d = Math.hypot(x, dy, z);
      if (d > .22 && this.solid.cast(at.x, at.y + 1.61, at.z, x / d, dy / d, z / d, d - .18)) continue;
      this.coat.flash(x, y, z, f); this.canopy.flash(x, y, z, f);
    }
    this.gather(at);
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

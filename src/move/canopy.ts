import type { Vec } from '../core/hook';
import { clamp, damp, lerp, smooth } from '../core/rng';
import { M } from '../metrics';

/** From the crown to the outside edge of the cloth in metres. */
export const RIB = { radius: .88, drop: .27, fold: 1.14 } as const;

/** Raise the shaft past his brow, then release the runner. */
export function spread(seconds: number): number {
  return seconds < .094 ? 0 : .025 + .975 * smooth(.154, .318, seconds);
}

/** Project the turning rib onto the horizontal plane just as the mesh
 * does. The air acts on the disc swept out by its tip. */
export function openingArea(seconds: number): number {
  const open = spread(seconds);
  if (!open) return 0;
  const angle = (1 - open) * RIB.fold;
  const radius = Math.cos(angle) - Math.sin(angle) * RIB.drop / RIB.radius;
  return radius * radius;
}

/** In the well, only part of the rising column reaches the folded
 * silhouette. Use a third of the broadside drag area while tucked, then
 * ease into the city's speed limit. The same step runs through the reach. */
export function tucked(speed: number, lift: number): number {
  const wind = lift * .5, flow = (wind - speed) / M.topSpeed;
  const fall = M.gravityDown * (1 - flow * Math.abs(flow) / 3);
  return Math.max(speed - fall * M.tick, damp(speed, wind - M.topSpeed, 14, M.tick));
}

/** The ribs give under load. The last fifth of the available braking
 * takes progressively more pressure, down to the ordinary glide response
 * as soon as the two speeds are close. */
export function unfurl(speed: number, glide: number, lift: number, seconds: number): number {
  const ceiling = M.gravityDown * M.tick, give = ceiling * .2, excess = glide - speed - (ceiling - give);
  const held = excess <= 0 ? glide : speed + ceiling - give * Math.exp(-excess / give);
  return lerp(tucked(speed, lift), held, openingArea(seconds));
}

/** Kang's umbrella. The ribs lag the handle in a turn. Take the
 * difference in velocity over a short interval rather than dividing
 * adjacent pictures by dt (the controller advances at fixed steps). */
export class Canopy {
  private x = 0;
  private y = 0;
  private z = 0;
  private time = 0;
  private rest = 0;
  private loaded = false;
  /** Fraction of a fast crossing, and tension from the change of course. */
  flow = 0;
  load = 0;
  lagX = 0;
  lagZ = 0;
  snap = 0;

  fold(): void {
    this.time = this.flow = this.load = this.rest = this.lagX = this.lagZ = this.snap = 0;
    this.loaded = false;
  }
  /** True just as a new load bends the ribs. */
  open(dt: number, v: Vec): boolean {
    if (dt <= 0) return false;
    if (this.time === 0) { this.x = v.x; this.y = v.y; this.z = v.z; }
    this.time += dt;
    this.rest -= dt;
    const k = 1 - Math.exp(-dt * 4.7);
    const dx = v.x - this.x, dy = v.y - this.y, dz = v.z - this.z;
    this.lagX = clamp(dx / 4, -1, 1);
    this.lagZ = clamp(dz / 4, -1, 1);
    this.x += dx * k; this.y += dy * k; this.z += dz * k;
    const horizontal = Math.hypot(v.x, v.z) / M.glideSpeed;
    const vertical = clamp(Math.abs(v.y) / M.glideSink, 0, 2.5);
    const speed = Math.hypot(horizontal, .38 * vertical);
    this.flow += (clamp(speed, 0, 1.34) - this.flow) * (1 - Math.exp(-dt * 8));
    this.load = clamp(Math.hypot(dx, 1.4 * dy, dz) / 3.6, 0, 1);
    this.snap *= Math.exp(-dt * 5.7);
    if (this.load < .26) this.loaded = false;
    if (this.loaded || this.load < .5) return false;
    this.loaded = true;
    if (this.time < .53 || this.rest > 0) return false;
    this.snap = this.load;
    this.rest = .86;
    return true;
  }
}

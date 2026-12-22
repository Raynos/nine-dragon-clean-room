// A safety line, for whoever works high up and must not die of a throw: clipped to a point behind them, it runs out, holds,
// and after a moment they haul themselves back up. The rule of who dies of a fall is falls.ts's, the same as for the hero.
import type { Vec } from '../core/hook';
import { clamp } from '../core/rng';
import { M } from '../metrics';

/** seconds they hang before they climb, and how fast that goes (m/s) */
const HANGS = 1.6, HAULS = 2.4;

export class SafetyLine {
  /** hanging on it now */
  held = false;
  /** false: he hauls himself up no more, and hangs there until somebody else does something about it */
  climbs = true;
  /** how soon he hangs still: what goes across dies away by e^-(this) a second. Less of it is a longer swing */
  swings = 1.6;
  private t = 0;
  /**
   * `at`: where it is clipped, on the floor they belong on. `slack`: how far they may go from there (m).
   * `outside`: puts a place that is under that floor out beyond its edge, for a line hangs over the edge and nobody swings in below
   * it, to climb into the floor from beneath. Leave it out where the wall goes straight down.
   */
  constructor(readonly at: Vec, readonly slack = 5, private readonly outside?: (p: Vec) => void) {}

  /**
   * Once a tick, after the body has moved. In the air, at the end of the line, `p` and `v` are put right and it is `held`.
   * Then up again to the clip. Answers 'up' in the tick they stand there.
   */
  tick(p: Vec, v: Vec, grounded: boolean): 'free' | 'held' | 'up' {
    const { at } = this;
    if (grounded && !this.held) { this.t = 0; return 'free'; }
    const dx = p.x - at.x, dy = p.y - at.y, dz = p.z - at.z, d = Math.hypot(dx, dy, dz);
    if (!this.held) {
      if (d < this.slack || dy > -1) return 'free';
      this.held = true; this.t = 0;
    }
    this.t += M.tick;
    if (this.t < HANGS || !this.climbs) {
      // out to its end and no further: what goes outward is lost, what goes across swings on
      const k = Math.max(1, d / this.slack), nx = dx / d, ny = dy / d, nz = dz / d, out = v.x * nx + v.y * ny + v.z * nz;
      p.x = at.x + dx / k; p.y = at.y + dy / k; p.z = at.z + dz / k;
      if (out > 0) { v.x -= nx * out; v.y -= ny * out; v.z -= nz * out; }
      const drag = Math.exp(-this.swings * M.tick); v.x *= drag; v.z *= drag;
      this.outside?.(p);
      return 'held';
    }
    // up the wall, and in over the edge
    v.x = v.y = v.z = 0;
    // (its own weight takes a little off in every tick)
    if (p.y < at.y) { p.y = Math.min(at.y + 0.05, p.y + HAULS * M.tick); this.outside?.(p); }
    else {
      p.y = at.y + 0.05;
      const l = Math.hypot(at.x - p.x, at.z - p.z), k = clamp((HAULS * M.tick) / Math.max(1e-6, l), 0, 1);
      p.x += (at.x - p.x) * k; p.z += (at.z - p.z) * k;
      if (l < 0.15) { this.held = false; this.t = 0; return 'up'; }
    }
    return 'held';
  }
}

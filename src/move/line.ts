// A safety line, for whoever works high up and must not die of a throw: clipped to a point behind them, it runs out, holds,
// and after a moment they haul themselves back up. The rule of who dies of a fall is falls.ts's, the same as for the hero.
import type { Vec } from '../core/hook';
import { clamp } from '../core/rng';
import { M } from '../metrics';

/** seconds they hang before they climb, and how fast that goes (m/s) */
const HANGS = 1.6, HAULS = 2.4;

export class SafetyLine {
  /** Where the rope rides over the upper pipe on a guarded roof. */
  guide?: Vec & { inset: number };
  /** Horizontal clearance from the wall under the handrail. */
  wall(p: Vec): number | undefined {
    const { guide, at } = this;
    if (!guide) return undefined;
    const x = guide.x - at.x, z = guide.z - at.z;
    return Math.max(0, ((p.x - guide.x) * x + (p.z - guide.z) * z) / Math.hypot(x, z) - guide.inset);
  }
  /** hanging on it now */
  held = false;
  /** false: he hauls himself up no more, and hangs there until somebody else does something about it */
  climbs = true;
  /** how soon he hangs still: what goes across dies away by e^-(this) a second. Less of it is a longer swing */
  swings = 1.6;
  private t = 0;
  /** Horizontal distance to swing inside once his knees clear the pipe. */
  private crossing = 0;
  /** Phase of the vault from the moment the pipe comes within reach. */
  over?: number;
  /** The jerk at the belt dies away after the safety line runs out. */
  get tremor(): number { return this.held ? Math.exp(-this.t * 4) * Math.sin(this.t * 36) : 0; }
  /**
   * `at`: where it is clipped, on the floor they belong on. `slack`: how far they may go from there (m).
   * `outside`: puts a place that is under that floor out beyond its edge, for a line hangs over the edge and nobody swings in below
   * it, to climb into the floor from beneath. Leave it out where the wall goes straight down.
   */
  constructor(readonly at: Vec, readonly slack = 5, private readonly outside?: (p: Vec) => void) {}

  /**
   * Once a tick, after the body has moved. In the air, at the end of the line, `p` and `v` are put right and it is `held`.
   * Then up again to the clip. Answers 'up' as they come back inside.
   */
  tick(p: Vec, v: Vec, grounded: boolean): 'free' | 'held' | 'up' {
    const { at, guide } = this, pivot = guide ?? at;
    this.over = undefined;
    if (grounded && !this.held) { this.t = 0; return 'free'; }
    // The rail takes his weight at belt height. Measure the vertical
    // drop of his feet from the deck and the swing from the guide.
    const dx = p.x - pivot.x, dy = p.y - at.y, dz = p.z - pivot.z, d = Math.hypot(dx, dy, dz);
    if (!this.held) {
      if (d < this.slack || dy > (guide ? 0 : -1)) return 'free';
      this.held = true; this.t = 0; this.crossing = 0;
    }
    this.t += M.tick;
    // He starts hauling sooner to make the extra pull over the pipe
    // within the same recovery window as a man on an open roof.
    const pull = guide ? Math.max(.7, HANGS - (guide.y - at.y) / HAULS) : HANGS;
    if (this.t < pull || !this.climbs) {
      // out to its end and no further: what goes outward is lost, what goes across swings on
      const k = Math.max(1, d / this.slack), nx = dx / d, ny = dy / d, nz = dz / d, out = v.x * nx + v.y * ny + v.z * nz;
      p.x = pivot.x + dx / k; p.y = at.y + dy / k; p.z = pivot.z + dz / k;
      if (out > 0) { v.x -= nx * out; v.y -= ny * out; v.z -= nz * out; }
      const drag = Math.exp(-this.swings * M.tick); v.x *= drag; v.z *= drag;
      this.outside?.(p);
      return 'held';
    }
    // up the wall, and in over the edge
    v.x = v.y = v.z = 0;
    // Bring his knees above the handrail before he swings inside. The
    // last step down to the deck belongs to gravity after he lets go.
    const top = guide ? guide.y + M.bodySkin : at.y + .05;
    if (guide && !this.crossing) {
      const step = HAULS * M.tick, k = Math.min(1, step / Math.max(step, top - p.y));
      p.x -= dx * k; p.z -= dz * k;
      p.y = Math.min(top, p.y + step);
      this.outside?.(p);
      if (top - p.y <= 1.6) this.over = .64 * (1 - (top - p.y) / 1.6);
      if (p.y >= top) this.crossing = Math.max(.04, Math.hypot(at.x - p.x, at.z - p.z));
    } else if (!guide && p.y < at.y) { p.y = Math.min(top, p.y + HAULS * M.tick); this.outside?.(p); }
    else {
      p.y = top;
      const l = Math.hypot(at.x - p.x, at.z - p.z), k = clamp((HAULS * M.tick) / Math.max(1e-6, l), 0, 1);
      p.x += (at.x - p.x) * k; p.z += (at.z - p.z) * k;
      if (guide) {
        // Keep the lift of the last pull as he turns it into a vault.
        // At the far side his knees tuck for the drop to the deck.
        const across = clamp(1 - (l - HAULS * M.tick) / this.crossing, 0, 1);
        p.y += this.crossing * across * (1 - across) ** 2;
        this.over = .64 + .36 * across;
      }
      if (l < (guide ? .04 : .15)) { this.held = false; this.crossing = 0; this.t = 0; this.over = undefined; return 'up'; }
    }
    return 'held';
  }
}

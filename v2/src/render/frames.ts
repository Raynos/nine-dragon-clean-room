// The frame governor, the fixed-step clock and the frame statistics. Plain numbers: tested headless.
import { M } from '../metrics';

/** how early a display's beat may come and still count (ms) */
const SLACK = 2;

/** Holds a display of any refresh rate to the tier's frame rate: a steady 30 beats an uneven 45. */
export class FrameGovernor {
  private readonly gap: number;
  private next = -Infinity;
  constructor(fps: number) { this.gap = 1000 / fps; }

  /** is a frame due at `now` (ms)? Ask once per display beat and draw when it says so. */
  due(now: number): boolean {
    const early = this.next - now;
    if (early > SLACK) return false;
    // on time: keep the beat. Early, or late by a whole frame: take the display's beat as the new one.
    this.next = early > 0 || early < -this.gap ? now + this.gap : this.next + this.gap;
    return true;
  }
}

/** Real time cut into ticks of M.tick, so the hero moves alike at any frame rate. */
export class TickClock {
  private left = 0;
  /** ticks to run for a frame `dt` seconds after the last; a long stall is dropped, not caught up */
  advance(dt: number): number {
    this.left += Math.min(Math.max(dt, 0), 0.1);
    const n = Math.floor(this.left / M.tick + 1e-6);
    this.left = Math.max(0, this.left - n * M.tick);
    return n;
  }
  /** how far the frame is from the last tick toward the next, 0..1 */
  get between(): number { return Math.min(1, this.left / M.tick); }
}

export interface FrameReading { now: number; avg: number; worst: number; late: number; span: number }
/** Gaps between drawn frames over the last 10 s. */
export class FrameStats {
  private gaps: number[] = [];
  private sum = 0;
  private prev = 0;
  constructor(private fps: number) {}

  add(now: number): void {
    if (this.prev) { this.gaps.push(now - this.prev); this.sum += now - this.prev; }
    this.prev = now;
    while (this.sum > 10_000) this.sum -= this.gaps.shift()!;
  }
  /** a trip to the background is not a slow frame */
  reset(): void { this.gaps.length = this.sum = this.prev = 0; }

  /** fps over the last second and the last 10 s, the worst gap (ms), frames late by a quarter or more */
  read(): FrameReading | null {
    const g = this.gaps;
    if (g.length < 5) return null;
    let t = 0, n = 0;
    for (let i = g.length - 1; i >= 0 && t < 1000; i--) { t += g[i]; n++; }
    const limit = 1250 / this.fps;
    return { now: (1000 * n) / t, avg: (1000 * g.length) / this.sum, worst: Math.max(...g), late: g.filter((x) => x > limit).length, span: this.sum / 1000 };
  }
}

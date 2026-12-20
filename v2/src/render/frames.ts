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

/**
 * Holds the frame rate by the number of pixels, and only by that: the one thing that costs the card most and shows least.
 * It goes down when frames come late and the card is the reason, at once to what the card can do, within a second. It goes
 * back up a step at a time, while the picture moves and nobody can tell; a step the card could not carry is tried again
 * later and later, so the picture never swings between two sizes.
 */
export class PixelGovernor {
  /** parts of the full pixel ratio (the eye sees one step of these in a still picture only with the two side by side) */
  static readonly STEPS = [1, 0.9, 0.8, 0.71, 0.63, 0.56] as const;
  /** (ms) what is looked at to go down; how long nothing is judged after a change; before going up, at first and at most */
  static readonly LOOK = 700; static readonly SETTLE = 300; static readonly WAIT = 15_000; static readonly LONGEST = 240_000;
  step = 0;
  private readonly gap: number;
  private seen: { gap: number; late: boolean }[] = [];
  /** (ms) since the last change, and since the last change or late frame */
  private since = PixelGovernor.SETTLE;
  private calm = 0;
  /** how long to be calm before a step up to each size: a size the card could not carry is asked for three times as late */
  private readonly wait: number[] = PixelGovernor.STEPS.map(() => PixelGovernor.WAIT);
  /** the last change was a step up, and has not proved itself yet */
  private tried = false;
  constructor(fps: number) { this.gap = 1000 / fps; }

  get scale(): number { return PixelGovernor.STEPS[this.step]; }
  /** something other than play was on the screen: nothing of it counts */
  forget(): void { this.seen.length = 0; }

  /**
   * Once a drawn frame: `gap` since the one before (ms), `own` the main thread's time in it, `card` from handing the last
   * finished frame to the card until it was done (null: not known), `moving` if the view moves. True: the scale is another one now.
   */
  frame(gap: number, own: number, card: number | null, moving: boolean): boolean {
    // (a trip to the background, or something built: no word on the card)
    if (gap > 400) { this.forget(); return false; }
    this.since += gap;
    this.calm = gap > this.gap * 1.35 ? 0 : this.calm + gap;
    if (this.since < PixelGovernor.SETTLE) return false;
    // a late frame is the card's when it is still busy with a frame well after the next was due; not knowing, when the main
    // thread was not
    this.seen.push({ gap, late: gap > this.gap * 1.35 && (card === null ? own < this.gap * 0.7 : card > this.gap * 1.25) });
    let span = 0, n = 0;
    for (let i = this.seen.length - 1; i >= 0 && span < PixelGovernor.LOOK; i--) { span += this.seen[i].gap; n++; }
    if (span < PixelGovernor.LOOK) return false;
    this.seen.splice(0, this.seen.length - n);
    if (this.seen.filter((f) => f.late).length >= 3) {
      if (this.step === PixelGovernor.STEPS.length - 1) return false;
      // as many pixels as fit, with a tenth to spare, and one step at the least
      const fit = this.scale * Math.sqrt((this.gap * 0.9) / (span / n));
      let to = this.step + 1;
      while (to < PixelGovernor.STEPS.length - 1 && PixelGovernor.STEPS[to] > fit) to++;
      if (this.tried) this.wait[this.step] = Math.min(this.wait[this.step] * 3, PixelGovernor.LONGEST);
      return this.go(to, false);
    }
    if (this.tried && this.since > PixelGovernor.WAIT * 2) this.tried = false;
    if (this.step && moving && this.calm > this.wait[this.step - 1]) return this.go(this.step - 1, true);
    return false;
  }
  private go(step: number, tried: boolean): true { this.step = step; this.tried = tried; this.since = this.calm = 0; this.forget(); return true; }
}

/** Real time cut into ticks of M.tick, so the hero moves alike at any frame rate. */
export class TickClock {
  private left = 0;
  private recovery = 0;
  /** ticks to run for a frame `dt` seconds after the last; a long stall is dropped, not caught up */
  advance(dt: number, framed = false): number {
    // The soundtrack keeps time through a shader stall. During a directed
    // shot, recover one tick per frame until the mouth catches up. Retain
    // the six-tick budget and never carry debt into movement or a pause.
    const step = Math.min(Math.max(dt, 0), 0.1);
    if (!framed || dt <= 0 || dt > .35) this.recovery = 0;
    else this.recovery = Math.min(.25, this.recovery + (dt - step));
    const extra = Math.min(this.recovery, M.tick, .1 - step);
    this.recovery -= extra;
    this.left += step + extra;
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

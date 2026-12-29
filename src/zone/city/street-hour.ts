// The hero can have one hour held while the city keeps playing. A capture may fix the time of the picture only.
import { DAWN_OF_IT } from '../clock';

/** About 0.6 s between ordinary updates. Setting the sun also invalidates its shadow. */
const STEP = 0.005;
const norm = (hour: number) => (hour + 24) % 24;

export class StreetHour {
  now: number;
  private readonly fixed: boolean;
  constructor(private readonly read: (() => number) | undefined, capture: string | null) {
    const number = capture?.trim() ? Number(capture) : NaN;
    this.fixed = number >= 0 && number <= 24;
    this.now = this.fixed ? number % 24 : read?.() ?? DAWN_OF_IT;
  }
  /** The undressed city has only two baked skies. The streets interpolate every hour. */
  get plain(): 'noon' | 'evening' { return this.now > 8 && this.now < 16 ? 'noon' : 'evening'; }
  tick(dt: number): boolean {
    if (this.fixed || !this.read || !(dt > 0)) return false;
    const target = this.read(), gap = (target - this.now + 36) % 24 - 12;
    if (!Number.isFinite(gap) || Math.abs(gap) < STEP) return false;
    // A held hour blends in or out in at most two seconds, taking the short route across midnight.
    const move = 6 * Math.min(dt, 0.1);
    this.now = Math.abs(gap) <= move ? target : norm(this.now + Math.sign(gap) * move);
    return true;
  }
}

// Keep a short history for the quest log. Only the most recent entry can
// appear on the street. A tally can move to the end without a second copy.
export const NOTICE_SECONDS = 2.5;
const HISTORY = 32;
export class Notices<T> {
  private readonly lines: T[] = [];
  private latest: T | null = null;
  private until = 0;
  /** One reply to the player's hand may wait for its own district name to fade. */
  private waiting: { street: string; until: number } | null = null;

  get entries(): readonly T[] { return this.lines; }

  add(line: T, now: number, afterArrival?: string): void {
    this.remove(line);
    this.lines.push(line);
    if (this.lines.length > HISTORY) this.lines.shift();
    this.latest = line;
    this.until = now + NOTICE_SECONDS;
    this.waiting = afterArrival ? { street: afterArrival, until: this.until + .65 } : null;
  }

  remove(line: T): void {
    const i = this.lines.indexOf(line);
    if (i >= 0) this.lines.splice(i, 1);
    if (this.latest === line) { this.latest = null; this.waiting = null; }
  }

  current(now: number, calm: number, banner: boolean, street?: string): T | null {
    if (this.waiting) {
      if (this.waiting.street !== street || calm < 2 || now > this.waiting.until) {
        this.waiting = null; this.latest = null;
        return null;
      }
      if (banner) return null;
      this.waiting = null;
      this.until = now + NOTICE_SECONDS;
    }
    return now < this.until && calm >= 2 && !banner ? this.latest : null;
  }
}

/** Even at full strength keep the meters in view for a moment after a fight.
 * The keys and the always-show preference can each reveal them on demand. */
export function metersNeeded(calm: number, hp: number, maxHp: number, breath: number, maxBreath: number, winded: boolean, always: boolean): boolean {
  return always || calm < NOTICE_SECONDS || winded || hp < maxHp || breath < maxBreath;
}

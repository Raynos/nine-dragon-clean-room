// Keep a short history for the quest log. Only the most recent entry can
// appear on the street. A tally can move to the end without a second copy.
export const NOTICE_SECONDS = 2.5;
const HISTORY = 32;
export class Notices<T> {
  private readonly lines: T[] = [];
  private latest: T | null = null;
  private until = 0;

  get entries(): readonly T[] { return this.lines; }

  add(line: T, now: number): void {
    this.remove(line);
    this.lines.push(line);
    if (this.lines.length > HISTORY) this.lines.shift();
    this.latest = line;
    this.until = now + NOTICE_SECONDS;
  }

  remove(line: T): void {
    const i = this.lines.indexOf(line);
    if (i >= 0) this.lines.splice(i, 1);
    if (this.latest === line) this.latest = null;
  }

  current(now: number, calm: number, banner: boolean): T | null {
    return now < this.until && calm >= 2 && !banner ? this.latest : null;
  }
}

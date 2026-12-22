// The counter he is given: a click a head. It goes on from what it said, mission after mission, and only data says what
// it starts at (Step.counts).
import type { CounterSave } from './parts/counter';
import type { LookedSave } from './parts/looked';
import type { Count } from './quest';

export class Counter {
  private ears: ((line: string, n: number) => void)[] = [];
  constructor(readonly save: CounterSave) {}
  /** told of every change: the click is a sound, too */
  onClick(f: (line: string, n: number) => void): void { this.ears.push(f); }
  of(line: string): number | null { return this.save.on[line] ?? null; }
  pencil(line: string): number | null { return this.save.pencil[line] ?? null; }
  /** one through the door. Less than nothing: somebody turned it back */
  click(line: string, by = 1): number { return this.set(line, (this.of(line) ?? 0) + by); }
  private set(line: string, n: number): number {
    this.save.on[line] = Math.max(0, n);
    // (what is reached needs no pencil)
    if ((this.pencil(line) ?? Infinity) <= n) delete this.save.pencil[line];
    for (const f of this.ears) f(line, this.save.on[line]);
    return this.save.on[line];
  }
  move(c: Count): void {
    if (c.to !== undefined) this.set(c.line, c.to);
    if (c.by !== undefined) this.click(c.line, c.by);
    if (c.pencil !== undefined) this.save.pencil[c.line] = c.pencil;
  }
}

export class Looked {
  constructor(readonly save: LookedSave) {}
  has(at: string): boolean { return this.save.at.includes(at); }
  add(at: string): void { if (!this.has(at)) this.save.at.push(at); }
}

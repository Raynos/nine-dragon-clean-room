// Dark windows that he lights by hand, one after the other, and that stay lit for good (src/zone/open/windows.ts). Which there are is a district's own
// data: src/districts/<id>/windows.ts exports `windows`.
import type { Vec } from '../core/hook';

/** `id` is in the save: one that is out is never given to another. `show`: the name the district's look knows it by, `lit` */
export interface Window { id: string; at: Vec; show: string }
export interface Windows { all: readonly Window[]; /** what presses the button */ word: string; /** when the last one burns: what the look shows then, `on`, and what he reads */ last: { show: string; name: string; text: string } }

/** A look that is not there yet says no, and is asked again, every so many seconds */
const EVERY = 0.5;
export class Lit {
  private readonly shown = new Set<string>(); private wait = 0;
  constructor(private readonly w: Windows, private readonly kept: string[], private readonly show: (name: string, how: string) => boolean) {}
  get dark(): readonly Window[] { return this.w.all.filter((x) => !this.kept.includes(x.id)); }
  get many(): number { return this.w.all.length - this.dark.length; }
  /** true: it was dark until now */
  light(x: Window): boolean { if (this.kept.includes(x.id)) return false; this.kept.push(x.id); if (this.show(x.show, 'lit')) this.shown.add(x.id); return true; }
  tick(dt: number): void {
    if ((this.wait -= dt) > 0) return; this.wait = EVERY; const { all, last } = this.w;
    // (as they were when he left: burning, not catching)
    for (const x of all) if (this.kept.includes(x.id) && !this.shown.has(x.id) && this.show(x.show, 'burning')) this.shown.add(x.id);
    if (!this.dark.length && !this.shown.has('') && this.show(last.show, 'on')) this.shown.add('');
  }
}

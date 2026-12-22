// When the saves are written: at every goal, at every thing won, now and then, and when the page goes away.
import type { Visit } from './visit';
import type { Kept } from './saves';

/** at least this often (s) */
const EVERY = 20;
type Page = Pick<Window, 'addEventListener' | 'removeEventListener'> & { document: Pick<Document, 'addEventListener' | 'removeEventListener' | 'visibilityState'> };

export class Keeper {
  private t = 0;
  private due = false;
  private readonly off: (() => void)[] = [];
  /** the last answer, for the menu to say that nothing is being kept */
  last: Kept = 'kept';
  constructor(private readonly visit: Visit, page: Page | null = typeof window === 'undefined' ? null : window) {
    // (at the end of the tick, once everybody has been paid)
    visit.quests.onEvent(() => this.soon());
    if (!page) return;
    const hide = (): void => { if (page.document.visibilityState === 'hidden') this.now(); }, go = (): void => { this.now(); };
    const other = (e: StorageEvent): void => { if (e.key === visit.city.file.key) visit.city.file.sync(); };
    page.document.addEventListener('visibilitychange', hide); page.addEventListener('pagehide', go); page.addEventListener('storage', other);
    this.off.push(() => { page.document.removeEventListener('visibilitychange', hide); page.removeEventListener('pagehide', go); page.removeEventListener('storage', other); });
  }
  /** something was won, bought or put on */
  soon(): void { this.due = true; }
  /** after everything else in the tick */
  tick(dt: number): void { if ((this.t += dt) >= EVERY || this.due) this.now(); }
  now(): Kept { this.t = 0; this.due = false; return (this.last = this.visit.keep()); }
  /** he goes to the menu, or another hero comes in */
  stop(): void { this.now(); for (const f of this.off) f(); }
}

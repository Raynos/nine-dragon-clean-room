// A new version goes out while he plays, and the files of his own are no longer there: the next district, person or mission can't come any more. Then the page opens
// itself again where he stands, as soon as nothing goes on. Only if the site really has a newer page: without a network, or while the server is just busy, that would
// take the game away from him for nothing (src/zone/city/again.ts asks again for those).

/** the script a start page begins with, by the name the build gave it: another one is another version */
export const begun = (html: string): string | null => /<script[^>]*\ssrc="[^"]*\/assets\/([^"/]+\.js)"/.exec(html)?.[1] ?? null;

export interface Site {
  /** the name of the script this page began with. Null where nothing is built: then there is no newer one */ readonly own: string | null;
  /** the start page as the server has it now */ page(): Promise<string>;
  /** what the browser keeps for this tab */ readonly shelf: Pick<Storage, 'getItem' | 'setItem'> | null;
  /** ms */ now(): number; rest(ms: number): Promise<unknown>;
}
const KEY = 'one.newer', /** ms: not again before that, whatever is missing then */ ONCE = 600_000, /** ms before each time it asks for the start page: the files may go a little before the new page comes */ ASKS = [0, 20_000, 60_000], /** s in which nothing goes on, before it opens */ QUIET = 1.5;

export class Newer {
  /** a newer version is there, and he needs it */ due = false; private asks = false; private quiet = 0;
  constructor(private readonly site: Site) {}
  /** a file did not come */
  async missed(): Promise<void> {
    if (this.due || this.asks || !this.site.own || this.site.now() - this.last < ONCE) return; this.asks = true;
    try { for (const ms of ASKS) { if (ms) await this.site.rest(ms); const there = await this.site.page().then(begun, () => null); if (there && there !== this.site.own) { this.due = true; return; } } } finally { this.asks = false; }
  }
  private get last(): number { try { return Number(this.site.shelf?.getItem(KEY)) || -Infinity; } catch { return -Infinity; } }
  /** once a picture. `calm`: no fight, talk or scene. True: open it now. It says so once */
  tick(dt: number, calm: boolean): boolean { if (!this.due) return false; this.quiet = calm ? this.quiet + dt : 0; return this.quiet >= QUIET && this.takes(); }
  /** a part of a mission has just begun, and his save is at it: there it needs no quiet. Else he would play it twice */
  takes(): boolean { if (!this.due) return false; this.due = false; this.quiet = 0; try { this.site.shelf?.setItem(KEY, String(this.site.now())); } catch { return false; /* (it would not remember that it has done so, and might do it for ever) */ } return true; }
}

/** for this page */
export function newerHere(): Newer {
  const own = [...document.querySelectorAll<HTMLScriptElement>('script[type="module"][src]')].map((s) => begun(s.outerHTML)).find((x) => x) ?? null, shelf = ((): Storage | null => { try { return sessionStorage; } catch { return null; } })();
  const is = new Newer({ own, shelf, now: () => Date.now(), rest: (ms) => new Promise((r) => { setTimeout(r, ms); }), page: async () => { const r = await fetch(location.pathname, { cache: 'no-store' }); if (!r.ok) throw new Error(`the start page: ${r.status}`); return r.text(); } });
  /* (a script, and whatever is fetched: index.html tells of those) */ for (const what of ['vite:preloadError', 'filegone']) addEventListener(what, () => { void is.missed(); }); return is;
}

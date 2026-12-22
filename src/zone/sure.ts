// A shelf that has it on the disk. The browser's plain store answers at once, but writes to the disk when it likes: whoever loses the
// whole browser a moment after a goal loses the goal. So each write also goes to a second store that says when it is on the disk
// (IndexedDB, "strict"), and a page that opens first puts back what the plain store has lost.
import type { Shelf } from './saves';

/** one write. No value: it was taken away. Each has a higher number than the one before */
export interface Row { key: string; value: string | null; n: number }
export interface Vault { all(): Promise<Row[]>; /** all of them or none, and on the disk when it answers */ put(rows: readonly Row[]): Promise<void> }

/** the number of the last write that the plain store has */
export const MARK = 'both-hands.mark';

export class Sure implements Shelf {
  private last = 0; private waiting = new Map<string, Row>(); private busy = false;
  constructor(private readonly plain: Shelf, private readonly vault: Vault | null) {}
  getItem(key: string): string | null { return this.plain.getItem(key); }
  setItem(key: string, value: string): void { this.plain.setItem(key, value); this.note(key, value); }
  removeItem(key: string): void { this.plain.removeItem(key); this.note(key, null); }
  private mark(): number { return Number(this.plain.getItem(MARK)) || 0; }
  private note(key: string, value: string | null): void {
    if (!this.vault) return;
    try {
      // (another page may have written since. And the mark comes after the value: cut off between the two, the same is written once more)
      this.last = Math.max(this.last + 1, this.mark() + 1, Date.now()); this.plain.setItem(MARK, String(this.last));
    } catch { /* full: then the second store is ahead, and that is no harm */ }
    this.waiting.set(key, { key, value, n: this.last });
    if (!this.busy) { this.busy = true; queueMicrotask(() => void this.pour()); }
  }
  /** what was written in one go goes in one go: a hero and his city stay together */
  private async pour(): Promise<void> {
    while (this.waiting.size) { const rows = [...this.waiting.values()]; this.waiting = new Map(); try { await this.vault!.put(rows); } catch { /* the plain store has it, as before */ } }
    this.busy = false;
  }
  /** puts back what the plain store has lost. A page waits for this before it reads a save; it never waits long. How many were put back */
  async caughtUp(most = 1500): Promise<number> {
    if (!this.vault) return 0;
    let late: ReturnType<typeof setTimeout> | undefined;
    try {
      const rows = await Promise.race([this.vault.all(), new Promise<Row[]>((done) => { late = setTimeout(() => done([]), most); })]), mark = this.mark(), lost = rows.filter((r) => r.n > mark).sort((a, b) => a.n - b.n);
      for (const r of lost) if (r.value === null) this.plain.removeItem(r.key); else this.plain.setItem(r.key, r.value);
      if (lost.length) this.plain.setItem(MARK, String(this.last = lost.at(-1)!.n));
      return lost.length;
    } catch { return 0; } finally { clearTimeout(late); }
  }
}

/** the browser's second store. None: a private window, or no browser at all */
export function vault(name = 'both-hands'): Vault | null {
  if (typeof indexedDB === 'undefined') return null;
  let open: Promise<IDBDatabase> | null = null;
  const db = (): Promise<IDBDatabase> => open ??= new Promise((done, no) => {
    const r = indexedDB.open(name, 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('rows', { keyPath: 'key' }); };
    r.onsuccess = () => done(r.result); r.onerror = () => no(r.error);
  });
  return {
    async all() { const d = await db(); return new Promise((done, no) => { const r = d.transaction('rows').objectStore('rows').getAll(); r.onsuccess = () => done(r.result as Row[]); r.onerror = () => no(r.error); }); },
    async put(rows) {
      const d = await db();
      return new Promise((done, no) => { const t = d.transaction('rows', 'readwrite', { durability: 'strict' }), s = t.objectStore('rows'); for (const r of rows) s.put(r); t.oncomplete = () => done(); t.onerror = t.onabort = () => no(t.error); });
    },
  };
}

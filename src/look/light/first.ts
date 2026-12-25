// The first light of a visit, out of the visit before. The cover waits for the two grids, and the light's thread works on them for two to three seconds; yet where
// he begins they come out the same number for number each time, for the same walls, lamps, hour and place always give the same light (bake.ts). So the first
// answers are kept in the browser, by a sum over all that goes into them: one lamp more, another hour or a new build, and it is worked out as ever.
import { atOnce, type Baker, type Steps, type Sun } from './bake';

export interface Asked { which: 'fine' | 'coarse'; low: [number, number, number]; power: Float32Array; sun: Sun; burns: Float32Array }
export interface Lit { low: [number, number, number]; lamps: Uint16Array<ArrayBuffer>; bounce: Uint16Array<ArrayBuffer>; way: Uint8Array<ArrayBuffer>; /** out of the store: this thread's own wide grid is empty */ kept?: boolean; /** of the wide grid alone */ open: Float32Array<ArrayBuffer> | null; airy: Uint8Array<ArrayBuffer> | null; ms: number }
export interface Row { key: string; /** when it was written, ms */ at: number; low: [number, number, number]; /** bytes of each part, in the order of `Lit` */ long: number[]; /** all parts, one after the other, packed small */ all: ArrayBuffer }
export interface Shelf { get(key: string): Promise<Row | undefined>; put(row: Row): Promise<void> }

/** so many of a visit's first bakes are looked for and kept: the wide grid, the fine one, and the fine one again when the lamps have been told how much sky stands over them */
const MOST = 3, /** ms: a store that takes longer than this has nothing */ WAIT = 400, /** ms after a bake before it is written: he has just begun to walk */ LATER = 8_000, /** on the disk at once: 16 MB for a place, packed, and that is why it does not come with the game */ ROWS = 4;

const through = (b: ArrayBuffer | Uint8Array<ArrayBuffer>, by: CompressionStream | DecompressionStream): Promise<ArrayBuffer> => new Response(new Blob([b]).stream().pipeThrough(by as ReadableWritablePair<Uint8Array<ArrayBuffer>, Uint8Array<ArrayBuffer>>)).arrayBuffer();
const bytes = (a: ArrayBufferView): Uint8Array<ArrayBuffer> => new Uint8Array(a.buffer as ArrayBuffer, a.byteOffset, a.byteLength);
const run = (all: readonly Uint8Array[]): Uint8Array<ArrayBuffer> => { const to = new Uint8Array(all.reduce((n, a) => n + a.length, 0)); let at = 0; for (const a of all) { to.set(a, at); at += a.length; } return to; };

export class First {
  private left = MOST; private age: number | null = null;
  /** the wide grid came out of the store, so its baker knows nothing yet: a fine one that has to be worked out needs it first */
  private owed: [number, number, number] | null = null;
  /** `build`: the thread's own script, whose name goes with what is in it */
  constructor(private readonly shelf: Shelf | null, private readonly build: string, private readonly later: (go: () => void) => void = (go) => { setTimeout(go, LATER); }, /** how a bake is gone through: with rests (worker.ts), or in one go */ private readonly goes: <T>(work: Steps<T>) => T | Promise<T> = atOnce) {}

  async of(q: Asked, age: number, boxes: Float32Array, lamps: Float32Array, coarse: Baker, fine: Baker): Promise<Lit> {
    // (a district has come in since: from now on it goes by the order they come in)
    this.age ??= age; if (age !== this.age) this.left = 0;
    const b = q.which === 'fine' ? fine : coarse, key = this.shelf && this.left-- > 0 ? await this.key(q, b, boxes, lamps).catch(() => null) : null, had = key && (await this.had(key, b.n, q.which));
    if (had) { if (q.which === 'coarse') this.owed = q.low; return { ...had, kept: true }; }
    if (q.which === 'fine' && this.owed) await this.goes(coarse.baking(this.owed, lamps, q.power, q.sun, q.burns)); this.owed = null;
    const lit: Lit = { ...await this.goes(b.baking(q.low, lamps, q.power, q.sun, q.burns)), open: q.which === 'coarse' ? (coarse.open(lamps) as Float32Array<ArrayBuffer>) : null, airy: q.which === 'coarse' ? await this.goes(coarse.airing()) : null };
    if (key) { const { low } = lit, parts = [lit.lamps, lit.bounce, lit.way, ...(lit.open && lit.airy ? [lit.open, lit.airy] : [])].map(bytes), long = parts.map((p) => p.length), all = run(parts); /* (a copy and its lengths now: the parts themselves are given to the page) */ this.later(() => { void through(all, new CompressionStream('gzip')).then((small) => this.shelf!.put({ key, at: Date.now(), low, long, all: small })).catch(() => undefined); }); }
    return lit;
  }
  private async key(q: Asked, b: Baker, boxes: Float32Array, lamps: Float32Array): Promise<string> {
    const told = new TextEncoder().encode(JSON.stringify([this.build, q.which, b.block, q.low, q.sun, boxes.length, lamps.length, q.power.length]));
    return [...new Uint8Array(await crypto.subtle.digest('SHA-256', run([told, ...[boxes, lamps, q.power, q.burns].map(bytes)])))].map((n) => n.toString(16).padStart(2, '0')).join('');
  }
  private async had(key: string, cells: number, which: 'fine' | 'coarse'): Promise<Lit | null> {
    let late: ReturnType<typeof setTimeout> | undefined; const t = performance.now();
    try {
      const row = await Promise.race([this.shelf!.get(key), new Promise<undefined>((r) => { late = setTimeout(() => r(undefined), WAIT); })]); if (!row) return null;
      const all = await through(row.all, new DecompressionStream('gzip')), [a = 0, b = 0, c = 0, d = 0, e = 0] = row.long; if (all.byteLength !== a + b + c + d + e || a !== cells * 8 || b !== a || c !== cells * 4 || (which === 'coarse' && e !== cells)) return null;
      return { low: row.low, lamps: new Uint16Array(all.slice(0, a)), bounce: new Uint16Array(all.slice(a, a + b)), way: new Uint8Array(all.slice(a + b, a + b + c)), open: which === 'coarse' ? new Float32Array(all.slice(a + b + c, a + b + c + d)) : null, airy: which === 'coarse' ? new Uint8Array(all.slice(a + b + c + d)) : null, ms: performance.now() - t };
    } catch { return null; } finally { clearTimeout(late); }
  }
}

/** the browser's own store, with room for so many. None: a private window, or no browser at all */
export function shelf(name = 'first-light', rows = ROWS): Shelf | null {
  if (typeof indexedDB === 'undefined' || typeof crypto === 'undefined' || !crypto.subtle || typeof CompressionStream === 'undefined') return null;
  let open: Promise<IDBDatabase> | null = null;
  const db = (): Promise<IDBDatabase> => open ??= new Promise((done, no) => { const r = indexedDB.open(name, 1); r.onupgradeneeded = () => { r.result.createObjectStore('rows', { keyPath: 'key' }).createIndex('at', 'at'); }; r.onsuccess = () => done(r.result); r.onerror = r.onblocked = () => no(r.error); });
  return {
    async get(key) { const d = await db(); return new Promise((done, no) => { const r = d.transaction('rows').objectStore('rows').get(key); r.onsuccess = () => done(r.result as Row | undefined); r.onerror = () => no(r.error); }); },
    async put(row) {
      const d = await db();
      return new Promise((done, no) => {
        const t = d.transaction('rows', 'readwrite'), s = t.objectStore('rows'); s.put(row);
        // (the oldest go: each build and each place he begins at has its own)
        const all = s.index('at').getAllKeys(); all.onsuccess = () => { for (const k of all.result.slice(0, -rows)) s.delete(k); };
        t.oncomplete = () => done(); t.onerror = t.onabort = () => no(t.error);
      });
    },
  };
}

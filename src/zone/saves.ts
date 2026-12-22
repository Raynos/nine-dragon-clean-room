// Three saves. "hero" is the person: level, purse, gear. "mine" is his own version of the city: what he chose, took
// and won. "city" is the one everybody shares: the time, the camps, the rares. A system keeps its own part in one of
// them, and no list here names it. What this build cannot read it leaves as it found it.
import { Sure, vault } from './sure';

export type Whose = 'hero' | 'mine' | 'city';
export interface Part<T> {
  /** its name in the save, for good */
  id: string;
  of: Whose;
  fresh(): T;
  /** what was kept, as far as it can be true. It is never trusted */
  read(raw: unknown): T;
  /** the city only: two heroes wrote since they last met. What is true of both? */
  merge?(a: T, b: T): T;
}
// (a part of any shape)
export type AnyPart = Part<any>;

/** where saves lie: the browser's own store now, a server for the city one day */
export interface Shelf { getItem(key: string): string | null; setItem(key: string, value: string): void; removeItem(key: string): void }
let shelf: Promise<Sure | null> | null = null;
/** the browser's own shelf, once whatever it lost is back on it (sure.ts). Nobody gets it sooner, so nobody can read too soon */
export const browser = (): Promise<Sure | null> => shelf ??= (async () => {
  try { const plain = globalThis.localStorage ?? null; if (!plain) return null; const sure = new Sure(plain, vault()); await sure.caughtUp(); return sure; } catch { return null; }
})();

export const VERSION = 1;
/** a new name: the old game's saves are left alone */
const ROOT = 'both-hands';
interface File { v: number; /** goes up by one each time. A hero and his city belong together when theirs are the same */ turn: number; at: number; parts: Record<string, unknown> }

type Bag = Record<string, unknown>;
export const bag = (x: unknown): Bag => (x && typeof x === 'object' && !Array.isArray(x) ? x as Bag : {});
export const num = (x: unknown, lo: number, hi: number, or: number): number => (typeof x === 'number' && Number.isFinite(x) ? Math.min(hi, Math.max(lo, x)) : or);
export const strings = (x: unknown): string[] => [...new Set(Array.isArray(x) ? x.filter((s): s is string => typeof s === 'string') : [])];
/** a record of times, by name */
export const times = (x: unknown): Record<string, number> => Object.fromEntries(Object.entries(bag(x)).filter((e): e is [string, number] => typeof e[1] === 'number' && Number.isFinite(e[1])));
export const latest = (a: Record<string, number>, b: Record<string, number>): Record<string, number> => {
  const out = { ...a };
  for (const [k, t] of Object.entries(b)) out[k] = Math.max(out[k] ?? -Infinity, t);
  return out;
};

/** 'newer': a later build wrote it. Null: nothing there that can be used */
function parse(raw: string | null): File | 'newer' | null {
  if (!raw) return null;
  try {
    const f = bag(JSON.parse(raw));
    if (typeof f.v !== 'number') return null;
    if (f.v > VERSION) return 'newer';
    return { v: f.v, turn: num(f.turn, 0, Number.MAX_SAFE_INTEGER, 0), at: num(f.at, 0, Number.MAX_SAFE_INTEGER, 0), parts: bag(f.parts) };
  } catch { return null; }
}

/** the parts of one save, alive: whoever owns a part changes it in place */
export class Held {
  private readonly live = new Map<string, unknown>();
  /** as they were kept: parts of systems this build does not have go back unread */
  private readonly raw: Bag;
  constructor(readonly whose: Whose, readonly parts: readonly AnyPart[], file: File | null) {
    this.raw = file?.parts ?? {};
    for (const p of parts) if (p.of === whose) this.live.set(p.id, p.id in this.raw ? p.read(this.raw[p.id]) : p.fresh());
  }
  get<T>(part: Part<T>): T {
    if (!this.live.has(part.id)) throw new Error(`"${part.id}" is no part of the ${this.whose} save`);
    return this.live.get(part.id) as T;
  }
  write(turn: number): string { return JSON.stringify({ v: VERSION, turn, at: Date.now(), parts: { ...this.raw, ...Object.fromEntries(this.live) } } satisfies File); }
  /** takes in what another hero wrote into the same city */
  join(file: File): void {
    for (const p of this.parts) {
      if (p.of !== this.whose || !(p.id in file.parts) || !p.merge) continue;
      const mine = this.live.get(p.id) as Bag, both = p.merge(mine, p.read(file.parts[p.id])) as Bag;
      // (in place: others hold on to it)
      for (const k of Object.keys(mine)) if (!(k in both)) delete mine[k];
      Object.assign(mine, both);
    }
    for (const [id, x] of Object.entries(file.parts)) if (!this.live.has(id)) this.raw[id] = x;
  }
}

export type Kept = 'kept' | 'full' | 'newer';

/** One hero and his own version of the city. Two files that must agree, so each keeps the one before it: whatever is cut
 *  off half way, there is a pair that belongs together. */
export class HeroFile {
  readonly hero: Held;
  readonly mine: Held;
  readonly isNew: boolean;
  /** a later build wrote it: it is played on from nothing and never written over */
  readonly shut: boolean;
  private turn: number;
  constructor(private readonly shelf: Shelf | null, readonly slot: string, parts: readonly AnyPart[]) {
    const read = (w: 'hero' | 'mine') => ['', '.was'].map((end) => { try { return parse(shelf?.getItem(this.key(w) + end) ?? null); } catch { return null; } });
    const heroes = read('hero'), mines = read('mine');
    this.shut = [...heroes, ...mines].includes('newer');
    const pairs = this.shut ? [] : heroes.flatMap((h) => mines.flatMap((m) => (h && m && h !== 'newer' && m !== 'newer' && h.turn === m.turn ? [[h, m] as const] : [])));
    const best = pairs.sort((a, b) => b[0].turn - a[0].turn)[0] ?? null;
    this.isNew = !best;
    if (!best && !this.shut) this.setAside();
    this.turn = best?.[0].turn ?? 0;
    this.hero = new Held('hero', parts, best?.[0] ?? null);
    this.mine = new Held('mine', parts, best?.[1] ?? null);
  }
  private key(w: string): string { return `${ROOT}.${w}.${this.slot}`; }
  /** what cannot be read is kept beside it, for whoever looks into it */
  private setAside(): void {
    for (const w of ['hero', 'mine']) try { const raw = this.shelf?.getItem(this.key(w)); if (raw) this.shelf!.setItem(`${this.key(w)}.bad`, raw); } catch { /* then not */ }
  }
  keep(): Kept {
    if (this.shut) return 'newer';
    if (!this.shelf) return 'full';
    try {
      for (const w of ['mine', 'hero']) { const now = this.shelf.getItem(this.key(w)); if (now && this.turn) this.shelf.setItem(`${this.key(w)}.was`, now); }
      const turn = this.turn + 1;
      this.shelf.setItem(this.key('mine'), this.mine.write(turn));
      this.shelf.setItem(this.key('hero'), this.hero.write(turn));
      this.turn = turn;
      return 'kept';
    } catch { return 'full'; }
  }
  forget(): void { for (const w of ['hero', 'mine']) for (const end of ['', '.was']) try { this.shelf?.removeItem(this.key(w) + end); } catch { /* nothing to forget */ } }
}

/** the shared city. Whoever writes first takes in what is there, so nobody's camp or hour is lost */
export class CityFile {
  readonly city: Held;
  readonly shut: boolean;
  readonly key: string;
  constructor(private readonly shelf: Shelf | null, readonly id: string, parts: readonly AnyPart[]) {
    this.key = `${ROOT}.city.${id}`;
    const file = this.there();
    this.shut = file === 'newer';
    this.city = new Held('city', parts, file === 'newer' ? null : file);
  }
  private there(): File | 'newer' | null { try { return parse(this.shelf?.getItem(this.key) ?? null); } catch { return null; } }
  /** another page wrote it: the browser says so ("storage") */
  sync(): void { const file = this.there(); if (file && file !== 'newer' && !this.shut) this.city.join(file); }
  keep(): Kept {
    if (this.shut) return 'newer';
    if (!this.shelf) return 'full';
    this.sync();
    try { this.shelf.setItem(this.key, this.city.write(0)); return 'kept'; } catch { return 'full'; }
  }
}

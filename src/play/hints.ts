// When a button is shown to him. Only when he has stood for six seconds where a move would help and has not found it, and
// never twice: what he was shown, or found by himself, is kept in his save (School.shown). One at a time.
// But where he gets no further without it (the hatch of the first car), it comes back until he has done it: `again`.
// There is a second way in, for the lessons of the sword: who has been hit twice where the move would have spared him it is
// shown the button at the next chance, without the six seconds. That is the once as well.
import type { WayId } from '../core/sheet';

/** seconds he is left to find it; how long he may be out of that place before they begin again; the longest it stands; the quiet after one */
export const FIND = 6, FORGET = 3, STANDS = 12, QUIET = 3, FAILS = 2;

export interface Hint {
  id: string;
  /** its row of the control sheet */
  way: WayId;
  /** what it does here, in a few words */
  say: string;
  /** would it help him now? Asked ten times a second */
  can: () => boolean;
  /** a chance that comes and goes, such as a blow to parry: the six seconds are counted over all of them */
  brief?: true;
  /** has he just done it? Asked every tick */
  did: () => boolean;
  /** how often he has come off badly where it would have helped. After `FAILS` of these he need not wait for the six seconds */
  fails?: () => number;
  /** nothing of it can help him any more (he is falling): it goes at once, without the second it has to be read */
  over?: () => boolean;
  /** he gets no further without it: shown before or not, it comes back until he has done it. At once and for as long as `here` says he stands where it is done, and anywhere else after so many seconds */
  again?: { here(): boolean; after: number };
}
/** what he has been shown: moves/school.ts is one */
export interface Told { shows(id: string): boolean; shown(id: string): void }

export class Hints {
  /** the one that is up */
  now: Hint | null = null;
  private left: Hint[];
  private readonly waited = new Map<string, { t: number; out: number }>();
  private up = 0; private gone = 0; private ask = 0; private quiet = 0;
  constructor(hints: readonly Hint[], private readonly told: Told) { this.left = hints.filter((h) => h.again || told.shows(h.id)); }

  /** once a tick; `dt` in his own seconds */
  tick(dt: number): void {
    for (const h of this.left) if (h.did()) { this.told.shown(h.id); this.left = this.left.filter((o) => o !== h); if (this.now === h) this.end(); }
    if (this.now?.over?.()) this.end();
    if (this.now) this.up += dt;
    this.ask += dt;
    if (this.ask < 0.1) return;
    const since = this.ask; this.ask = 0;
    if (this.now) {
      // (it goes when he has left the place, or has read it long enough. It does not come back)
      const { now } = this, stays = !!now.again?.here() && now.can(), next = stays ? null : this.left.find((h) => h !== now && h.again?.here() && h.can());
      this.gone = now.can() ? 0 : this.gone + since; if (stays) this.up = 0;
      if (next) this.shows(next); else if (this.gone > 1 || this.up > STANDS) this.end();
      return;
    }
    this.quiet -= since;
    for (const h of this.left) {
      if (!h.again && !this.told.shows(h.id)) continue;
      const w = this.waited.get(h.id) ?? { t: 0, out: 0 };
      this.waited.set(h.id, w);
      if (!h.over?.() && h.can()) { w.t += since; w.out = 0; } else if ((w.out += since) > FORGET && !h.brief) w.t = 0;
      if (h.again?.here() && !w.out) { this.shows(h); return; }
      if ((w.t < (this.told.shows(h.id) ? FIND : h.again?.after ?? FIND) && (h.fails?.() ?? 0) < FAILS) || w.out || this.quiet > 0) continue;
      this.shows(h); return;
    }
  }
  /** (and still listened for: done, it goes at once) */
  private shows(h: Hint): void { this.now = h; this.up = this.gone = 0; const w = this.waited.get(h.id); if (w) w.t = 0; this.told.shown(h.id); }
  private end(): void { this.now = null; this.quiet = QUIET; }
  /** the ones still to be found */
  get open(): string[] { return this.left.filter((h) => this.told.shows(h.id)).map((h) => h.id); }
}

/** for a page without a School: kept on a shelf of its own, or only while it is open */
export function toldOn(shelf: { getItem(k: string): string | null; setItem(k: string, v: string): void } | null): Told {
  let ids: string[] = [];
  try { const kept: unknown = JSON.parse(shelf?.getItem('shown') ?? '[]'); if (Array.isArray(kept)) ids = kept.filter((x): x is string => typeof x === 'string'); } catch { /* then none */ }
  return { shows: (id) => !ids.includes(id), shown(id) { if (ids.includes(id)) return; ids.push(id); try { shelf?.setItem('shown', JSON.stringify(ids)); } catch { /* a full shelf: only for now */ } } };
}

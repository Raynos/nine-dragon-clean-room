// Which piece is heard, how loud, and from when: the music player's decisions, as numbers on a clock and without any sound, so
// that a test can go through every moment of them. music.ts plays what this says.
//
// Two pieces are only ever heard together when they are in the same key and at the same speed, and then bar on bar. Any others
// follow each other: the old one is gone when the new one begins, and the new one begins where the old one's bar (in a fight: its
// beat) would have.

/** a piece that goes round. Without `key` and `bpm` it is never heard together with another */
export interface Tune { secs: number; bars?: number; bpm?: number; key?: string; layers: readonly string[] }
export interface Want { play: string; up: Readonly<Record<string, number>>; /** a fight does not wait for the bar */ now?: boolean }

/** a level over time: straight lines between points */
export class Line {
  constructor(private points: [t: number, v: number][]) {}
  at(t: number): number {
    const p = this.points, n = p.findIndex((x) => x[0] > t);
    if (n < 0) return p[p.length - 1][1];
    if (n === 0) return p[0][1];
    const [a, from] = p[n - 1], [b, to] = p[n];
    return from + ((to - from) * (t - a)) / (b - a);
  }
  /** from `t` on it goes to `v` in `secs`, whatever it was about to do */
  to(v: number, t: number, secs: number): void { const now = this.at(t); this.points = [...this.points.filter((p) => p[0] < t), [t, now], [t + Math.max(0.005, secs), v]]; }
  /** what still lies ahead */
  after(t: number): readonly (readonly [number, number])[] { return this.points.filter((p) => p[0] > t); }
}

export interface Voice { readonly id: number; readonly play: string; readonly tune: Tune; /** its first bar begins then */ readonly began: number; readonly all: Line; readonly layers: ReadonlyMap<string, Line>; /** silent from then on */ ends: number }

/** s: a calm piece goes out in this long, one that a fight cuts off in this, and music goes to silence in this */
const OUT = 1.5, CUT = 0.15, HUSH = 2.5, /** and a calm one comes out of silence in this */ IN = 2;
const FOUR = 4;
export const barOf = (t: Tune): number => t.secs / (t.bars ?? 1);
/** may both be heard at once, bar on bar? */
export const suits = (a: Tune, b: Tune): boolean => a.key !== undefined && a.key === b.key && a.bpm !== undefined && a.bpm === b.bpm && Math.abs(barOf(a) - barOf(b)) < 1e-6;
const next = (v: Voice, step: number, t: number): number => v.began + Math.ceil((t - v.began) / step - 1e-9) * step;

export class Deck {
  voices: Voice[] = [];
  private ids = 0;
  constructor(private readonly book: ReadonlyMap<string, Tune>) {}
  /** the one that is there to stay */
  get on(): Voice | null { return this.voices.find((v) => v.ends === Infinity) ?? null; }

  /** `hush`: how long it takes to go to silence (s). What is on its way out already is gone by then too */
  want(w: Want | null, t: number, hush = HUSH): void {
    this.voices = this.voices.filter((v) => v.ends > t);
    const tune = w && this.book.get(w.play), cur = this.on;
    // (a piece that is not here is silence, and never the wrong piece)
    if (!w || !tune) { for (const v of [...this.voices]) this.end(v, t, hush); return; }
    if (cur?.play === w.play) { this.mix(cur, w, t); return; }
    // one that was to come and has not begun never does
    if (cur && cur.began > t) this.voices = this.voices.filter((v) => v !== cur);
    const old = this.voices.at(-1);
    if (!old) { this.begin(w, tune, t + 0.05, w.now ? 0 : IN); return; }
    const at = next(old, w.now ? barOf(old.tune) / FOUR : barOf(old.tune), t + CUT), bar = barOf(tune), together = !w.now && this.voices.every((v) => suits(v.tune, tune));
    for (const v of this.voices) {
      if (!together) this.end(v, Math.max(t, at - OUT), at - Math.max(t, at - OUT));
      else if (v.ends > at + bar) this.end(v, at, bar);
    }
    this.begin(w, tune, at, together ? bar : 0);
  }

  private end(v: Voice, from: number, secs: number): void {
    if (v.began > from) { this.voices = this.voices.filter((x) => x !== v); return; }
    if (v.ends <= from + secs) return;
    v.all.to(0, from, secs); v.ends = from + Math.max(0.005, secs);
  }
  private begin(w: Want, tune: Tune, at: number, secs: number): void {
    const all = new Line([[at, 0]]);
    all.to(1, at, secs || 0.01);
    this.voices.push({ id: ++this.ids, play: w.play, tune, began: at, all, layers: new Map(tune.layers.map((l) => [l, new Line([[at, w.up[l] ?? 0]])])), ends: Infinity });
  }
  /** louder on the bar, softer at once */
  private mix(v: Voice, w: Want, t: number): void {
    for (const [name, line] of v.layers) {
      const to = w.up[name] ?? 0, now = line.at(t);
      if (to === now && !line.after(t).length) continue;
      if (to > now) line.to(to, Math.max(v.began, next(v, w.now ? barOf(v.tune) / FOUR : barOf(v.tune), t)), 0.1); else line.to(to, Math.max(v.began, t), OUT);
    }
  }
}

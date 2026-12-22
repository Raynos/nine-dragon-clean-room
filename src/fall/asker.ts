// Asks what falls next, without holding up a single picture. What a blast itself breaks, and whatever then has no way down to the
// ground, is known at once (Ties, a millisecond) and falls in the same picture. What gives way after that, under the load the rest
// has to take over, is a long sum: it runs in a thread of its own (worker.ts) and comes round by round, half a second or so apart,
// as a building does it that creaks before it goes.
import type { Graph } from './graph';
import { Judge } from './judge';
import { Standing, type Measured } from './measured';

/** a building made of measured pieces, or a plan made by rule */
export type Building = { measured: Measured } | { graph: Graph };
export type Ask = { open: string; what: Building; /** what was gone before, from a save */ gone?: number[] } | { lose: string; ids: number[] } | { close: string };
/** `gone`: what goes in this round, `ms`: how long the sum took. `quiet`: nothing more goes */
export type Answer = { of: string; ready: number } | { of: string; round: number; gone: number[]; ms: number } | { of: string; quiet: true };

interface Judging { without(ids: readonly number[]): void; lose(ids: readonly number[]): Generator<number[]> }
/** The thread's own half: it holds the buildings that were opened, and works on one round at a time, so that a new blast never waits for more than a round */
export class Court {
  private readonly open = new Map<string, { judge: Judging; run: Generator<number[]> | null; more: number[]; round: number }>();
  constructor(private readonly say: (a: Answer) => void, private readonly now: () => number = () => performance.now()) {}
  ask(q: Ask): void {
    if ('open' in q) { const t = this.now(), judge = 'measured' in q.what ? new Standing(q.what.measured) : new Judge(q.what.graph); if (q.gone) judge.without(q.gone); this.open.set(q.open, { judge, run: null, more: [], round: 0 }); this.say({ of: q.open, ready: this.now() - t }); }
    else if ('close' in q) this.open.delete(q.close);
    else this.open.get(q.lose)?.more.push(...q.ids);
  }
  /** is there anything left to work out? */
  get busy(): boolean { for (const b of this.open.values()) if (b.run || b.more.length) return true; return false; }
  /** one round of every building that is still coming down */
  step(): void {
    for (const [of, b] of this.open) {
      if (!b.run && !b.more.length) continue; const t = this.now(); if (b.more.length) { b.run = b.judge.lose(b.more); b.more = []; }
      const r = b.run!.next(); if (r.done) { b.run = null; if (!b.more.length) this.say({ of, quiet: true }); } else this.say({ of, round: ++b.round, gone: r.value, ms: this.now() - t });
    }
  }
}

/** What hangs on what, for the game's own thread: who has lost every way down to the ground. No loads */
export class Ties {
  readonly alive: Uint8Array; private readonly at: Int32Array; private readonly adj: Int32Array;
  constructor(private readonly d: Pick<Measured, 'nb' | 'nj' | 'ja' | 'jb' | 'jt' | 'lean' | 'held'>) {
    const { nb: n, nj: m, ja, jb } = d; this.alive = Uint8Array.from(d.held, (v) => v ? 0 : 1); this.at = new Int32Array(n + 1); for (let j = 0; j < m; j++) { if (ja[j] >= 0) this.at[ja[j] + 1]++; this.at[jb[j] + 1]++; } for (let i = 0; i < n; i++) this.at[i + 1] += this.at[i]; const to = this.at.slice(); this.adj = new Int32Array(to[n]); for (let j = 0; j < m; j++) { if (ja[j] >= 0) this.adj[to[ja[j]]++] = ~j; this.adj[to[jb[j]]++] = j; } }
  /** These are gone. Returns what else goes at once, because nothing holds it any more */
  lose(ids: readonly number[]): number[] {
    const { alive, at, adj, d: { nb: n, nj: m, ja, jb, jt, lean } } = this; for (const i of ids) alive[i] = 0; const ok = new Uint8Array(n), st: number[] = []; for (let j = 0; j < m; j++) if (ja[j] < 0 && !lean[j] && alive[jb[j]] && !ok[jb[j]]) { ok[jb[j]] = 1; st.push(jb[j]); }
    while (st.length) { const q = st.pop()!; for (let e = at[q]; e < at[q + 1]; e++) { const v = adj[e], j = v < 0 ? ~v : v, o = v < 0 ? jb[j] : ja[j]; if (lean[j] || o < 0 || !alive[o] || ok[o] || v >= 0 && jt[j] === 2) continue; ok[o] = 1; st.push(o); } }
    const out: number[] = []; for (let i = 0; i < n; i++) if (alive[i] && !ok[i]) { alive[i] = 0; out.push(i); } return out;
  }
}

/** The game's half. `onRound` is called for every batch that goes, the first within lose() itself; no piece is ever named twice */
export class Asker {
  onRound: (of: string, gone: number[], ms: number) => void = () => {}; onQuiet: (of: string) => void = () => {}; onReady: (of: string, ms: number) => void = () => {};
  private readonly ties = new Map<string, { ties: Ties | null; gone: Uint8Array }>();
  constructor(private readonly post: (q: Ask) => void) {}
  /** a worker that answers, and an asker for it */
  static thread(): { asker: Asker; end: () => void } { const w = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }), asker = new Asker((q) => w.postMessage(q)); w.onmessage = (e: MessageEvent<Answer>) => asker.hear(e.data); return { asker, end: () => w.terminate() }; }
  open(of: string, what: Building, gone: number[] = []): void { this.ties.set(of, 'measured' in what ? { ties: new Ties(what.measured), gone: new Uint8Array(what.measured.nb) } : { ties: null, gone: new Uint8Array(what.graph.pieces.length) }); if (gone.length) { const b = this.ties.get(of)!; for (const i of gone) b.gone[i] = 1; b.ties?.lose(gone); } this.post({ open: of, what, ...(gone.length ? { gone } : {}) }); }
  close(of: string): void { this.ties.delete(of); this.post({ close: of }); }
  lose(of: string, ids: readonly number[]): void {
    const b = this.ties.get(of); if (!b) return; const fresh = ids.filter((i) => !b.gone[i]); if (!fresh.length) return; for (const i of fresh) b.gone[i] = 1; const loose = b.ties ? b.ties.lose(fresh) : []; for (const i of loose) b.gone[i] = 1;
    this.post({ lose: of, ids: fresh }); this.onRound(of, [...fresh, ...loose], 0);
  }
  hear(a: Answer): void {
    if ('ready' in a) { this.onReady(a.of, a.ready); return; } if ('quiet' in a) { this.onQuiet(a.of); return; } const b = this.ties.get(a.of); if (!b) return;
    const now = a.gone.filter((i) => !b.gone[i]); for (const i of now) b.gone[i] = 1; const loose = b.ties && now.length ? b.ties.lose(now) : []; for (const i of loose) b.gone[i] = 1; if (now.length) this.onRound(a.of, [...now, ...loose], a.ms);
  }
}

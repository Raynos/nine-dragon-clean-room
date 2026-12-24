// Asks what falls next, without holding up a single picture. What a blast itself breaks, and whatever then has no way down to the
// ground, is known at once (Ties, a millisecond) and falls in the same picture. What gives way after that, under the load the rest
// has to take over, is a long sum: it runs in a thread of its own (worker.ts) and comes round by round, half a second or so apart,
// as a building does it that creaks before it goes.
import { SureWorker } from '../core/sure-worker';
import type { Graph } from './graph';
import { Judge } from './judge';
import { BEAT, Standing, type Fell, type Measured, type Past } from './measured';

/** a building made of measured pieces, or a plan made by rule */
export type Building = { measured: Measured } | { graph: Graph };
export type Ask = { open: string; what: Building; /** what was gone before, from a save */ gone?: number[] } | { lose: string; ids: number[]; /** more charges on it, each `every` rounds after the one before. In one message, so that they come in the same round on every device */ then?: number[][]; every?: number } | { close: string } | { /** how many houses beside the one that was hit may come down with it */ extra: number };
/** `gone`: what goes in this round, `ms`: how long the sum took, `by`: the house whose rubble started it. `quiet`: nothing more goes */
export type Answer = { of: string; ready: number } | { of: string; round: number; gone: number[]; ms: number; by?: string; /** so many later charges had gone off by then */ after?: number } | { of: string; quiet: true; after?: number };

interface Judging { without(ids: readonly number[]): void; lose(ids: readonly number[]): Generator<number[]>; past?: Past[]; fell?: Fell[]; strikes?(p: Fell): number[]; pushed?(p: Fell, k: number): boolean; meets?(p: Past): { top: number; on: number } | null; waits?: () => boolean; calm?: boolean; shook?: boolean; stirred?: boolean; bear?(on: number, p: Past): void; felt?(): boolean }
/** The thread's own half: it holds the buildings that were opened, and works on one round at a time, so that a new blast never waits for more than a round */
export class Court {
  private readonly open = new Map<string, { judge: Judging; run: Generator<number[]> | null; more: number[]; round: number; by?: string; /** rubble has just hit it */ hurt?: boolean; /** what is still on its way down beside it: in which round it strikes, and at which height */ coming: { round: number; p: Fell; k: number; from: string }[]; /** charges still to go off */ later: { round: number; ids: number[] }[] }>(); private extra = 3; private round = 0; private after = 0; /** none of them moves any more: now the wind */ private still = false;
  constructor(private readonly say: (a: Answer) => void, private readonly now: () => number = () => performance.now()) {}
  ask(q: Ask): void {
    if ('open' in q) { const t = this.now(), judge: Judging = 'measured' in q.what ? new Standing(q.what.measured) : new Judge(q.what.graph); if (q.gone) judge.without(q.gone); judge.waits = () => { if (this.still) return false; for (const [of, b] of this.open) if (b.coming.length || b.later.length || of !== q.open && b.run && !b.judge.calm) return true; return false; }; this.open.set(q.open, { judge, run: null, more: [], round: 0, coming: [], later: [] }); this.say({ of: q.open, ready: this.now() - t }); }
    else if ('extra' in q) this.extra = q.extra;
    else if ('close' in q) this.open.delete(q.close);
    else { const b = this.open.get(q.lose); b?.more.push(...q.ids); q.then?.forEach((ids, k) => b?.later.push({ round: this.round + (k + 1) * (q.every ?? 1), ids })); }
  }
  /** is there anything left to work out? */
  get busy(): boolean { for (const b of this.open.values()) if (b.run || b.more.length || b.hurt || b.coming.length || b.later.length) return true; return false; }
  /** one round of every building that is still coming down */
  step(): void {
    for (const b of this.open.values()) while (b.later.length && b.later[0].round <= this.round) { b.more.push(...b.later.shift()!.ids); this.after++; } const tag = this.after ? { after: this.after } : {};
    this.round++; this.still = true; for (const b of this.open.values()) if (b.more.length || b.hurt || b.coming.length || b.later.length || b.run && !b.judge.calm) this.still = false; const fell: [string, Past[], Fell[]][] = []; for (const [of, b] of this.open) {
      if (!b.more.length && !b.hurt && (!b.run || b.judge.calm && !this.still)) continue; const t = this.now(); if (b.more.length || !b.run) { b.judge.calm = false; if (b.more.length) b.by = undefined; b.run = b.judge.lose(b.more); b.more = []; } b.hurt = false;
      const r = b.run!.next(); if (r.done) { b.run = null; if (!b.more.length) this.say({ of, quiet: true, ...tag }); } else this.say({ of, round: ++b.round, gone: r.value, ms: this.now() - t, ...(b.by ? { by: b.by } : {}), ...tag }); const p = b.judge.past?.splice(0) ?? [], q = b.judge.fell?.splice(0) ?? []; if (p.length || q.length) fell.push([of, p, q]);
    }
    const shook = [...this.open.values()].some((b) => b.judge.shook); for (const b of this.open.values()) { b.judge.shook = false; if (shook && b.run) b.judge.stirred = true; }
    for (const [of, p, q] of fell) this.next(of, p, q); this.strike(); /* (all stands still, and something is in the air yet: on to when it strikes) */ while (![...this.open.values()].some((b) => b.more.length || b.hurt || b.run && !b.judge.calm || b.later.length && b.later[0].round <= this.round)) { const next = Math.min(...[...this.open.values()].flatMap((b) => [...b.coming, ...b.later.slice(0, 1)].map((c) => c.round))); if (next === Infinity) break; this.round = Math.max(this.round, next); this.strike(); } if (!this.busy) for (const b of this.open.values()) b.by = undefined;
  }
  private room(at: string, hit: ReadonlySet<string>): boolean { const b = this.open.get(at)!; if (b.run || b.by || hit.has(at)) return true; let n = 0; for (const [of, q] of this.open) if (q.by || hit.has(of) && !q.run) n++; return n < this.extra; }
  /** what fell past one house lands on the one next door, and that one is asked too: three of them and no more */
  private next(from: string, past: readonly Past[], fell: readonly Fell[]): void {
    const hit = new Set<string>(); for (const p of past) { let best: { top: number; on: number } | null = null, at = ''; for (const [of, b] of this.open) { if (of === from) continue; const m = b.judge.meets?.(p); if (m && (!best || m.top > best.top)) { best = m; at = of; } } if (!best || best.on < 0) continue;
      if (!this.room(at, hit)) continue; hit.add(at); this.open.get(at)!.judge.bear!(best.on, p); }
    // and what it pushes them with from the side, each at the time it has fallen so far. All in the round it lets go in struck as one blow what comes over two seconds
    for (const [of, b] of this.open) if (of !== from && b.judge.strikes) for (const p of fell) b.judge.strikes(p).forEach((t, k) => b.coming.push({ round: this.round + Math.round(t / BEAT), p, k, from }));
    for (const of of hit) { const b = this.open.get(of)!; if (b.judge.felt!()) { b.hurt = true; b.by ??= from; } }
  }
  /** what strikes in this round, from the side */
  private strike(): void {
    for (const [of, b] of this.open) { if (!b.coming.length) continue; const now = b.coming.filter((c) => c.round <= this.round); if (!now.length) continue; b.coming = b.coming.filter((c) => c.round > this.round); if (!this.room(of, new Set())) continue; let any = false; for (const c of now) any = b.judge.pushed!(c.p, c.k) || any; if (any && b.judge.felt!()) { b.hurt = true; b.by ??= now[0].from; } }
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
  onRound: (of: string, gone: number[], ms: number, by?: string) => void = () => {}; onQuiet: (of: string) => void = () => {}; onReady: (of: string, ms: number) => void = () => {};
  private readonly ties = new Map<string, { ties: Ties | null; gone: Uint8Array }>();
  constructor(private readonly post: (q: Ask) => void) {}
  /** a worker that answers, and an asker for it */
  static thread(): { asker: Asker; end: () => void } { const w = new SureWorker(() => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })), asker = new Asker((q) => w.postMessage(q)); w.onmessage = (e: MessageEvent<Answer>) => asker.hear(e.data); return { asker, end: () => w.terminate() }; }
  open(of: string, what: Building, gone: number[] = []): void { this.ties.set(of, 'measured' in what ? { ties: new Ties(what.measured), gone: new Uint8Array(what.measured.nb) } : { ties: null, gone: new Uint8Array(what.graph.pieces.length) }); if (gone.length) { const b = this.ties.get(of)!; for (const i of gone) b.gone[i] = 1; b.ties?.lose(gone); } this.post({ open: of, what, ...(gone.length ? { gone } : {}) }); }
  /** how many houses beside the one that was hit may come down with it */ extra(n: number): void { this.post({ extra: n }); }
  close(of: string): void { this.ties.delete(of); this.post({ close: of }); if (this.plan?.of === of) { this.fired += this.plan.steps.length; this.plan = null; this.free(); } }
  /** charges still to go off, and what the sum has said of the time after them */ private plan: { of: string; steps: (readonly number[])[] } | null = null; private fired = 0; private readonly held: Answer[] = [];
  /** Several charges, `every` rounds apart. The first goes off now, each of the others when next() is called: the sum knows them all from the start, and what comes after one of them isn't told before it. One building at a time */
  row(of: string, steps: readonly (readonly number[])[], every: number): boolean { if (this.plan || !this.ties.has(of) || !steps.length) return false; const then = steps.slice(1); if (then.length) this.plan = { of, steps: then }; this.lose(of, steps[0], then.map((s) => [...s]), every); return true; }
  /** the next of them goes off. Are there more? */
  next(): boolean { const p = this.plan; if (!p) return false; const ids = p.steps.shift()!; if (!p.steps.length) this.plan = null; this.fired++; const b = this.ties.get(p.of); if (b) this.gone(p.of, b, ids); this.free(); return !!this.plan; }
  private free(): void { while (this.held.length && (this.after(this.held[0]) <= this.fired)) this.take(this.held.shift()!); }
  private after(a: Answer): number { return 'ready' in a ? 0 : a.after ?? 0; }
  lose(of: string, ids: readonly number[], then: number[][] = [], every = 1): void {
    const b = this.ties.get(of); if (!b) return; const fresh = ids.filter((i) => !b.gone[i]); if (!fresh.length && !then.length) return; this.post({ lose: of, ids: fresh, ...(then.length ? { then, every } : {}) }); this.gone(of, b, fresh);
  }
  private gone(of: string, b: { ties: Ties | null; gone: Uint8Array }, ids: readonly number[]): void { const fresh = ids.filter((i) => !b.gone[i]); if (!fresh.length) return; for (const i of fresh) b.gone[i] = 1; const loose = b.ties ? b.ties.lose(fresh) : []; for (const i of loose) b.gone[i] = 1; this.onRound(of, [...fresh, ...loose], 0); }
  hear(a: Answer): void { if (!('ready' in a) && (this.held.length || this.after(a) > this.fired)) this.held.push(a); else this.take(a); }
  private take(a: Answer): void {
    if ('ready' in a) { this.onReady(a.of, a.ready); return; } if ('quiet' in a) { this.onQuiet(a.of); return; } const b = this.ties.get(a.of); if (!b) return;
    const now = a.gone.filter((i) => !b.gone[i]); for (const i of now) b.gone[i] = 1; const loose = b.ties && now.length ? b.ties.lose(now) : []; for (const i of loose) b.gone[i] = 1; if (now.length) this.onRound(a.of, [...now, ...loose], a.ms, a.by);
  }
}

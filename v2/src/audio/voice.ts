// Voice bookkeeping: every one-shot (sfx, music note, ambience event) is a Voice
// owning a handful of nodes. Voices are disposed (all nodes disconnected) by time,
// not by `onended`, so cleanup is deterministic and cheap.

export const EPS = 1e-4;

export const rand = (a: number, b: number): number => a + Math.random() * (b - a);
export const chance = (p: number): boolean => Math.random() < p;
export const pick = <T>(arr: readonly T[]): T => arr[(Math.random() * arr.length) | 0];
export const clamp = (v: number, lo: number, hi: number): number => (v < lo ? lo : v > hi ? hi : v);
export const mtof = (m: number): number => 440 * Math.pow(2, (m - 69) / 12);
/** finite-or-default */
export const fin = (v: unknown, d: number): number => (typeof v === 'number' && Number.isFinite(v) ? v : d);

let errorHook: ((e: unknown) => void) | null = null;
/** observe errors the engine swallows (debugging / tests) */
export function setErrorHook(fn: ((e: unknown) => void) | null): void {
  errorHook = fn;
}
export function report(e: unknown): void {
  if (errorHook) {
    try {
      errorHook(e);
    } catch {
      /* ignore */
    }
  }
}

export function quiet(fn: () => void): void {
  try {
    fn();
  } catch (e) {
    report(e); // audio must never throw into the game
  }
}

export class Voice {
  nodes: AudioNode[] = [];
  srcs: AudioScheduledSourceNode[] = [];
  end: number;
  killed = false;
  constructor(readonly out: GainNode, readonly start: number, readonly tag: string) {
    this.end = start + 0.05;
    this.nodes.push(out);
  }
  track<T extends AudioNode>(n: T): T {
    this.nodes.push(n);
    return n;
  }
  /** register + start/stop a scheduled source (offset only for buffer sources) */
  run<T extends AudioScheduledSourceNode>(n: T, t: number, stop: number, offset?: number): T {
    this.nodes.push(n);
    this.srcs.push(n);
    if (offset !== undefined) (n as unknown as AudioBufferSourceNode).start(t, offset);
    else n.start(t);
    n.stop(stop);
    if (stop > this.end) this.end = stop;
    return n;
  }
  /** fast fade + stop (voice stealing) */
  kill(now: number): void {
    if (this.killed) return;
    this.killed = true;
    quiet(() => this.out.gain.setTargetAtTime(0, now, 0.012));
    for (const s of this.srcs) quiet(() => s.stop(now + 0.08));
    this.end = Math.min(this.end, now + 0.1);
  }
  dispose(): void {
    for (const n of this.nodes) quiet(() => n.disconnect());
    this.nodes.length = 0;
    this.srcs.length = 0;
  }
}

export class VoicePool {
  live: Voice[] = [];
  private dying: Voice[] = [];
  constructor(
    readonly cap: number,
    private readonly steal: 'oldest' | 'soonest',
    private readonly protect?: (tag: string) => boolean,
  ) {}

  get count(): number {
    return this.live.length;
  }

  prune(now: number): void {
    this.live = sweep(this.live, now);
    this.dying = sweep(this.dying, now);
  }

  /** allocate a voice; its `out` gain is NOT connected - caller routes it */
  alloc(ctx: BaseAudioContext, now: number, t: number, tag: string, gain: number): Voice {
    if (this.live.length >= this.cap) {
      let vi = 0;
      for (let i = 1; i < this.live.length; i++) {
        const a = this.live[i], b = this.live[vi];
        if (this.protect) {
          const keepA = this.protect(a.tag), keepB = this.protect(b.tag);
          if (keepA !== keepB) { if (!keepA) vi = i; continue; }
        }
        if (this.steal === 'oldest' ? a.start < b.start : a.end < b.end) vi = i;
      }
      const victim = this.live[vi];
      this.live.splice(vi, 1);
      victim.kill(now);
      this.dying.push(victim);
    }
    const out = ctx.createGain();
    out.gain.value = gain;
    const v = new Voice(out, t, tag);
    this.live.push(v);
    return v;
  }

  killAll(now: number): void {
    for (const v of this.live) {
      v.kill(now);
      this.dying.push(v);
    }
    this.live = [];
  }

  disposeAll(): void {
    for (const v of this.live) v.dispose();
    for (const v of this.dying) v.dispose();
    this.live = [];
    this.dying = [];
  }
}

function sweep(list: Voice[], now: number): Voice[] {
  let w = 0;
  for (let i = 0; i < list.length; i++) {
    const v = list[i];
    if (v.end + 0.05 < now) v.dispose();
    else list[w++] = v;
  }
  list.length = w;
  return list;
}

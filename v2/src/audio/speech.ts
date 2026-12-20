// The spoken lines. The caller says, once a frame, which lines are on and how far into each it is; this makes
// the sound agree. So a pause, a skip, a jump in time, a death and a phone call all need no case of their own.
import { quiet } from './voice';
import { pipe, tailOf, type Pipe } from './through';
import type { Vec3 } from './types';
import type { Through } from './voices/lines';

export interface Speaking {
  /** one per utterance: the same key is the same sound going on */
  key: string;
  /** not loaded yet, or failed: the line goes on without its sound */
  buf: AudioBuffer | null;
  /** seconds into the clip now */
  t: number;
  /** the mouth, in the world; null: in the hero's ear */
  at: Vec3 | null;
  /** the story's own line: heard over everything, from any distance. Else street talk: it fades with distance */
  main: boolean;
  /** a speaker, a helmet, a mask; none: plain air */
  through?: Through;
  /** when it goes, it goes at once: a speaker that fails, not somebody who stops */
  breaks?: boolean;
}
/** what distance and side do to a sound */
export interface Placed { gain: number; pan: number; lp: number }

interface Live { key: string; src: AudioBufferSourceNode; out: GainNode; lp: BiquadFilterNode; pan: StereoPannerNode | null; from: number; offset: number; last: number; main: boolean; p: Placed; pipe: Pipe | null; s: Speaking }

/** A seek back or a jump past the audio playhead of this many seconds restarts a take. */
export const DRIFT = 0.1;
// Web Audio plays through a slow draw. Give the scene time to recover the
// missing ticks before rewinding a syllable the listener has already heard.
const LEAD = 0.35;
const OPEN = 20000;

export class SpeechDesk {
  private live = new Map<string, Live>();
  private dying: { l: Live; at: number }[] = [];
  /** times a line was started again because it had drifted */
  resyncs = 0;

  constructor(private ctx: BaseAudioContext, private bus: AudioNode, private cap: number, private place: (at: Vec3 | null, main: boolean) => Placed) {}

  get count(): number { return this.live.size; }
  /** 0 nobody, 1 street talk only, 2 the story speaks */
  get speaking(): 0 | 1 | 2 { let n: 0 | 1 | 2 = 0; for (const l of this.live.values()) n = l.main ? 2 : n || 1; return n; }

  frame(list: readonly Speaking[], running: boolean, now: number): void {
    for (let i = this.dying.length - 1; i >= 0; i--) if (now > this.dying[i].at) { this.drop(this.dying[i].l); this.dying.splice(i, 1); }
    const want = running ? list.filter((s) => s.buf && s.t >= 0 && s.t < s.buf.duration).map((s) => ({ s, p: this.place(s.at, s.main) })).filter((x) => x.p.gain > 0.01) : [];
    // the phone's limit: the story first, then the loudest
    want.sort((a, b) => Number(b.s.main) - Number(a.s.main) || b.p.gain - a.p.gain);
    want.length = Math.min(want.length, this.cap);
    const keep = new Set(want.map((x) => x.s.key));
    for (const [key, l] of this.live) if (!keep.has(key)) this.end(l, now, l.s.breaks ? 0.0015 : 0.05, running ? tailOf(l.s.through) : 0);
    for (const { s, p } of want) {
      const l = this.live.get(s.key);
      const ahead = l ? l.offset + (now - l.from) - s.t : 0;
      if (l && l.src.buffer === s.buf && ahead >= -DRIFT && ahead <= LEAD && s.t >= l.last - DRIFT) {
        l.last = s.t;
        // (only what moved: each call leaves an event on the parameter)
        if (Math.abs(p.gain - l.p.gain) < 0.02 && Math.abs(p.pan - l.p.pan) < 0.04 && Math.abs((p.lp || OPEN) / (l.p.lp || OPEN) - 1) < 0.1) continue;
        l.p = p;
        l.out.gain.setTargetAtTime(p.gain, now, 0.06);
        l.lp.frequency.setTargetAtTime(p.lp || OPEN, now, 0.06);
        l.pan?.pan.setTargetAtTime(p.pan, now, 0.06);
        continue;
      }
      if (l) { this.end(l, now, 0.02); this.resyncs++; }
      this.begin(s, p, now);
    }
  }

  private begin(s: Speaking, p: Placed, now: number): void {
    const { ctx } = this, src = ctx.createBufferSource(), lp = ctx.createBiquadFilter(), out = ctx.createGain();
    src.buffer = s.buf;
    lp.type = 'lowpass'; lp.frequency.value = p.lp || OPEN;
    const pan = typeof ctx.createStereoPanner === 'function' ? ctx.createStereoPanner() : null;
    const way = s.through ? pipe(ctx, s.through) : null, end = pan ?? this.bus;
    src.connect(lp);
    if (way) { lp.connect(way.in); way.out.connect(out); } else lp.connect(out);
    out.connect(end);
    if (way?.hall) { out.connect(way.hall.in); way.hall.out.connect(end); }
    if (pan) { pan.pan.value = p.pan; pan.connect(this.bus); }
    // from its first sample a clip starts as it is; from the middle it needs a moment to come in
    const cut = s.t > 0.02;
    out.gain.value = cut ? 0 : p.gain;
    if (cut) out.gain.setTargetAtTime(p.gain, now, 0.01);
    src.start(now, Math.max(0, s.t));
    this.live.set(s.key, { key: s.key, src, out, lp, pan, from: now, offset: s.t, last: s.t, main: s.main, p, pipe: way, s });
  }
  /** `tail`: how long its hall may ring on; not while the game stands still */
  private end(l: Live, now: number, tc: number, tail = 0): void {
    if (this.live.get(l.key) === l) this.live.delete(l.key);
    quiet(() => l.out.gain.setTargetAtTime(0, now, tc));
    quiet(() => l.src.stop(now + tc * 5));
    const hall = l.pipe?.hall;
    if (hall && !tail) quiet(() => hall.out.gain.setTargetAtTime(0, now, tc));
    this.dying.push({ l, at: now + Math.max(tail, tc * 5) + 0.05 });
  }
  private drop(l: Live): void {
    for (const n of [l.src, l.lp, l.out, l.pan, ...(l.pipe?.nodes ?? [])]) if (n) quiet(() => n.disconnect());
    l.src.buffer = null; // (Safari keeps a buffer alive as long as its source)
  }
}

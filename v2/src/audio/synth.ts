// Tiny voice builder. Every helper creates 2-4 nodes inside one Voice, schedules
// them relative to the voice's start time and registers them for disposal.
// Shared "patches" (gong, taiko, bell...) are used by sfx, music and ambience alike.

import type { Bank, NoiseColor } from './bank';
import { EPS, Voice, rand } from './voice';

export interface NoiseOpts {
  t?: number;
  dur: number;
  a?: number;
  hold?: number;
  peak: number;
  color?: NoiseColor;
  type?: BiquadFilterType;
  f?: number;
  /** filter sweep target (reached at sw*dur, or dur if no f3) */
  f2?: number;
  /** second sweep target, reached at dur */
  f3?: number;
  sw?: number;
  q?: number;
  rate?: number;
  to?: AudioNode;
  /** linear (not exponential) decay - for swells */
  lin?: boolean;
}

export interface ToneOpts {
  t?: number;
  dur: number;
  a?: number;
  hold?: number;
  peak: number;
  w?: OscillatorType;
  f: number;
  f2?: number;
  /** glide time to f2 (default dur) */
  gl?: number;
  f3?: number;
  det?: number;
  to?: AudioNode;
  lin?: boolean;
}

export class S {
  constructor(
    readonly ctx: BaseAudioContext,
    readonly bank: Bank,
    readonly v: Voice,
    /** absolute start time */
    readonly t: number,
    /** pitch multiplier */
    readonly p = 1,
  ) {}

  get out(): AudioNode {
    return this.v.out;
  }

  gain(val: number, to: AudioNode = this.v.out): GainNode {
    const g = this.v.track(this.ctx.createGain());
    g.gain.value = val;
    g.connect(to);
    return g;
  }

  filter(type: BiquadFilterType, f: number, q = 0.7, to: AudioNode = this.v.out): BiquadFilterNode {
    const n = this.v.track(this.ctx.createBiquadFilter());
    n.type = type;
    n.frequency.value = clampF(f, this.ctx);
    n.Q.value = q;
    n.connect(to);
    return n;
  }

  /** attack-hold-exponential-decay envelope; t absolute */
  env(g: AudioParam, t: number, a: number, peak: number, dur: number, hold = 0, lin = false): void {
    a = Math.max(0.0015, a);
    peak = Math.max(EPS * 2, peak);
    const end = t + Math.max(dur, a + hold + 0.01);
    g.setValueAtTime(0, t);
    g.linearRampToValueAtTime(peak, t + a);
    if (hold > 0) g.setValueAtTime(peak, t + a + hold);
    if (lin) g.linearRampToValueAtTime(0, end);
    else g.exponentialRampToValueAtTime(EPS, end);
  }

  noise(o: NoiseOpts): BiquadFilterNode {
    const t = this.t + (o.t ?? 0);
    const dur = Math.max(0.01, o.dur);
    const g = this.gain(0, o.to);
    const f = this.filter(o.type ?? 'bandpass', (o.f ?? 1000) * this.p, o.q ?? 1, g);
    if (o.f2 !== undefined) {
      const fp = f.frequency;
      const nyq = nyquist(this.ctx);
      const tA = t + (o.f3 !== undefined ? dur * (o.sw ?? 0.4) : dur);
      fp.setValueAtTime(Math.min(nyq, (o.f ?? 1000) * this.p), t);
      fp.exponentialRampToValueAtTime(Math.min(nyq, Math.max(20, o.f2 * this.p)), tA);
      if (o.f3 !== undefined) fp.exponentialRampToValueAtTime(Math.min(nyq, Math.max(20, o.f3 * this.p)), t + dur);
    }
    const src = this.ctx.createBufferSource();
    const buf = this.bank.noise[o.color ?? 'w'];
    src.buffer = buf;
    src.loop = true;
    src.playbackRate.value = (o.rate ?? 1) * (o.color === 'w' ? 1 : this.p);
    src.connect(f);
    this.env(g.gain, t, o.a ?? 0.003, o.peak, dur, o.hold ?? 0, o.lin);
    this.v.run(src, t, t + dur + 0.02, Math.random() * (buf.duration - 0.1));
    return f;
  }

  tone(o: ToneOpts): OscillatorNode {
    const t = this.t + (o.t ?? 0);
    const dur = Math.max(0.01, o.dur);
    const g = this.gain(0, o.to);
    const osc = this.ctx.createOscillator();
    osc.type = o.w ?? 'sine';
    const fq = osc.frequency;
    fq.setValueAtTime(Math.max(1, o.f * this.p), t);
    if (o.f2 !== undefined) {
      fq.exponentialRampToValueAtTime(Math.max(1, o.f2 * this.p), t + Math.min(dur, o.gl ?? dur));
      if (o.f3 !== undefined) fq.exponentialRampToValueAtTime(Math.max(1, o.f3 * this.p), t + dur);
    }
    if (o.det) osc.detune.value = o.det;
    osc.connect(g);
    this.env(g.gain, t, o.a ?? 0.002, o.peak, dur, o.hold ?? 0, o.lin);
    this.v.run(osc, t, t + dur + 0.02);
    return osc;
  }

  /** inharmonic metallic ring: one sine per ratio, upper partials decay faster */
  ring(o: { t?: number; f: number; r: number[]; dur: number; peak: number; to?: AudioNode; a?: number; tilt?: number }): void {
    const tilt = o.tilt ?? 0.6;
    for (let i = 0; i < o.r.length; i++) {
      this.tone({
        t: o.t,
        f: o.f * o.r[i] * rand(0.997, 1.003),
        dur: o.dur / (1 + i * tilt),
        peak: o.peak / (1 + i * 0.45),
        a: o.a,
        to: o.to,
      });
    }
  }

  /** 2-op FM blip */
  fm(o: { t?: number; f: number; ratio: number; idx: number; idx2?: number; dur: number; peak: number; f2?: number; a?: number; w?: OscillatorType; to?: AudioNode }): void {
    const t = this.t + (o.t ?? 0);
    const dur = Math.max(0.01, o.dur);
    const car = this.tone({ t: o.t, f: o.f, f2: o.f2, dur, peak: o.peak, a: o.a, w: o.w, to: o.to });
    const mod = this.ctx.createOscillator();
    const mg = this.v.track(this.ctx.createGain());
    const fq = mod.frequency;
    fq.setValueAtTime(Math.max(1, o.f * o.ratio * this.p), t);
    if (o.f2 !== undefined) fq.exponentialRampToValueAtTime(Math.max(1, o.f2 * o.ratio * this.p), t + dur);
    const d0 = o.idx * o.f * this.p;
    mg.gain.setValueAtTime(d0, t);
    if (o.idx2 !== undefined) mg.gain.linearRampToValueAtTime(o.idx2 * (o.f2 ?? o.f) * this.p, t + dur);
    mod.connect(mg);
    mg.connect(car.frequency);
    this.v.run(mod, t, t + dur + 0.02);
  }

  /** Karplus-Strong string from the bank; `bend` semitones press-bend after the attack (guzheng) */
  pluck(o: { t?: number; m: number; peak: number; dur?: number; bend?: number; to?: AudioNode; lp?: number }): void {
    const t = this.t + (o.t ?? 0);
    const pb = this.bank.pluck(o.m);
    const rate = pb.rate * this.p;
    const dur = Math.max(0.05, Math.min(o.dur ?? pb.dur, pb.dur / this.p));
    let to = o.to ?? this.v.out;
    if (o.lp) to = this.filter('lowpass', o.lp, 0.5, to);
    const g = this.gain(0, to);
    g.gain.setValueAtTime(Math.max(EPS * 2, o.peak), t);
    g.gain.setValueAtTime(Math.max(EPS * 2, o.peak), t + dur * 0.7);
    g.gain.exponentialRampToValueAtTime(EPS, t + dur);
    const src = this.ctx.createBufferSource();
    src.buffer = pb.buf;
    src.playbackRate.setValueAtTime(rate, t);
    if (o.bend) {
      src.playbackRate.setValueAtTime(rate, t + 0.09);
      src.playbackRate.linearRampToValueAtTime(rate * Math.pow(2, o.bend / 12), t + 0.24);
    }
    src.connect(g);
    this.v.run(src, t, t + dur + 0.02, 0);
  }

  /** low-frequency modulation of a param from t (relative) for dur */
  lfo(param: AudioParam, rate: number, depth: number, t = 0, dur = 1, w: OscillatorType = 'sine'): OscillatorNode {
    const at = this.t + t;
    const o = this.ctx.createOscillator();
    o.type = w;
    o.frequency.value = rate;
    const g = this.v.track(this.ctx.createGain());
    g.gain.value = depth;
    o.connect(g);
    g.connect(param);
    this.v.run(o, at, at + dur + 0.02);
    return o;
  }

  /** extend lifetime (for tails that live in effects) */
  hold(until: number): void {
    if (this.t + until > this.v.end) this.v.end = this.t + until;
  }
}

export function nyquist(ctx: BaseAudioContext): number {
  return (ctx.sampleRate || 44100) * 0.49;
}
function clampF(f: number, ctx: BaseAudioContext): number {
  return Math.min(nyquist(ctx), Math.max(10, Number.isFinite(f) ? f : 1000));
}

// ---------------------------------------------------------------- shared patches

/** bronze gong: low fundamental, upper partials bloom late, noisy shimmer swell */
export function gong(s: S, t: number, hz: number, vel: number, dur = 4.5): void {
  const ratios = [1, 1.47, 2.09, 2.76];
  for (let i = 0; i < ratios.length; i++) {
    s.tone({ t: t + i * 0.012, f: hz * ratios[i] * 1.012, f2: hz * ratios[i], gl: 0.4, dur: dur / (1 + i * 0.35), peak: vel * (0.5 / (1 + i * 0.3)), a: 0.004 + i * 0.07 });
  }
  s.noise({ t, dur: dur * 0.6, a: 0.25, peak: vel * 0.06, color: 'p', type: 'bandpass', f: hz * 5, q: 1.2 });
  s.tone({ t, f: hz * 0.75, f2: hz * 0.5, dur: 0.35, peak: vel * 0.45 }); // mallet thud
}

/** temple bell: strike + long inharmonic hum */
export function bell(s: S, t: number, hz: number, vel: number, dur = 3.5): void {
  s.ring({ t, f: hz, r: [0.5, 1, 1.19, 2.0, 2.74], dur, peak: vel * 0.35, tilt: 0.45 });
  s.noise({ t, dur: 0.03, peak: vel * 0.2, type: 'highpass', f: 3000 });
}

/** small chime/bowl ping */
export function chime(s: S, t: number, hz: number, vel: number, dur = 1.2): void {
  s.tone({ t, f: hz, dur, peak: vel * 0.3 });
  s.tone({ t, f: hz * 2.76, dur: dur * 0.35, peak: vel * 0.1 });
}

/** taiko: pitched skin thump + slap */
export function taiko(s: S, t: number, vel: number, size = 1): void {
  const f = 110 / size;
  s.tone({ t, f: f * 1.6, f2: f * 0.5, gl: 0.16 * size, dur: 0.55 * size, peak: vel * 0.9 });
  s.tone({ t, f: f * 2.3, f2: f * 1.5, gl: 0.05, dur: 0.12, peak: vel * 0.25, w: 'triangle' });
  s.noise({ t, dur: 0.07, peak: vel * 0.35, color: 'b', type: 'lowpass', f: 900, q: 0.5 });
}

export function frameDrum(s: S, t: number, vel: number): void {
  s.tone({ t, f: 230, f2: 150, gl: 0.07, dur: 0.22, peak: vel * 0.45 });
  s.noise({ t, dur: 0.08, peak: vel * 0.35, type: 'bandpass', f: 1400, q: 0.8 });
}

/** woodblock: noise impulse through a ringing high-Q bandpass */
export function woodblock(s: S, t: number, vel: number, hz = 1100): void {
  s.noise({ t, dur: 0.07, peak: vel * 2.2, type: 'bandpass', f: hz, q: 22 });
  s.tone({ t, f: hz, dur: 0.05, peak: vel * 0.12, w: 'triangle' });
}

export function shaker(s: S, t: number, vel: number): void {
  s.noise({ t, dur: 0.055, a: 0.012, peak: vel * 0.18, type: 'highpass', f: 6500, q: 0.6 });
}

/** bo / nao chinese cymbal: trashy noise + metallic squares */
export function cymbal(s: S, t: number, vel: number, dur = 1.6): void {
  const hp = s.filter('highpass', 2400, 0.7);
  s.noise({ t, dur, peak: vel * 0.32, type: 'peaking', f: 5200, q: 1, to: hp });
  s.tone({ t, f: 587, w: 'square', dur: dur * 0.6, peak: vel * 0.05, to: hp });
  s.tone({ t, f: 845, w: 'square', dur: dur * 0.5, peak: vel * 0.04, to: hp });
}

/** sub thump with pitch drop, plus a quiet triangle overtone so phone speakers (no sub) still feel it */
export function thump(s: S, t: number, f: number, f2: number, dur: number, peak: number): void {
  s.tone({ t, f, f2, gl: dur * 0.5, dur, peak });
  s.tone({ t, f: f * 2, f2: f2 * 2, gl: dur * 0.4, dur: dur * 0.6, peak: peak * 0.28, w: 'triangle' });
}

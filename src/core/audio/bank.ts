// Pre-rendered buffers, built once at unlock: noise colours, a crackle bed,
// Karplus-Strong plucked strings (guzheng/pipa) and a procedural reverb IR.
// Everything is rendered in plain JS at the context's real sample rate.

import { clamp, mtof } from './voice';

export type NoiseColor = 'w' | 'p' | 'b' | 'c';

interface PluckBuf {
  buf: AudioBuffer;
  hz: number;
  dur: number;
}

const PLUCK_LO = 36;
const PLUCK_HI = 100;
const PLUCK_STEP = 4;

export class Bank {
  readonly noise: Record<NoiseColor, AudioBuffer>;
  readonly plucks: PluckBuf[] = [];
  readonly sr: number;

  constructor(ctx: BaseAudioContext) {
    this.sr = ctx.sampleRate || 48000;
    const len = Math.floor(this.sr * 2);
    this.noise = {
      w: mono(ctx, len, whiteFill),
      p: mono(ctx, len, pinkFill),
      b: mono(ctx, len, brownFill),
      c: mono(ctx, len, (d) => crackleFill(d, this.sr)),
    };
    for (let m = PLUCK_LO; m <= PLUCK_HI; m += PLUCK_STEP) this.plucks.push(renderPluck(ctx, this.sr, m));
  }

  /** nearest pre-rendered string + playback rate to hit `midi` exactly */
  pluck(midi: number): { buf: AudioBuffer; rate: number; dur: number } {
    const i = clamp(Math.round((midi - PLUCK_LO) / PLUCK_STEP), 0, this.plucks.length - 1);
    const p = this.plucks[i];
    const rate = mtof(midi) / p.hz;
    return { buf: p.buf, rate, dur: p.dur / rate };
  }

  /** stereo reverb impulse: pre-delay, sparse early reflections, darkening exponential tail */
  makeIR(ctx: BaseAudioContext, secs: number): AudioBuffer {
    const sr = this.sr;
    const len = Math.max(1, Math.floor(sr * secs));
    const ir = ctx.createBuffer(2, len, sr);
    const pre = Math.floor(sr * 0.011);
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch);
      let lp = 0;
      for (let i = pre; i < len; i++) {
        const t = (i - pre) / sr;
        const x = t / secs;
        const env = Math.exp(-6.9 * x) * (1 - Math.exp(-t * 180));
        // one-pole lowpass whose cutoff falls over time: air/stone absorption
        const a = 0.85 - 0.7 * x;
        lp += a * (Math.random() * 2 - 1 - lp);
        d[i] = lp * env;
      }
      // early reflections, decorrelated per channel
      for (let k = 0; k < 9; k++) {
        const at = pre + Math.floor(sr * (0.004 + Math.random() * 0.075));
        if (at < len) d[at] += (Math.random() < 0.5 ? -1 : 1) * (0.5 - k * 0.04);
      }
    }
    // energy-normalise (not peak): unit send ~= -3 dB of wet power, independent of length/rate
    let energy = 0;
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch);
      for (let i = 0; i < len; i++) energy += d[i] * d[i];
    }
    if (energy > 0) {
      const g = Math.sqrt(0.5 / (energy / 2));
      for (let ch = 0; ch < 2; ch++) {
        const d = ir.getChannelData(ch);
        for (let i = 0; i < len; i++) d[i] *= g;
      }
    }
    return ir;
  }
}

function mono(ctx: BaseAudioContext, len: number, fill: (d: Float32Array) => void): AudioBuffer {
  const b = ctx.createBuffer(1, len, ctx.sampleRate || 48000);
  fill(b.getChannelData(0));
  return b;
}

function whiteFill(d: Float32Array): void {
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}

function pinkFill(d: Float32Array): void {
  // Paul Kellet's economy pink filter
  let b0 = 0, b1 = 0, b2 = 0;
  for (let i = 0; i < d.length; i++) {
    const w = Math.random() * 2 - 1;
    b0 = 0.99765 * b0 + w * 0.099046;
    b1 = 0.963 * b1 + w * 0.2965164;
    b2 = 0.57 * b2 + w * 1.0526913;
    d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.2;
  }
}

function brownFill(d: Float32Array): void {
  let last = 0;
  for (let i = 0; i < d.length; i++) {
    last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
    d[i] = last * 3.5;
  }
}

/** sparse random clicks with tiny decaying tails: fire, fireworks, sparks, rain on tin */
function crackleFill(d: Float32Array, sr: number): void {
  const pClick = 90 / sr;
  let amp = 0, decay = 0;
  for (let i = 0; i < d.length; i++) {
    if (Math.random() < pClick) {
      amp = (0.3 + Math.random() * 0.7) * (Math.random() < 0.5 ? -1 : 1);
      decay = Math.exp(-1 / (sr * (0.0004 + Math.random() * 0.002)));
    }
    d[i] = amp * (Math.random() * 2 - 1);
    amp *= decay;
  }
}

/** Karplus-Strong string, silk-and-steel guzheng flavour; exact pitch is stored, not assumed */
function renderPluck(ctx: BaseAudioContext, sr: number, midi: number): PluckBuf {
  const hz0 = mtof(midi);
  const N = Math.max(2, Math.round(sr / hz0 - 0.5));
  const hz = sr / (N + 0.5);
  const dur = clamp(3.4 - (midi - 40) * 0.042, 1.1, 3.4);
  const t60 = dur * 1.05;
  const len = Math.floor(sr * dur);
  const b = ctx.createBuffer(1, len, sr);
  const out = b.getChannelData(0);
  const line = new Float32Array(N);
  // excitation: bright noise, softened a touch, with pick-position comb for a hollow-bright attack
  const bright = clamp(0.9 - (midi - 40) * 0.006, 0.45, 0.9);
  let lp = 0, mean = 0;
  for (let i = 0; i < N; i++) {
    lp += bright * (Math.random() * 2 - 1 - lp);
    line[i] = lp;
    mean += lp;
  }
  mean /= N;
  const pickN = Math.max(1, Math.floor(N * 0.13));
  const tmp = Float32Array.from(line);
  let pk = 0;
  for (let i = 0; i < N; i++) {
    line[i] = tmp[i] - mean - 0.55 * (tmp[(i + pickN) % N] - mean);
    pk = Math.max(pk, Math.abs(line[i]));
  }
  if (pk > 0) for (let i = 0; i < N; i++) line[i] /= pk;
  const rho = Math.pow(0.001, 1 / (hz * t60));
  let idx = 0, prev = 0;
  const fadeStart = Math.floor(len * 0.9);
  for (let n = 0; n < len; n++) {
    const r = line[idx];
    const y = rho * 0.5 * (r + prev);
    prev = r;
    line[idx] = y;
    out[n] = n >= fadeStart ? y * (1 - (n - fadeStart) / (len - fadeStart)) : y;
    if (++idx === N) idx = 0;
  }
  return { buf: b, hz, dur };
}

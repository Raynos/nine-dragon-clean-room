// Per-level ambience beds (continuous filtered noise + slow LFOs + sparse
// Poisson-scheduled one-shots) and the game-controlled continuous loops.

import type { Bank, NoiseColor } from './bank';
import { legato } from './instruments';
import { RECIPES } from './sfx';
import { S, bell, chime, nyquist } from './synth';
import type { LoopId } from './types';
import { VoicePool, chance, mtof, pick, quiet, rand } from './voice';

/** a long-running bundle of sources; nothing here is enveloped, gain is on `out` */
export class Rig {
  readonly out: GainNode;
  private nodes: AudioNode[] = [];
  private srcs: AudioScheduledSourceNode[] = [];
  private pitched: { param: AudioParam; base: number }[] = [];

  constructor(
    readonly ctx: BaseAudioContext,
    readonly bank: Bank,
    dest: AudioNode,
    gain = 0,
  ) {
    this.out = ctx.createGain();
    this.out.gain.value = gain;
    this.out.connect(dest);
    this.nodes.push(this.out);
  }

  private track<T extends AudioNode>(n: T): T {
    this.nodes.push(n);
    return n;
  }
  private start(s: AudioScheduledSourceNode, offset?: number): void {
    this.srcs.push(s);
    this.nodes.push(s);
    const t = this.ctx.currentTime;
    if (offset !== undefined) (s as AudioBufferSourceNode).start(t, offset);
    else s.start(t);
  }

  gain(g: number, to: AudioNode = this.out): GainNode {
    const n = this.track(this.ctx.createGain());
    n.gain.value = g;
    n.connect(to);
    return n;
  }

  filter(type: BiquadFilterType, f: number, q: number, to: AudioNode, pitched = false): BiquadFilterNode {
    const n = this.track(this.ctx.createBiquadFilter());
    n.type = type;
    n.frequency.value = Math.min(nyquist(this.ctx), f);
    n.Q.value = q;
    n.connect(to);
    if (pitched) this.pitched.push({ param: n.frequency, base: f });
    return n;
  }

  noise(color: NoiseColor, type: BiquadFilterType, f: number, q: number, g: number, pitched = false, to: AudioNode = this.out): { f: BiquadFilterNode; g: GainNode } {
    const gn = this.gain(g, to);
    const fl = this.filter(type, f, q, gn, pitched);
    const src = this.ctx.createBufferSource();
    src.buffer = this.bank.noise[color];
    src.loop = true;
    src.connect(fl);
    if (pitched && color !== 'w') this.pitched.push({ param: src.playbackRate, base: 1 });
    this.start(src, Math.random() * 1.8);
    return { f: fl, g: gn };
  }

  osc(type: OscillatorType, f: number, g: number, to: AudioNode = this.out, pitched = false): { o: OscillatorNode; g: GainNode } {
    const gn = this.gain(g, to);
    const o = this.ctx.createOscillator();
    o.type = type;
    o.frequency.value = f;
    o.connect(gn);
    if (pitched) this.pitched.push({ param: o.frequency, base: f });
    this.start(o);
    return { o, g: gn };
  }

  lfo(param: AudioParam, rate: number, depth: number, type: OscillatorType = 'sine', pitchedRate = false): OscillatorNode {
    const o = this.ctx.createOscillator();
    o.type = type;
    o.frequency.value = rate;
    const g = this.track(this.ctx.createGain());
    g.gain.value = depth;
    o.connect(g);
    g.connect(param);
    if (pitchedRate) this.pitched.push({ param: o.frequency, base: rate });
    this.start(o);
    return o;
  }

  setPitch(p: number, now: number, tc = 0.08): void {
    const nyq = nyquist(this.ctx);
    for (const x of this.pitched) quiet(() => x.param.setTargetAtTime(Math.min(nyq, Math.max(0.01, x.base * p)), now, tc));
  }

  stop(at: number): void {
    for (const s of this.srcs) quiet(() => s.stop(at));
  }

  dispose(): void {
    for (const n of this.nodes) quiet(() => n.disconnect());
    this.nodes = [];
    this.srcs = [];
    this.pitched = [];
  }
}

// ---------------------------------------------------------------- one-shots

type Shot = (s: S) => void;

const PENT_HI = [81, 84, 86, 88, 91, 93, 96, 98, 100];

const shots = {
  drip: (s: S) => {
    const f = rand(500, 900);
    s.tone({ f, f2: f * rand(2.2, 3.2), gl: 0.035, dur: 0.1, peak: 0.25 });
    if (chance(0.4)) s.tone({ t: 0.12, f: f * 1.4, f2: f * 3.5, gl: 0.03, dur: 0.07, peak: 0.08 });
  },
  pipeGroan: (s: S) => {
    const lp = s.filter('lowpass', 320, 4);
    const o = s.tone({ f: rand(46, 58), f2: rand(40, 46), dur: 2.6, a: 0.6, peak: 0.25, w: 'sawtooth', to: lp, lin: true });
    s.lfo(o.frequency, 3.1, 2, 0, 2.6);
  },
  clank: (s: S) => {
    s.ring({ f: rand(220, 700), r: [1, 2.4, 3.9], dur: 1.3, peak: 0.18 });
    s.noise({ dur: 0.04, peak: 0.3, type: 'highpass', f: 2000 });
  },
  steam: (s: S) => s.noise({ dur: rand(0.8, 1.6), a: 0.04, peak: 0.16, type: 'highpass', f: 3200, q: 0.5 }),
  hammer: (s: S) => {
    for (let i = 0; i < (chance(0.5) ? 2 : 3); i++) {
      s.ring({ t: i * 0.42, f: 520, r: [1, 2.6, 4.1], dur: 0.8, peak: 0.12 });
      s.tone({ t: i * 0.42, f: 120, f2: 60, dur: 0.15, peak: 0.3 });
    }
  },
  distantBell: (s: S) => bell(s, 0, rand(250, 420), 0.3, 5),
  moan: (s: S) => {
    const bp = s.filter('bandpass', 500, 2);
    const o = s.tone({ f: rand(180, 230), f2: rand(150, 180), dur: 3, a: 1, peak: 0.12, w: 'triangle', to: bp, lin: true });
    s.lfo(o.frequency, 4.6, 5, 0, 3);
  },
  windChime: (s: S) => {
    for (let i = 0; i < 4; i++) chime(s, i * rand(0.08, 0.25), mtof(pick(PENT_HI)), 0.12, 1.6);
  },
  sizzle: (s: S) => s.noise({ dur: rand(1, 2), a: 0.03, peak: 0.25, color: 'c', type: 'highpass', f: 3500, q: 0.5 }),
  clink: (s: S) => s.ring({ f: rand(2900, 3600), r: [1, 2.7], dur: 0.25, peak: 0.1 }),
  vendorCall: (s: S) => {
    const bp = s.filter('bandpass', rand(800, 1000), 4);
    const f = rand(180, 260);
    s.tone({ f, f2: f * 1.35, f3: f * 1.1, dur: rand(0.5, 0.8), a: 0.05, peak: 0.3, w: 'sawtooth', to: bp });
    if (chance(0.6)) s.tone({ t: 0.85, f: f * 1.2, f2: f * 0.95, dur: 0.5, a: 0.05, peak: 0.25, w: 'sawtooth', to: bp });
  },
  mahjong: (s: S) => {
    const n = 2 + ((Math.random() * 3) | 0);
    for (let i = 0; i < n; i++) s.noise({ t: i * rand(0.05, 0.12), dur: 0.05, peak: 0.6, type: 'bandpass', f: rand(2000, 2600), q: 14 });
  },
  bird: (s: S) => {
    const n = 2 + ((Math.random() * 4) | 0);
    const f = rand(2800, 4200);
    for (let i = 0; i < n; i++) s.fm({ t: i * rand(0.07, 0.12), f: f * rand(0.9, 1.1), f2: f * rand(1.1, 1.5), ratio: 1.5, idx: 0.7, dur: 0.06, peak: 0.07 });
  },
  songbird: (s: S) => {
    const n = 4 + ((Math.random() * 5) | 0);
    let t = 0;
    for (let i = 0; i < n; i++) {
      const f = mtof(pick(PENT_HI)) * 2;
      const trill = chance(0.3);
      s.fm({ t, f, f2: trill ? f * 1.12 : f * rand(0.95, 1.05), ratio: 2, idx: trill ? 1.5 : 0.4, dur: trill ? 0.14 : 0.08, peak: 0.06 });
      t += rand(0.08, 0.16);
    }
  },
  pour: (s: S) => s.noise({ dur: 1.4, a: 0.2, peak: 0.12, type: 'bandpass', f: 1200, f2: 2600, q: 3, lin: true }),
  stationChime: (s: S) => {
    const seq = pick([[76, 72, 79], [72, 76, 79, 84], [79, 76, 72]]);
    for (let i = 0; i < seq.length; i++) chime(s, i * 0.38, mtof(seq[i]), 0.35, 1.6);
  },
  railClatter: (s: S) => {
    for (let i = 0; i < 8; i++) {
      const t = i * 0.28;
      for (const d of [0, 0.08]) s.noise({ t: t + d, dur: 0.03, peak: 0.25 * (1 - i / 9), type: 'bandpass', f: 1300, q: 2 });
    }
  },
  glassChime: (s: S) => {
    const n = 1 + ((Math.random() * 3) | 0);
    for (let i = 0; i < n; i++) {
      const f = mtof(pick(PENT_HI));
      s.tone({ t: i * rand(0.05, 0.2), f, dur: 1.4, peak: 0.07 });
      s.tone({ t: i * rand(0.05, 0.2), f: f * 2.76, dur: 0.6, peak: 0.025 });
    }
  },
  gust: (s: S) => s.noise({ dur: rand(2, 3.5), a: 1, peak: 0.35, color: 'p', type: 'bandpass', f: 280, f2: 1100, f3: 380, sw: 0.5, q: 1.2, lin: true }),
  creak: (s: S) => {
    const n = s.noise({ dur: 1.2, a: 0.2, peak: 0.12, type: 'bandpass', f: rand(500, 800), q: 14, lin: true });
    s.lfo(n.frequency, 19, 70, 0, 1.2, 'sawtooth');
  },
  cableTwang: (s: S) => {
    s.tone({ f: rand(140, 190), f2: rand(120, 140), dur: 1.6, peak: 0.15, w: 'triangle' });
    s.ring({ f: 900, r: [1, 2.3], dur: 0.8, peak: 0.04 });
  },
  thunderFar: (s: S) => RECIPES.thunder_far.fn(s),
};

interface EvDef {
  rate: number; // per second
  shot: Shot | 'erhu';
  gain: number;
  /** distance lowpass cutoff */
  lp?: number;
}
interface BedDef {
  reverb: number;
  /** bed level, normalised so every level sits around -26 dB RMS at ambience=1 */
  gain: number;
  build(r: Rig): void;
  events: EvDef[];
}

function crowd(r: Rig, level: number): void {
  for (const [f, q, g, rate] of [[450, 1.2, 0.12, 0.4], [1000, 1.5, 0.08, 0.7], [2200, 2, 0.03, 1.1]] as const) {
    const n = r.noise('p', 'bandpass', f, q, g * level);
    r.lfo(n.g.gain, rate * rand(0.8, 1.2), g * level * 0.45);
  }
  const b = r.noise('p', 'bandpass', 700, 3, 0.06 * level);
  r.lfo(b.g.gain, 4.3, 0.05 * level); // syllable rate
  r.lfo(b.f.frequency, 0.5, 200);
}

const BEDS: Record<number, BedDef> = {
  1: { reverb: 0.85, gain: 0.35, build: (r) => {
    const w = r.noise('b', 'lowpass', 320, 0.7, 0.35);
    r.lfo(w.g.gain, 0.08, 0.12);
    const l = r.noise('p', 'bandpass', 600, 1, 0.08);
    r.lfo(l.g.gain, 0.3, 0.06);
  }, events: [
    { rate: 1.4, shot: shots.drip, gain: 0.6 },
    { rate: 0.03, shot: shots.pipeGroan, gain: 0.7, lp: 900 },
    { rate: 0.05, shot: shots.clank, gain: 0.35, lp: 1800 },
  ] },
  2: { reverb: 0.5, gain: 0.3, build: (r) => {
    r.noise('b', 'lowpass', 130, 0.7, 0.55);
    r.osc('sine', 50, 0.06);
    r.osc('sine', 100, 0.03);
    const h = r.noise('w', 'highpass', 4000, 0.5, 0.03);
    r.lfo(h.g.gain, 0.07, 0.025);
  }, events: [
    { rate: 0.35, shot: shots.clank, gain: 0.5, lp: 4000 },
    { rate: 0.12, shot: shots.steam, gain: 0.6 },
    { rate: 0.15, shot: shots.hammer, gain: 0.5, lp: 2500 },
  ] },
  3: { reverb: 0.7, gain: 0.85, build: (r) => {
    const w = r.noise('p', 'bandpass', 500, 0.8, 0.2);
    r.lfo(w.f.frequency, 0.07, 250);
    r.lfo(w.g.gain, 0.11, 0.1);
    const wh = r.noise('w', 'bandpass', 1800, 8, 0.05);
    r.lfo(wh.f.frequency, 0.05, 500);
  }, events: [
    { rate: 0.07, shot: shots.distantBell, gain: 0.5, lp: 1600 },
    { rate: 0.03, shot: shots.moan, gain: 0.6 },
    { rate: 0.05, shot: shots.windChime, gain: 0.5 },
  ] },
  4: { reverb: 0.3, gain: 1.4, build: (r) => crowd(r, 1), events: [
    { rate: 0.12, shot: shots.sizzle, gain: 0.6 },
    { rate: 0.3, shot: shots.clink, gain: 0.5 },
    { rate: 0.07, shot: shots.vendorCall, gain: 0.45, lp: 3000 },
    { rate: 0.15, shot: shots.mahjong, gain: 0.35 },
  ] },
  5: { reverb: 0.35, gain: 1.6, build: (r) => {
    crowd(r, 0.4);
    const l = r.noise('p', 'highpass', 2500, 0.5, 0.02);
    r.lfo(l.g.gain, 0.13, 0.015);
  }, events: [
    { rate: 0.25, shot: shots.bird, gain: 0.5 },
    { rate: 0.02, shot: 'erhu', gain: 1, lp: 2200 },
    { rate: 0.05, shot: shots.clink, gain: 0.3 },
  ] },
  6: { reverb: 0.25, gain: 1.6, build: (r) => crowd(r, 0.75), events: [
    { rate: 0.3, shot: shots.songbird, gain: 0.55 },
    { rate: 0.25, shot: shots.clink, gain: 0.5 },
    { rate: 0.1, shot: shots.mahjong, gain: 0.35 },
    { rate: 0.04, shot: shots.pour, gain: 0.5 },
  ] },
  7: { reverb: 0.4, gain: 0.38, build: (r) => {
    r.osc('sine', 50, 0.07);
    r.osc('sine', 150, 0.02);
    r.noise('b', 'lowpass', 180, 0.7, 0.25);
    r.noise('w', 'bandpass', 7000, 2, 0.008);
  }, events: [
    { rate: 0.03, shot: shots.stationChime, gain: 0.5, lp: 3500 },
    { rate: 0.08, shot: shots.railClatter, gain: 0.5, lp: 2500 },
    { rate: 0.05, shot: shots.steam, gain: 0.35 },
  ] },
  8: { reverb: 0.6, gain: 0.9, build: (r) => {
    const f = r.noise('w', 'bandpass', 3500, 0.5, 0.05);
    r.lfo(f.g.gain, 0.21, 0.012);
    r.noise('p', 'lowpass', 900, 0.7, 0.06);
    r.noise('p', 'lowpass', 500, 0.7, 0.04);
  }, events: [
    { rate: 0.45, shot: shots.glassChime, gain: 0.6 },
    { rate: 0.03, shot: shots.bird, gain: 0.3 },
  ] },
  9: { reverb: 0.3, gain: 0.85, build: (r) => {
    const w = r.noise('p', 'bandpass', 400, 0.7, 0.25);
    r.lfo(w.f.frequency, 0.09, 220);
    r.lfo(w.g.gain, 0.13, 0.12);
    const h = r.noise('w', 'bandpass', 1300, 2, 0.06);
    r.lfo(h.f.frequency, 0.17, 500);
    r.osc('sine', 2400, 0.008);
    const a = r.osc('sine', 2406, 0.008);
    r.lfo(a.o.frequency, 0.2, 15);
  }, events: [
    { rate: 0.12, shot: shots.gust, gain: 0.6 },
    { rate: 0.04, shot: shots.thunderFar, gain: 0.7 },
    { rate: 0.06, shot: shots.creak, gain: 0.5 },
    { rate: 0.04, shot: shots.cableTwang, gain: 0.5 },
  ] },
};

export function levelReverb(level: number): number | undefined {
  return BEDS[level]?.reverb;
}

interface LiveEv extends EvDef {
  next: number;
}

export class Ambience {
  readonly pool = new VoicePool(14, 'oldest');
  level = 0;
  private cur: { rig: Rig; evs: LiveEv[] } | null = null;
  private old: { rig: Rig; killAt: number }[] = [];

  constructor(
    private readonly ctx: BaseAudioContext,
    private readonly bank: Bank,
    private readonly bus: AudioNode,
  ) {}

  set(level: number, now: number): void {
    const lv = Number.isFinite(level) ? Math.round(level) : 0;
    const def = BEDS[lv];
    if (lv === this.level && (this.cur || !def)) return;
    this.level = def ? lv : 0;
    if (this.cur) {
      const r = this.cur.rig;
      quiet(() => r.out.gain.setTargetAtTime(0, now, 0.7));
      r.stop(now + 4);
      this.old.push({ rig: r, killAt: now + 4.2 });
      this.cur = null;
    }
    if (!def) return;
    const rig = new Rig(this.ctx, this.bank, this.bus, 0);
    def.build(rig);
    rig.out.gain.setTargetAtTime(def.gain, now, 0.7);
    this.cur = { rig, evs: def.events.map((e) => ({ ...e, next: now + expo(e.rate) * 0.5 + 0.5 })) };
  }

  tick(now: number, until: number): void {
    this.pool.prune(now);
    for (let i = this.old.length - 1; i >= 0; i--) {
      if (now > this.old[i].killAt) {
        this.old[i].rig.dispose();
        this.old.splice(i, 1);
      }
    }
    if (!this.cur) return;
    for (const e of this.cur.evs) {
      if (e.next < now - 1) e.next = now + expo(e.rate); // stalled: don't burst
      let guard = 0;
      while (e.next < until && guard++ < 4) {
        this.fire(e, Math.max(now, e.next));
        e.next += expo(e.rate);
      }
    }
  }

  private fire(e: EvDef, t: number): void {
    if (!this.cur) return;
    const ctx = this.ctx;
    const v = this.pool.alloc(ctx, ctx.currentTime, t, 'amb', e.gain * rand(0.5, 1));
    let head: AudioNode = v.out;
    if (e.lp) {
      const lp = v.track(ctx.createBiquadFilter());
      lp.type = 'lowpass';
      lp.frequency.value = e.lp;
      head.connect(lp);
      head = lp;
    }
    if (typeof ctx.createStereoPanner === 'function') {
      const p = v.track(ctx.createStereoPanner());
      p.pan.value = rand(-0.85, 0.85);
      head.connect(p);
      head = p;
    }
    head.connect(this.cur.rig.out);
    if (e.shot === 'erhu') {
      // a distant erhu phrase somewhere across the square
      const ic = { ctx, bank: this.bank, pool: this.pool, out: v.out, echo: v.out };
      const root = pick([69, 72, 74]);
      const notes = [0, 3, 5, 3, 2].slice(0, 3 + ((Math.random() * 3) | 0)).map((d, i) => ({ at: i * 0.55, midi: root + d, dur: 0.6 }));
      legato(ic, t, notes, 0.035, 'erhu');
      v.end = Math.max(v.end, t + notes.length * 0.55 + 1);
      return;
    }
    e.shot(new S(ctx, this.bank, v, t, rand(0.94, 1.06)));
  }

  get voices(): number {
    return this.pool.count;
  }

  dispose(): void {
    this.cur?.rig.dispose();
    for (const o of this.old) o.rig.dispose();
    this.cur = null;
    this.old = [];
    this.pool.disposeAll();
  }
}

function expo(rate: number): number {
  return -Math.log(1 - Math.random() * 0.999) / Math.max(0.001, rate);
}

// ---------------------------------------------------------------- loops

export const LOOP_BUS: Record<LoopId, 'sfx' | 'amb'> = {
  wind: 'sfx', glide: 'sfx', monorail: 'sfx', zip: 'sfx', charge: 'sfx',
  rain: 'amb', furnace: 'amb', storm: 'amb', crowd: 'amb', water: 'amb',
};

export function buildLoop(id: LoopId, r: Rig): void {
  switch (id) {
    case 'wind': {
      const a = r.noise('p', 'bandpass', 700, 0.6, 0.48, true);
      r.lfo(a.g.gain, 0.3, 0.12);
      r.noise('b', 'lowpass', 250, 0.7, 0.48, true);
      break;
    }
    case 'glide': {
      r.noise('p', 'bandpass', 900, 0.8, 0.45, true);
      const fl = r.noise('p', 'bandpass', 320, 1, 0.25, true);
      r.lfo(fl.g.gain, 11, 0.22, 'triangle', true); // oil-paper canopy flutter
      break;
    }
    case 'rain': {
      const hp = r.filter('lowpass', 9000, 0.5, r.out);
      r.noise('p', 'highpass', 1200, 0.5, 0.35, false, hp);
      r.noise('c', 'highpass', 3000, 0.5, 0.25, true);
      break;
    }
    case 'monorail': {
      const lp = r.filter('lowpass', 420, 1.5, r.out, true);
      r.osc('sawtooth', 55, 0.15, lp, true);
      r.osc('sawtooth', 82.5, 0.07, lp, true);
      r.noise('b', 'lowpass', 300, 0.7, 0.3, true);
      const c = r.noise('w', 'bandpass', 1500, 2, 0.03);
      r.lfo(c.g.gain, 2.2, 0.03, 'square', true); // joint clack
      break;
    }
    case 'zip': {
      const bp = r.filter('bandpass', 1200, 2, r.out, true);
      r.osc('sawtooth', 300, 0.1, bp, true);
      r.noise('p', 'bandpass', 2500, 1.5, 0.35, true);
      break;
    }
    case 'charge': {
      const lp = r.filter('lowpass', 2500, 2, r.out, true);
      const a = r.osc('sawtooth', 220, 0.07, lp, true);
      r.osc('square', 331, 0.04, lp, true);
      r.lfo(a.g.gain, 8, 0.05, 'sine', true);
      r.noise('c', 'highpass', 4000, 0.5, 0.12, true);
      break;
    }
    case 'furnace': {
      const a = r.noise('b', 'lowpass', 200, 0.7, 0.6, true);
      r.lfo(a.g.gain, 0.5, 0.2);
      r.noise('c', 'bandpass', 1500, 0.8, 0.2, true);
      break;
    }
    case 'storm': {
      const w = r.noise('p', 'bandpass', 500, 0.6, 0.45, true);
      r.lfo(w.f.frequency, 0.15, 260);
      r.lfo(w.g.gain, 0.23, 0.2);
      r.noise('p', 'highpass', 1500, 0.5, 0.22);
      break;
    }
    case 'crowd':
      crowd(r, 3);
      break;
    case 'water': {
      r.noise('b', 'lowpass', 400, 0.7, 0.4, true);
      const l = r.noise('p', 'bandpass', 900, 1, 0.12, true);
      r.lfo(l.g.gain, 0.4, 0.08);
      break;
    }
  }
}

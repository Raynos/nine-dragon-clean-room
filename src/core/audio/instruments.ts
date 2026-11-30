// Music instruments. Each call allocates one Voice from the music pool and
// returns immediately; all timing is absolute (scheduled ahead by the sequencer).

import type { Bank } from './bank';
import { S, cymbal, frameDrum, gong, shaker, taiko, woodblock } from './synth';
import { VoicePool, mtof, rand } from './voice';

export interface IC {
  ctx: BaseAudioContext;
  bank: Bank;
  pool: VoicePool;
  /** player output (crossfaded per mood) */
  out: AudioNode;
  /** tempo-synced echo send */
  echo: AudioNode;
}

function voice(ic: IC, t: number, tag: string, gain: number, pan = 0, echo = false): S {
  const ctx = ic.ctx;
  const v = ic.pool.alloc(ctx, ctx.currentTime, t, tag, gain);
  if (pan !== 0 && typeof ctx.createStereoPanner === 'function') {
    const p = v.track(ctx.createStereoPanner());
    p.pan.value = pan;
    v.out.connect(p);
    p.connect(ic.out);
  } else v.out.connect(ic.out);
  if (echo) v.out.connect(ic.echo);
  return new S(ctx, ic.bank, v, t, 1);
}

/** guzheng: long KS pluck, optional press-bend; pan by register like a real 21-string table */
export function zheng(ic: IC, t: number, midi: number, vel: number, o: { dur?: number; bend?: number; echo?: boolean } = {}): void {
  const pan = Math.max(-0.6, Math.min(0.6, (midi - 66) / 30));
  const s = voice(ic, t, 'zheng', 1, pan, o.echo);
  s.pluck({ m: midi, peak: vel, dur: o.dur, bend: o.bend });
}

/** pipa: brighter, shorter, with optional tremolo (lunzhi) over `dur` */
export function pipa(ic: IC, t: number, midi: number, vel: number, dur: number, trem = false): void {
  const s = voice(ic, t, 'pipa', 1, rand(-0.25, 0.25));
  if (!trem) {
    s.pluck({ m: midi, peak: vel, dur: Math.min(0.6, Math.max(0.15, dur * 1.5)) });
    return;
  }
  const n = Math.max(2, Math.min(14, Math.floor(dur / 0.06)));
  for (let i = 0; i < n; i++) s.pluck({ t: i * 0.06 + rand(-0.004, 0.004), m: midi, peak: vel * (0.6 + 0.4 * Math.sin((i / n) * Math.PI)), dur: 0.2 });
}

export interface LegatoNote {
  /** seconds after phrase start */
  at: number;
  midi: number;
  dur: number;
}

/**
 * One continuous bowed/blown line: a single oscillator glides between notes
 * (portamento) with delayed vibrato. 'erhu' = nasal saw through a formant peak;
 * 'brass' = detuned saws with a per-note filter swell (dragon motif).
 */
export function legato(ic: IC, t: number, notes: LegatoNote[], vel: number, kind: 'erhu' | 'brass', pan = 0): void {
  if (!notes.length) return;
  const ctx = ic.ctx;
  const last = notes[notes.length - 1];
  const end = t + last.at + last.dur;
  const s = voice(ic, t, kind, 1, pan, kind === 'erhu');
  const amp = s.gain(0);
  let pre: AudioNode = amp;
  let filt: BiquadFilterNode | null = null;
  if (kind === 'erhu') {
    const lp = s.filter('lowpass', 3400, 0.7, amp);
    pre = s.filter('peaking', 1150, 2.2, lp);
    (pre as BiquadFilterNode).gain.value = 10;
  } else {
    filt = s.filter('lowpass', 600, 2.5, amp);
    pre = filt;
  }
  const osc = ctx.createOscillator();
  osc.type = 'sawtooth';
  osc.connect(pre);
  const fq = osc.frequency;
  let osc2: OscillatorNode | null = null;
  if (kind === 'brass') {
    osc2 = ctx.createOscillator();
    osc2.type = 'sawtooth';
    osc2.detune.value = 9;
    osc2.connect(pre);
  }
  // vibrato
  const vib = ctx.createOscillator();
  vib.frequency.value = kind === 'erhu' ? rand(5.2, 6.0) : 4.5;
  const vg = s.v.track(ctx.createGain());
  vg.gain.value = 0;
  vib.connect(vg);
  vg.connect(fq);
  if (osc2) vg.connect(osc2.frequency);

  const g = amp.gain;
  g.setValueAtTime(0, t);
  fq.setValueAtTime(mtof(notes[0].midi), t);
  if (osc2) osc2.frequency.setValueAtTime(mtof(notes[0].midi), t);
  for (let i = 0; i < notes.length; i++) {
    const n = notes[i];
    const at = t + n.at;
    const hz = mtof(n.midi);
    const port = i === 0 ? 0.001 : kind === 'erhu' ? 0.035 : 0.05;
    fq.setTargetAtTime(hz, at, port);
    if (osc2) osc2.frequency.setTargetAtTime(hz, at, port);
    // bow pressure swell per note; slight dip before the next
    g.setTargetAtTime(vel, at, kind === 'erhu' ? 0.05 : 0.04);
    if (n.dur > 0.3) g.setTargetAtTime(vel * 0.7, at + n.dur * 0.6, n.dur * 0.3);
    // delayed vibrato
    vg.gain.setTargetAtTime(0, at, 0.02);
    if (n.dur > 0.25) vg.gain.setTargetAtTime(hz * (kind === 'erhu' ? 0.014 : 0.008), at + Math.min(0.25, n.dur * 0.4), 0.12);
    if (filt) {
      filt.frequency.setTargetAtTime(Math.min(4000, hz * 9), at, 0.05);
      filt.frequency.setTargetAtTime(hz * 3, at + 0.12, Math.max(0.05, n.dur * 0.5));
    }
  }
  g.setTargetAtTime(0, end, 0.12);
  s.v.run(osc, t, end + 0.8);
  if (osc2) s.v.run(osc2, t, end + 0.8);
  s.v.run(vib, t, end + 0.8);
}

/** slow synth pad chord: 2 detuned saws per note through one lowpass; 'choir' adds vowel formants */
export function pad(ic: IC, t: number, midis: number[], dur: number, vel: number, choir = false, bright = 1): void {
  const s = voice(ic, t, 'pad', 1, 0);
  const g = s.gain(0);
  let into: AudioNode;
  if (choir) {
    const f1 = s.filter('bandpass', 720, 2.2, g);
    const f2 = s.filter('bandpass', 1180, 3, g);
    const mix = s.gain(1, f1);
    mix.connect(f2);
    into = s.filter('lowpass', 2400, 0.5, mix);
  } else {
    into = s.filter('lowpass', 750 * bright, 0.8, g);
    s.lfo((into as BiquadFilterNode).frequency, 0.15, 220 * bright, 0, dur);
  }
  const atk = Math.min(1.2, dur * 0.3);
  vel *= 1 / Math.sqrt(midis.length * 2);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vel, t + atk);
  g.gain.setValueAtTime(vel, t + dur);
  g.gain.linearRampToValueAtTime(0, t + dur + 1.6);
  for (const m of midis) {
    for (const d of [-7, 7]) {
      const o = ic.ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = mtof(m);
      o.detune.value = d + rand(-2, 2);
      o.connect(into);
      s.v.run(o, t, t + dur + 1.7);
    }
  }
}

/** low drone: root + fifth, dark, with slow filter breathing */
export function drone(ic: IC, t: number, midi: number, dur: number, vel: number): void {
  const s = voice(ic, t, 'drone', 1, 0);
  const lp = s.filter('lowpass', 260, 3);
  s.lfo(lp.frequency, 0.09, 120, 0, dur + 2);
  s.tone({ t: 0, f: mtof(midi), dur: dur + 2, a: 1.5, hold: dur - 1.5, peak: vel, w: 'sawtooth', to: lp, lin: true });
  s.tone({ t: 0, f: mtof(midi + 7), dur: dur + 2, a: 2, hold: dur - 2, peak: vel * 0.6, w: 'sawtooth', det: 5, to: lp, lin: true });
  s.tone({ t: 0, f: mtof(midi - 12), dur: dur + 2, a: 1.5, hold: dur - 1.5, peak: vel * 0.8, to: lp, lin: true });
}

/** sub bass pulse (sine) with optional neon growl layer */
export function bass(ic: IC, t: number, midi: number, dur: number, vel: number, growl = false): void {
  const s = voice(ic, t, 'bass', 1, 0);
  s.tone({ f: mtof(midi), dur: Math.max(0.12, dur), a: 0.006, peak: vel });
  s.tone({ f: mtof(midi + 12), dur: Math.max(0.1, dur * 0.8), a: 0.006, peak: vel * 0.22, w: 'triangle' }); // audible on phone speakers
  if (growl) {
    const lp = s.filter('lowpass', 300, 4);
    lp.frequency.setValueAtTime(900, t);
    lp.frequency.exponentialRampToValueAtTime(180, t + Math.max(0.1, dur * 0.8));
    s.tone({ f: mtof(midi), dur: Math.max(0.12, dur), a: 0.004, peak: vel * 0.35, w: 'sawtooth', to: lp });
  }
}

/** detuned neon arp blip with filter pluck, into the echo */
export function arp(ic: IC, t: number, midi: number, dur: number, vel: number, pan: number): void {
  const s = voice(ic, t, 'arp', 1, pan, true);
  const lp = s.filter('lowpass', 900, 6);
  lp.frequency.setValueAtTime(Math.min(9000, mtof(midi) * 8), t);
  lp.frequency.exponentialRampToValueAtTime(Math.max(200, mtof(midi) * 1.2), t + Math.max(0.06, dur));
  s.tone({ f: mtof(midi), dur, peak: vel, w: 'sawtooth', det: -6, to: lp });
  s.tone({ f: mtof(midi), dur, peak: vel * 0.7, w: 'square', det: 6, to: lp });
}

/** high glassy harmonic ping */
export function harmonic(ic: IC, t: number, hz: number, vel: number, dur = 2.5): void {
  const s = voice(ic, t, 'harm', 1, rand(-0.7, 0.7), true);
  s.tone({ f: hz, dur, a: 0.02, peak: vel });
  s.tone({ f: hz * 2.001, dur: dur * 0.4, a: 0.02, peak: vel * 0.25 });
}

export const drums = {
  taiko(ic: IC, t: number, vel: number, size = 1): void {
    taiko(voice(ic, t, 'taiko', 1, rand(-0.1, 0.1)), 0, vel, size);
  },
  frame(ic: IC, t: number, vel: number): void {
    frameDrum(voice(ic, t, 'frame', 1, 0.15), 0, vel);
  },
  block(ic: IC, t: number, vel: number, hi = true): void {
    woodblock(voice(ic, t, 'block', 1, hi ? 0.35 : -0.35), 0, vel, hi ? 1250 : 820);
  },
  shaker(ic: IC, t: number, vel: number): void {
    shaker(voice(ic, t, 'shaker', 1, -0.3), 0, vel);
  },
  cymbal(ic: IC, t: number, vel: number): void {
    cymbal(voice(ic, t, 'cymbal', 1, 0.2), 0, vel);
  },
  gong(ic: IC, t: number, vel: number, hz = 98): void {
    gong(voice(ic, t, 'gong', 1, 0), 0, hz, vel, 5);
  },
};

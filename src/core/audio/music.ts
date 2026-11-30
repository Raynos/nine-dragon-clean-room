// Generative score. A lookahead sequencer (16th-note grid, 4-bar phrases) drives
// one Player per mood; mood changes crossfade two Players over ~2 s.
//
// Language: Chinese pentatonic modes over one shared pitch set (A C D E G) for
// most moods, so crossfades never clash, with E yu for the final boss.
// The main motif (A E D C D G A in A yu) recurs everywhere: plucked in peace,
// bowed in combat, augmented on brass + choir as the dragon motif.

import type { Bank } from './bank';
import { type IC, arp, bass, drone, drums, harmonic, legato, pad, pipa, zheng } from './instruments';
import type { MusicMood } from './types';
import { VoicePool, chance, clamp, mtof, pick, quiet, rand } from './voice';

const MODES = {
  gong: [0, 2, 4, 7, 9],
  shang: [0, 2, 5, 7, 10],
  jue: [0, 3, 5, 8, 10],
  zhi: [0, 2, 5, 7, 9],
  yu: [0, 3, 5, 7, 10],
} as const;
type ModeName = keyof typeof MODES;

interface Note {
  off: number; // steps from line start
  idx: number; // scale index (0 = tonic, 5 = octave)
  dur: number; // steps
}

/** the main motif: scale indices + durations in 16ths (2 bars) */
export const MOTIF: readonly Note[] = (() => {
  const idx = [0, 3, 2, 1, 2, -1, 0];
  const dur = [4, 6, 2, 2, 2, 4, 12];
  let off = 0;
  return idx.map((i, k) => {
    const n = { off, idx: i, dur: dur[k] };
    off += dur[k];
    return n;
  });
})();

const PROGS: readonly number[][] = [
  [0, 4, 1, 0], [0, 1, 2, 3], [0, 2, 4, 0], [0, 3, 1, 4], [0, 0, 4, 3], [0, 3, 4, 0], [0, 1, 4, 0], [2, 1, 4, 0],
];
const CELLS: readonly number[][] = [
  [4, 4, 8], [2, 2, 4, 8], [6, 2, 8], [4, 2, 2, 8], [3, 3, 2, 8], [8, 4, 4], [4, 4, 4, 4], [2, 2, 2, 2, 4, 4], [12, 4], [6, 6, 4],
];
const END_CELLS = CELLS.filter((c) => c[c.length - 1] >= 8);

const pat = (s: string): boolean[] => [...s].map((c) => c !== '.');

function motif(aug = 1, transpose = 0): Note[] {
  return MOTIF.map((n) => ({ off: n.off * aug, idx: n.idx + transpose, dur: Math.max(1, n.dur * aug) }));
}

/** a composed-feeling answer phrase: rhythmic cells, stepwise walk, resolves on `end` */
function answer(bars: number, start: number, end: number): Note[] {
  const out: Note[] = [];
  let off = 0;
  let idx = start;
  for (let b = 0; b < bars; b++) {
    const cell = b === bars - 1 ? pick(END_CELLS) : pick(CELLS);
    for (let k = 0; k < cell.length; k++) {
      const d = cell[k];
      const lastNote = b === bars - 1 && k === cell.length - 1;
      if (lastNote) idx = end;
      else if (b === bars - 1 && k === cell.length - 2) idx = end + pick([1, -1, 2]);
      if (out.length === 0 || lastNote || !chance(0.12)) out.push({ off, idx, dur: d });
      off += d;
      idx = clamp(idx + pick([-2, -1, -1, -1, 1, 1, 1, 2, 0, 3, -3]), -2, 8);
    }
  }
  return out;
}

interface MoodDef {
  bpm: number;
  root: number;
  mode: ModeName;
  fadeIn: number;
  plan(p: Player): void;
  step(p: Player, n: number, t: number): void;
  /** steps after which the mood ends by itself (victory) */
  length?: number;
}

export class Player {
  readonly out: GainNode;
  readonly ic: IC;
  readonly step16: number;
  nextT: number;
  n = 0;
  phrase = -1;
  prog: number[] = [0, 0, 0, 0];
  chord = 0;
  stopSchedAt = Infinity;
  killAt = Infinity;
  finished = false;
  private queue = new Map<number, ((t: number) => void)[]>();

  constructor(
    readonly music: Music,
    readonly mood: MusicMood,
    readonly def: MoodDef,
    base: Omit<IC, 'out'>,
    bus: AudioNode,
    startT: number,
  ) {
    this.out = base.ctx.createGain();
    this.out.gain.value = 0;
    this.out.connect(bus);
    this.ic = { ...base, out: this.out };
    this.step16 = 60 / def.bpm / 4;
    this.nextT = startT;
  }

  get I(): number {
    return this.music.level;
  }
  get bar(): number {
    return this.step16 * 16;
  }

  /** scale index -> midi, octave relative to the mood root */
  deg(idx: number, oct = 0): number {
    const mode = MODES[this.def.mode];
    const o = Math.floor(idx / 5);
    const d = ((idx % 5) + 5) % 5;
    return this.def.root + 12 * (o + oct) + mode[d];
  }

  chordMidis(deg: number, oct = -1, stack = false): number[] {
    const shape = chance(0.5) ? [0, 2, 3, 5] : [0, 1, 3, 5];
    const ms = shape.map((s) => this.deg(deg + s, oct));
    if (stack) ms.push(this.deg(deg + 7, oct), this.deg(deg + 8, oct));
    return ms;
  }

  /** queue fn at `off` steps after the current phrase start */
  at(off: number, fn: (t: number) => void): void {
    const k = this.phrase * 64 + Math.round(off);
    const l = this.queue.get(k);
    if (l) l.push(fn);
    else this.queue.set(k, [fn]);
  }

  /** schedule a melodic line */
  line(off: number, notes: Note[], inst: 'zheng' | 'pipa' | 'erhu' | 'brass' | 'harm', vel: number, oct = 1, echo = false): void {
    if (!notes.length) return;
    if (inst === 'erhu' || inst === 'brass') {
      const sec = this.step16;
      const ln = notes.map((n) => ({ at: n.off * sec, midi: this.deg(n.idx, oct), dur: n.dur * sec }));
      this.at(off + notes[0].off, (t) => legato(this.ic, t, ln.map((x) => ({ ...x, at: x.at - ln[0].at })), vel, inst, inst === 'erhu' ? 0.2 : -0.1));
      return;
    }
    for (const n of notes) {
      const midi = this.deg(n.idx, oct);
      const accent = n.off % 4 === 0 ? 1 : 0.8;
      this.at(off + n.off, (t) => {
        const tt = t + rand(0, 0.012);
        if (inst === 'harm') harmonic(this.ic, tt, mtof(midi), vel * 0.25, 3);
        else if (inst === 'pipa') pipa(this.ic, tt, midi, vel * accent, n.dur * this.step16, n.dur >= 6);
        else if (n.dur >= 6 && chance(0.35)) zheng(this.ic, tt, midi - 2, vel * accent, { bend: 2, echo });
        else zheng(this.ic, tt, midi, vel * accent, { echo });
      });
    }
  }

  /** guzheng glissando up into `toIdx`, ending on the beat at step `off` */
  gliss(off: number, toIdx: number, vel: number, oct = 1): void {
    this.at(Math.max(0, off - 1), (t) => {
      const n = 6;
      const gap = 0.032;
      const end = t + this.step16;
      for (let i = 0; i <= n; i++) zheng(this.ic, end - (n - i) * gap, this.deg(toIdx - n + i, oct), vel * (0.4 + 0.6 * (i / n)), { dur: i === n ? undefined : 0.9, echo: i === n });
    });
  }

  tick(until: number, now: number): void {
    // after a stall (hidden tab, long frame) skip ahead instead of bursting notes
    if (this.nextT < now - 0.2) this.nextT = now + 0.03;
    let guard = 0;
    while (this.nextT < until && guard++ < 64) {
      if (this.nextT >= this.stopSchedAt || this.finished) return;
      this.doStep(this.n, this.nextT);
      this.n++;
      this.nextT += this.step16;
    }
  }

  private doStep(n: number, t: number): void {
    if (n % 64 === 0) {
      this.phrase++;
      this.prog = pick(PROGS).slice();
      quiet(() => this.def.plan(this));
    }
    if (n % 16 === 0) this.chord = this.prog[((n % 64) / 16) | 0];
    quiet(() => this.def.step(this, n, t));
    const k = this.queue.get(n);
    if (k) {
      this.queue.delete(n);
      for (const fn of k) quiet(() => fn(t));
    }
    if (this.def.length !== undefined && n >= this.def.length) this.finished = true;
  }

  dispose(): void {
    quiet(() => this.out.disconnect());
    this.queue.clear();
  }
}

// ---------------------------------------------------------------- moods

const TAIKO = pat('x.....x.x.....x.');
const TAIKO2 = pat('x.x...x.x.x...x.');
const FRAME = pat('....x.......x...');
const BLOCK = pat('..x...x...x...x.');
const BASS8 = [0, 0, 5, 0, 3, 0, 5, 4];
const OST = [0, 2, 1, 2, 0, 2, 1, 3, 0, 2, 1, 2, 4, 3, 2, 1];
const BOSS_BIG = pat('x.......x.......');
const BOSS_LO = pat('......x......x..');
const BOSS_BASS = pat('x.xx..x.x.xx..x.');
const FINAL_TAIKO = pat('x..x..x.x..x..x.');

function fill(p: Player, n: number, t: number, vel: number): void {
  if (n % 64 >= 56 && n % 64 < 64) drums.taiko(p.ic, t, vel * (0.4 + 0.6 * ((n % 64) - 56) / 8), 0.8);
}

function arp16(p: Player, n: number, t: number, vel: number, octs = 2): void {
  const tones = [0, 1, 3, 5, 6, 8].slice(0, octs === 2 ? 6 : 3);
  const cyc = [...tones, ...tones.slice(1, -1).reverse()];
  const i = n % cyc.length;
  if (chance(0.12)) return;
  arp(p.ic, t, p.deg(p.chord + cyc[i], 0), p.step16 * 0.9, vel * (n % 4 === 0 ? 1 : 0.7), n % 2 ? 0.45 : -0.45);
}

const MOODS: Record<Exclude<MusicMood, 'silence'>, MoodDef> = {
  title: {
    bpm: 56, root: 57, mode: 'yu', fadeIn: 0.8,
    plan(p) {
      if (p.phrase % 2 === 0) {
        p.line(0, motif(2), 'zheng', 0.5, 1, true);
        p.line(0, motif(2), 'zheng', 0.22, 0);
        p.at(0, (t) => drums.gong(p.ic, t, 0.35, mtof(p.def.root - 24)));
      } else {
        p.line(0, motif(1), 'erhu', 0.16, 1);
        p.line(32, answer(2, 3, 0), 'zheng', 0.4, 1, true);
      }
    },
    step(p, n, t) {
      if (n % 16 === 0) {
        pad(p.ic, t, p.chordMidis(p.chord, -1), p.bar, 0.32);
        zheng(p.ic, t, p.deg(p.chord, -2), 0.35);
      }
      if (n % 4 === 2 && chance(0.06)) harmonic(p.ic, t, mtof(p.deg(p.chord, 2)), 0.03);
    },
  },

  peace: {
    bpm: 70, root: 60, mode: 'gong', fadeIn: 0.7,
    plan(p) {
      const r = Math.random();
      if (p.phrase % 4 === 0 || r < 0.3) {
        p.line(0, motif(1, chance(0.25) ? 2 : 0), 'zheng', 0.42, 1, true);
        if (chance(0.6)) p.line(32, answer(2, 2, 0), chance(0.22) ? 'erhu' : 'zheng', chance(0.22) ? 0.12 : 0.36, 1);
      } else if (r < 0.7) {
        p.line(pick([0, 32]), answer(2, pick([0, 2, 3]), pick([0, 3])), 'zheng', 0.36, 1, true);
      }
      if (chance(0.25)) p.gliss(64, 5, 0.22); // run into the next phrase's downbeat
    },
    step(p, n, t) {
      const s = n % 16;
      if (s === 0) {
        pad(p.ic, t, p.chordMidis(p.chord, -1), p.bar, 0.28);
        zheng(p.ic, t, p.deg(p.chord, -2), 0.32);
      }
      if (s === 8 && chance(0.4)) zheng(p.ic, t, p.deg(p.chord + 3, -2), 0.2);
      if (n % 2 === 0 && chance(0.05)) zheng(p.ic, t + rand(0, 0.02), p.deg(p.chord + pick([0, 2, 3]), 2), 0.16, { echo: true });
    },
  },

  explore: {
    bpm: 84, root: 62, mode: 'shang', fadeIn: 0.6,
    plan(p) {
      const r = Math.random();
      if (p.phrase % 3 === 0 || r < 0.25) {
        p.line(0, motif(1), chance(0.5) ? 'zheng' : 'pipa', 0.4, 1, true);
        if (chance(0.5)) p.line(32, answer(2, 3, 0), 'zheng', 0.32, 1);
      } else if (r < 0.55) p.line(32, answer(2, 2, 0), 'pipa', 0.34, 1);
    },
    step(p, n, t) {
      const s = n % 16;
      if (s === 0) pad(p.ic, t, p.chordMidis(p.chord, -1), p.bar, 0.24, false, 1.3);
      if (n % 2 === 0) bass(p.ic, t, p.deg(p.chord, -2), p.step16 * 1.6, s % 4 === 0 ? 0.32 : 0.16);
      arp16(p, n, t, 0.045);
      if (s === 14 && chance(0.3)) drums.block(p.ic, t, 0.12, true);
    },
  },

  tension: {
    bpm: 64, root: 64, mode: 'jue', fadeIn: 0.6,
    plan(p) {
      p.at(0, (t) => drone(p.ic, t, p.def.root - 24, p.bar * 4 + 0.5, 0.22));
      if (chance(0.35)) p.line(16, motif(2).slice(0, 3), 'harm', 0.5, 2);
      else if (chance(0.4)) p.line(24, [{ off: 0, idx: 3, dur: 8 }, { off: 8, idx: 2, dur: 16 }], 'erhu', 0.08, 0);
    },
    step(p, n, t) {
      const s = n % 16;
      if (n % 2 === 0 && chance(0.07)) harmonic(p.ic, t, mtof(p.def.root - 24) * pick([8, 10, 12, 14, 16]), 0.05, 3.5);
      if ((s === 0 || s === 3) && chance(0.7)) drums.taiko(p.ic, t, s === 0 ? 0.3 : 0.18, 1.5);
      if (n % 32 === 0) pad(p.ic, t, p.chordMidis(p.chord, -1), p.bar * 2, 0.22, false, 0.5);
      if (n % 2 === 0 && chance(0.02)) pipa(p.ic, t, p.deg(pick([0, 1]), -1), 0.18, p.step16 * 8, true);
    },
  },

  combat: {
    bpm: 126, root: 57, mode: 'yu', fadeIn: 0.15,
    plan(p) {
      const I = p.I;
      if (I > 0.5) {
        p.line(0, motif(1), 'erhu', 0.14, 1);
        p.line(32, answer(2, 3, 0), chance(0.5) ? 'erhu' : 'pipa', chance(0.5) ? 0.12 : 0.3, 1);
      } else if (chance(0.5)) p.line(0, motif(1), 'zheng', 0.36, 1);
      if (I > 0.6) p.at(0, (t) => drums.cymbal(p.ic, t, 0.35));
    },
    step(p, n, t) {
      const s = n % 16;
      const I = p.I;
      if (TAIKO[s]) drums.taiko(p.ic, t, s === 0 ? 0.85 : 0.65);
      if (FRAME[s]) drums.frame(p.ic, t, 0.5);
      if (BLOCK[s] || (I > 0.5 && chance(0.12))) drums.block(p.ic, t, 0.16, s % 4 === 2);
      if (n % 2 === 0) bass(p.ic, t, p.deg(p.chord + BASS8[s / 2], -2), p.step16 * 1.7, s % 4 === 0 ? 0.42 : 0.3, I > 0.3);
      if (s % 4 !== 3 || chance(0.5)) pipa(p.ic, t, p.deg(p.chord + OST[s], 0), (s % 4 === 0 ? 0.26 : 0.17) * (0.8 + I * 0.4), p.step16);
      if (I > 0.35) drums.shaker(p.ic, t, n % 2 === 0 ? 0.5 : 0.28);
      if (I > 0.6) {
        if (TAIKO2[s]) drums.taiko(p.ic, t, 0.35, 0.75);
        fill(p, n, t, 0.6);
      }
      if (I > 0.7) arp16(p, n, t, 0.04);
      if (s === 0) pad(p.ic, t, p.chordMidis(p.chord, -1), p.bar, 0.18, false, 1.2);
      if (I > 0.85 && n % 64 === 32) drums.cymbal(p.ic, t, 0.3);
    },
  },

  boss: {
    bpm: 108, root: 52, mode: 'jue', fadeIn: 0.25,
    plan(p) {
      const I = p.I;
      p.at(0, (t) => drums.gong(p.ic, t, 0.6, mtof(p.def.root - 24)));
      if (I > 0.3) p.line(0, motif(1), 'erhu', 0.15, 1);
      else p.line(0, motif(1), 'zheng', 0.4, 0);
      if (chance(0.5)) p.line(32, answer(2, 2, 0), 'brass', 0.14, 0);
    },
    step(p, n, t) {
      const s = n % 16;
      const I = p.I;
      if (BOSS_BIG[s]) {
        drums.taiko(p.ic, t, 0.95, 1.45);
        drums.taiko(p.ic, t + 0.03, 0.4, 1.2);
      }
      if (BOSS_LO[s]) drums.taiko(p.ic, t, 0.5, 1.1);
      if (FRAME[s]) drums.frame(p.ic, t, 0.45);
      if (BOSS_BASS[s]) bass(p.ic, t, p.deg(p.chord, -2), p.step16 * 1.5, 0.45, true);
      if (I > 0.4) drums.shaker(p.ic, t, n % 2 === 0 ? 0.45 : 0.25);
      if (I > 0.6) {
        if (n % 32 === 16) drums.gong(p.ic, t, 0.35, mtof(p.def.root - 19));
        if (BLOCK[s]) drums.block(p.ic, t, 0.14, false);
        fill(p, n, t, 0.7);
      }
      if (s === 0) pad(p.ic, t, p.chordMidis(p.chord, -1), p.bar, I > 0.5 ? 0.3 : 0.24, I > 0.5, 0.8);
      if (s % 2 === 0 && I > 0.75) pipa(p.ic, t, p.deg(p.chord + OST[s], 0), 0.18, p.step16);
    },
  },

  final_boss: {
    bpm: 138, root: 52, mode: 'yu', fadeIn: 0.2,
    plan(p) {
      p.at(0, (t) => {
        drums.gong(p.ic, t, 0.7, mtof(p.def.root - 24));
        drums.cymbal(p.ic, t, 0.4);
      });
      if (p.phrase % 2 === 0) {
        // the dragon motif: augmented, low brass, choir underneath
        p.line(0, motif(2), 'brass', 0.2, 0);
        p.line(0, motif(2), 'erhu', 0.08, 1);
      } else {
        p.line(0, motif(1, 2), 'erhu', 0.15, 1);
        p.line(32, answer(2, 3, 0), 'pipa', 0.3, 1);
      }
    },
    step(p, n, t) {
      const s = n % 16;
      const I = p.I;
      if (FINAL_TAIKO[s]) drums.taiko(p.ic, t, s === 0 ? 0.95 : 0.7, s === 0 ? 1.3 : 1);
      if (FRAME[s]) drums.frame(p.ic, t, 0.55);
      drums.shaker(p.ic, t, n % 2 === 0 ? 0.45 : 0.25);
      if (I > 0.3 && s % 2 === 0 && chance(0.6)) drums.block(p.ic, t, 0.13, s % 4 === 0);
      if (n % 2 === 0) bass(p.ic, t, p.deg(p.chord + (s % 4 === 2 ? 5 : 0), -2), p.step16 * 1.6, 0.42, true);
      if (I > 0.4) arp16(p, n, t, 0.04);
      if (s === 0) pad(p.ic, t, p.chordMidis(p.chord, -1, true), p.bar, 0.34, true);
      fill(p, n, t, 0.75);
    },
  },

  victory: {
    bpm: 96, root: 60, mode: 'gong', fadeIn: 0.05, length: 48,
    plan(p) {
      if (p.phrase > 0) return;
      for (let i = 0; i < 4; i++) p.at(i, (t) => drums.taiko(p.ic, t, 0.35 + i * 0.15, 0.9));
      p.at(4, (t) => {
        drums.gong(p.ic, t, 0.6, mtof(p.def.root - 24));
        drums.cymbal(p.ic, t, 0.35);
        drums.taiko(p.ic, t, 1, 1.3);
        pad(p.ic, t, p.chordMidis(0, -1, true), p.bar * 2.2, 0.32);
      });
      p.line(4, motif(0.5), 'zheng', 0.55, 1, true);
      p.line(4, motif(0.5), 'zheng', 0.3, 0);
      p.gliss(24, 5, 0.35, 1);
    },
    step() {},
  },
};

// ---------------------------------------------------------------- conductor

export class Music {
  readonly pool = new VoicePool(72, 'soonest');
  mood: MusicMood = 'silence';
  /** smoothed 0..1 intensity */
  level = 0;
  target = 0;
  private players: Player[] = [];
  private cur: Player | null = null;
  private echoIn: GainNode;
  private delay: DelayNode;
  private nodes: AudioNode[] = [];

  constructor(
    private readonly ctx: BaseAudioContext,
    private readonly bank: Bank,
    private readonly bus: AudioNode,
    private readonly onFinished: (m: MusicMood) => void,
  ) {
    this.echoIn = ctx.createGain();
    this.echoIn.gain.value = 0.22;
    this.delay = ctx.createDelay(2);
    this.delay.delayTime.value = 0.32;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 2600;
    const fb = ctx.createGain();
    fb.gain.value = 0.36;
    this.echoIn.connect(this.delay);
    this.delay.connect(lp);
    lp.connect(fb);
    fb.connect(this.delay);
    lp.connect(bus);
    this.nodes.push(this.echoIn, this.delay, lp, fb);
  }

  setMood(m: MusicMood, now: number): void {
    if (m === this.mood) return;
    this.mood = m;
    if (this.cur) {
      const old = this.cur;
      quiet(() => {
        old.out.gain.cancelScheduledValues(now);
        old.out.gain.setTargetAtTime(0, now, 0.55);
      });
      old.stopSchedAt = now + 1.4;
      old.killAt = now + 4;
      this.cur = null;
    }
    if (m === 'silence') return;
    const def = MOODS[m];
    const p = new Player(this, m, def, { ctx: this.ctx, bank: this.bank, pool: this.pool, echo: this.echoIn }, this.bus, now + 0.05);
    quiet(() => {
      p.out.gain.setValueAtTime(0, now);
      p.out.gain.setTargetAtTime(1, now, def.fadeIn);
      this.delay.delayTime.setTargetAtTime(p.step16 * 3, now, 0.3);
    });
    this.players.push(p);
    this.cur = p;
  }

  tick(now: number, until: number, dt: number): void {
    this.level += (this.target - this.level) * Math.min(1, dt * 1.5);
    this.pool.prune(now);
    for (let i = this.players.length - 1; i >= 0; i--) {
      const p = this.players[i];
      if (now > p.killAt) {
        p.dispose();
        this.players.splice(i, 1);
        continue;
      }
      p.tick(until, now);
      if (p.finished && p === this.cur && p.nextT < now) {
        const m = p.mood;
        this.onFinished(m);
      }
    }
  }

  get voices(): number {
    return this.pool.count;
  }

  dispose(): void {
    for (const p of this.players) p.dispose();
    this.players = [];
    this.cur = null;
    this.pool.disposeAll();
    for (const n of this.nodes) quiet(() => n.disconnect());
  }
}

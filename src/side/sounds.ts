// The small sounds of the side games, made and not recorded: a knock, a creak, a tile. Placeholders with the right length and weight,
// so that what has to be heard can be. The real ones take their places under the same names.
import type { Vec } from '../core/hook';

/** noise through a band at `hz`, or a tone that falls from `hz`: how long (s), how loud, how narrow, and how often again */
interface Make { tone?: OscillatorType; hz: number; to?: number; secs: number; loud: number; q?: number; again?: number; gap?: number }
const MADE: Readonly<Record<string, Make>> = {
  tap: { hz: 900, secs: 0.05, loud: 0.5, q: 3 }, step: { hz: 260, secs: 0.09, loud: 0.8, q: 1.5 }, slipper: { hz: 1700, secs: 0.07, loud: 0.35, q: 0.8 }, 'small-shoe': { hz: 700, secs: 0.05, loud: 0.6, q: 2 }, boot: { hz: 120, secs: 0.16, loud: 1.4, q: 1.2 },
  drag: { hz: 900, to: 500, secs: 0.42, loud: 0.4, q: 0.7 }, knock: { tone: 'sine', hz: 230, to: 120, secs: 0.12, loud: 0.8 }, bang: { hz: 180, secs: 0.2, loud: 1.2, q: 1 }, drip: { tone: 'sine', hz: 1100, to: 1700, secs: 0.06, loud: 0.22 }, stove: { hz: 3200, secs: 0.03, loud: 0.3, q: 6, again: 2, gap: 0.13 },
  click: { hz: 2600, secs: 0.025, loud: 0.6, q: 2 }, cards: { hz: 2400, secs: 0.04, loud: 0.4, q: 1, again: 5, gap: 0.055 }, slap: { hz: 1300, secs: 0.09, loud: 1.1, q: 0.7 }, thud: { tone: 'sine', hz: 120, to: 48, secs: 0.24, loud: 1 }, door: { hz: 320, to: 180, secs: 0.3, loud: 0.8, q: 2 },
  flap: { hz: 800, to: 400, secs: 0.16, loud: 0.6, q: 0.8 }, clang: { tone: 'triangle', hz: 1560, to: 1480, secs: 0.7, loud: 0.35 }, rustle: { hz: 3000, secs: 0.12, loud: 0.45, q: 0.8, again: 3, gap: 0.14 }, cat: { tone: 'sawtooth', hz: 620, to: 380, secs: 0.45, loud: 0.12 },
  whistle: { tone: 'square', hz: 2300, to: 2250, secs: 0.5, loud: 0.12 }, creak: { tone: 'sawtooth', hz: 210, to: 320, secs: 0.24, loud: 0.16 }, gasp: { hz: 1500, to: 2600, secs: 0.24, loud: 0.45, q: 1 }, lock: { hz: 1900, secs: 0.03, loud: 0.8, q: 3, again: 2, gap: 0.12 },
  pick: { hz: 1300, secs: 0.04, loud: 0.45, q: 2 }, lid: { tone: 'triangle', hz: 900, to: 700, secs: 0.12, loud: 0.25 }, no: { tone: 'sine', hz: 190, to: 140, secs: 0.3, loud: 0.4 }, yes: { tone: 'sine', hz: 660, to: 880, secs: 0.22, loud: 0.25 }, swing: { hz: 700, to: 1800, secs: 0.22, loud: 0.6, q: 1.2 },
  stick: { hz: 1000, secs: 0.05, loud: 0.9, q: 4 }, wind: { hz: 380, to: 620, secs: 2.2, loud: 0.35, q: 0.8 }, spark: { hz: 5200, secs: 0.03, loud: 0.5, q: 1, again: 4, gap: 0.04 }, snap: { hz: 1700, secs: 0.12, loud: 1.2, q: 0.8 }, shot: { hz: 500, to: 90, secs: 0.4, loud: 1.7, q: 0.5 }, ping: { tone: 'triangle', hz: 3100, to: 1700, secs: 0.35, loud: 0.2 },
  splash: { hz: 700, to: 300, secs: 0.6, loud: 0.8, q: 0.6 }, rattle: { hz: 2100, secs: 0.05, loud: 0.6, q: 2, again: 12, gap: 0.08 },
  coin: { tone: 'triangle', hz: 2700, to: 2600, secs: 0.3, loud: 0.25, again: 2, gap: 0.09 },
};
export const SOUNDS = Object.keys(MADE);

export class Sounds {
  private readonly noise: AudioBuffer;
  constructor(private readonly ctx: AudioContext, private readonly out: AudioNode = ctx.destination) {
    this.noise = ctx.createBuffer(1, ctx.sampleRate * 2.5, ctx.sampleRate);
    const d = this.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  /** `ear` and the way it faces: what is to the left is heard on the left, and what is far off is soft */
  play(name: string, at: Vec | undefined, loud: number, ear: Vec, yaw: number): void {
    const m = MADE[name], { ctx } = this;
    if (!m) return;
    const dx = at ? at.x - ear.x : 0, dz = at ? at.z - ear.z : 0, dy = at ? at.y - ear.y : 0, far = Math.hypot(dx, dy, dz), pan = ctx.createStereoPanner(), soft = loud * m.loud * 0.5 / (1 + (far / 7) ** 2);
    pan.pan.value = far > 0.5 ? Math.max(-0.9, Math.min(0.9, (dx * Math.cos(yaw) - dz * Math.sin(yaw)) / far)) : 0; pan.connect(this.out);
    for (let i = 0; i < (m.again ?? 1); i++) {
      const t = ctx.currentTime + i * (m.gap ?? 0), g = ctx.createGain(); g.connect(pan);
      g.gain.setValueAtTime(1e-4, t); g.gain.linearRampToValueAtTime(soft, t + Math.min(0.012, m.secs * 0.2)); g.gain.exponentialRampToValueAtTime(1e-4, t + m.secs);
      if (m.tone) { const o = ctx.createOscillator(); o.type = m.tone; o.frequency.setValueAtTime(m.hz, t); o.frequency.exponentialRampToValueAtTime(m.to ?? m.hz, t + m.secs); o.connect(g); o.start(t); o.stop(t + m.secs); } else {
        const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(); s.buffer = this.noise; f.type = 'bandpass'; f.Q.value = m.q ?? 1; f.frequency.setValueAtTime(m.hz, t); f.frequency.exponentialRampToValueAtTime(m.to ?? m.hz, t + m.secs);
        s.connect(f).connect(g); s.start(t, Math.random() * 0.2); s.stop(t + m.secs);
      }
    }
  }
}

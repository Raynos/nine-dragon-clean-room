// What comes out of an old radio: hiss, the whistle beside a station, and three stations, all made here note by note. A small speaker: nothing low
// and nothing high gets through it.
import { streetTune } from '../../sound/tunes';
import { DIAL, type Tuning } from './tuning';
import { endless } from '../../core/ends';

/** a station: steps in a second, how its notes sound, and the notes themselves (half tones over its root; null: a rest) */
interface Tune { pace: number; root: number; wave: OscillatorType; lasts: number; loud: number; slides?: boolean; line: readonly (number | null)[]; bass?: readonly (number | null)[]; ticks?: number }
export const TUNES: readonly Tune[] = [
  // two strings and a bow, slow
  { pace: 2.1, root: 293.7, wave: 'sawtooth', lasts: 1.05, loud: .2, slides: true, line: [0, null, 3, 5, 7, null, 10, 7, 5, null, 3, 5, 0, null, null, -2, 0, null, 7, 10, 12, null, 10, 7, 5, 7, 3, null, 0, null, null, null], bass: [-24, null, null, null, -17, null, null, null, -19, null, null, null, -24, null, null, null] },
  // a dance hall far off
  { pace: 7.4, root: 220, wave: 'square', lasts: .16, loud: .1, line: [12, null, 15, 12, null, 19, null, 17, 15, null, 12, null, 10, null, 12, null, 12, null, 15, 12, null, 22, null, 19, 17, null, 15, null, 17, 15, 12, null], bass: [-12, null, null, -12, null, null, -9, null, -5, null, null, -5, null, null, -7, null], ticks: 2 },
  // a music box in three
  { pace: 4.2, root: 523.3, wave: 'triangle', lasts: .7, loud: .26, line: [0, 4, 7, 12, 7, 4, 2, 5, 9, 14, 9, 5, 4, 7, 11, 16, 11, 7, 5, 9, 12, 7, 11, 14, 12, null, null, null, null, null], bass: [-24, null, null, null, null, null, -22, null, null, null, null, null] },
];
const LOW = 260, HIGH = 3300, AHEAD = .18;

export class Heard {
  private readonly out: GainNode; private readonly hiss: GainNode; private readonly whistle: OscillatorNode; private readonly whine: GainNode; private readonly each: { gain: GainNode; next: number; n: number }[]; private readonly noise: AudioBufferSourceNode; private readonly dust: AudioBuffer; private over = false;
  constructor(private readonly ctx: AudioContext, to: AudioNode) {
    const gain = (v: number, into: AudioNode): GainNode => { const g = ctx.createGain(); g.gain.value = v; g.connect(into); return g; }, band = (type: BiquadFilterType, hz: number, into: AudioNode, q = .7): BiquadFilterNode => { const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = hz; f.Q.value = q; f.connect(into); return f; };
    this.out = gain(0, to); const box = band('highpass', LOW, band('peaking', 1250, band('lowpass', HIGH, this.out), 1.1)); // the wooden box sings a little by itself
    this.dust = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = this.dust.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (Math.random() < .0006 ? 1 : .42);
    this.hiss = gain(0, box); this.noise = ctx.createBufferSource(); this.noise.buffer = this.dust; this.noise.loop = true; this.noise.connect(band('bandpass', 1700, this.hiss, .5)); this.noise.start();
    this.whine = gain(0, box); this.whistle = ctx.createOscillator(); this.whistle.connect(this.whine); this.whistle.start(); this.each = TUNES.map(() => ({ gain: gain(0, box), next: ctx.currentTime + .05, n: 0 }));
  }
  /** once a picture. `loud`: 0 to 1, for how near he is; `tuning`: true while his hand is on the knob, for only then does it hiss */
  draw(q: Tuning, loud: number, tuning: boolean): void {
    const { ctx } = this, now = ctx.currentTime, to = (p: AudioParam, v: number, soon = .04): void => { p.setTargetAtTime(v, now, soon); }, far = Math.abs(q.off) / DIAL.wide;
    to(this.out.gain, loud * .9, .08); streetTune.loud = tuning ? 1 : q.signal * loud; to(this.hiss.gain, (tuning ? .5 : .06) * (1 - q.signal * .93)); to(this.whine.gain, tuning && far < 3.2 ? .035 * Math.min(1, far) * (1 - far / 3.2) : 0); to(this.whistle.frequency, 180 + far * 900, .02);
    this.each.forEach((e, i) => { const own = i === q.near ? q.signal : 0; to(e.gain.gain, own); if (own * loud < .01) { e.next = Math.max(e.next, now + .03); return; } /* (the page lay hidden and the sound's clock went on: what he missed is not played after him) */ if (e.next < now - .5) e.next = now; let n = 0; while (e.next < now + AHEAD && ++n <= 1000) { this.step(TUNES[i]!, e.gain, e.n++, Math.max(e.next, now)); e.next += 1 / TUNES[i]!.pace; } if (n > 1000) endless('the notes of a radio', 1000); });
  }
  private step(t: Tune, to: AudioNode, n: number, at: number): void {
    const a = t.line[n % t.line.length], b = t.bass?.[n % t.bass.length]; if (a != null) this.note(t.root * 2 ** (a / 12), t, to, at, t.lasts, t.loud, t.slides); if (b != null) this.note(t.root * 2 ** (b / 12) * 2, { ...t, wave: 'triangle' }, to, at, t.lasts * 1.8, t.loud * 1.1);
    if (t.ticks && n % t.ticks === 0) { const s = this.ctx.createBufferSource(), g = this.ctx.createGain(), h = this.ctx.createBiquadFilter(); s.buffer = this.dust; h.type = 'highpass'; h.frequency.value = 2400; g.gain.setValueAtTime(n % 8 === 4 ? .34 : .14, at); g.gain.exponentialRampToValueAtTime(.001, at + (n % 8 === 4 ? .12 : .04)); s.connect(h).connect(g).connect(to); s.start(at, (n * .37) % 1.5, .15); }
  }
  private note(hz: number, t: Pick<Tune, 'wave'>, to: AudioNode, at: number, lasts: number, loud: number, slides = false): void {
    const o = this.ctx.createOscillator(), g = this.ctx.createGain(); o.type = t.wave; o.frequency.setValueAtTime(slides ? hz * .955 : hz, at); if (slides) { o.frequency.exponentialRampToValueAtTime(hz, at + .09); for (let k = 0; k < 5; k++) o.frequency.linearRampToValueAtTime(hz * (k % 2 ? .992 : 1.008), at + .3 + k * .09); }
    g.gain.setValueAtTime(.0001, at); g.gain.linearRampToValueAtTime(loud, at + (slides ? .07 : .008)); g.gain.exponentialRampToValueAtTime(.0008, at + lasts); o.connect(g).connect(to); o.start(at); o.stop(at + lasts + .02);
  }
  end(): void { if (this.over) return; this.over = true; streetTune.loud = 0; this.noise.stop(); this.whistle.stop(); this.out.disconnect(); }
}

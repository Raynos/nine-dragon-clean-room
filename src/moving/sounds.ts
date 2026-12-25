// What one hears of all that: the motors of whatever flies nearest, the hoist's wheel, the fans in the wall, steam, and water that falls. Made of noise and a few low tones, one voice for each kind, as loud as the nearest of its
// kind is near; so it costs the same however many there are.
import { hash2 } from '../core/rng';
import { PAGE } from '../sound/page';

/** m at which it is half as loud, and how loud beside him */
const VOICES = { motor: [14, .05], small: [5, .03], wheel: [6, .028], fan: [3.2, .035], steam: [3.5, .04], water: [11, .075] } as const;
export type Voice = keyof typeof VOICES;
/** m to the nearest of each kind; none: not heard */
export type Near = Partial<Record<Voice, number>>;
/** how loud it is so far off */ export const loud = (v: Voice, far: number | undefined): number => { if (far === undefined) return 0; const [half, most] = VOICES[v], k = most / (1 + (far / half) ** 2); return k < most * .012 ? 0 : k; };

export class Sounds {
  private bed: { ctx: BaseAudioContext; all: GainNode; voices: Record<Voice, GainNode>; ends: AudioScheduledSourceNode[] } | null = null; private wait = 0;
  /** a few times a second is enough */
  tick(dt: number, near: () => Near): void {
    if ((this.wait -= dt) > 0) return; this.wait = .2; if (!this.bed) { const to = PAGE.audio?.into('ambience'); if (!to) return; this.bed = made(to.ctx, to.to); }
    const { ctx, voices } = this.bed, is = near(); for (const v of Object.keys(VOICES) as Voice[]) voices[v].gain.setTargetAtTime(loud(v, is[v]), ctx.currentTime, .25);
  }
  stop(): void { const b = this.bed; if (!b) return; this.bed = null; b.all.gain.setTargetAtTime(0, b.ctx.currentTime, .12); for (const s of b.ends) s.stop(b.ctx.currentTime + .8); setTimeout(() => { b.all.disconnect(); }, 1000); }
}
function made(ctx: BaseAudioContext, to: AudioNode): NonNullable<Sounds['bed']> {
  const all = ctx.createGain(), ends: AudioScheduledSourceNode[] = [], voices = {} as Record<Voice, GainNode>, secs = 4, n = Math.round(ctx.sampleRate * secs), noise = ctx.createBuffer(1, n, ctx.sampleRate), d = noise.getChannelData(0), seam = Math.round(ctx.sampleRate * .12); all.connect(to);
  for (let i = 0; i < n; i++) d[i] = hash2(i, 881) * 2 - 1; for (let i = 0; i < seam; i++) { const k = i / seam; d[n - seam + i] = d[n - seam + i]! * Math.sqrt(1 - k) + d[i]! * Math.sqrt(k); }
  const voice = (v: Voice): GainNode => { const g = ctx.createGain(); g.gain.value = 0; g.connect(all); return (voices[v] = g); };
  const air = (v: Voice, f: number, q: number, much: number, type: BiquadFilterType = 'bandpass'): GainNode => { const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; s.loop = true; s.loopStart = .12; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = much; s.connect(b); b.connect(g); g.connect(voices[v]); s.start(0, ends.length % secs); ends.push(s); return g; };
  const tone = (v: Voice, f: number, much: number, soft: number, type: OscillatorType = 'sawtooth'): void => { const o = ctx.createOscillator(), b = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = type; o.frequency.value = f; b.type = 'lowpass'; b.frequency.value = soft; g.gain.value = much; o.connect(b); b.connect(g); g.connect(voices[v]); o.start(); ends.push(o); };
  const beats = (g: GainNode, f: number, much: number): void => { const o = ctx.createOscillator(), b = ctx.createGain(); o.frequency.value = f; b.gain.value = much; o.connect(b); b.connect(g.gain); o.start(); ends.push(o); };
  voice('motor'); tone('motor', 46, .6, 160); tone('motor', 69.4, .35, 240); beats(air('motor', 420, .8, .5), 7.3, .2);
  voice('small'); tone('small', 212, .25, 900); tone('small', 317, .16, 1200); beats(air('small', 2100, 1.1, .4), 23, .16);
  voice('wheel'); tone('wheel', 88, .3, 300, 'square'); beats(air('wheel', 900, 4, .5), 2.6, .45);
  voice('fan'); beats(air('fan', 260, .9, 1), 11, .35); tone('fan', 98, .16, 220);
  voice('steam'); air('steam', 3600, .5, .7, 'highpass'); air('steam', 1500, .7, .35);
  voice('water'); air('water', 620, .5, .9); air('water', 2300, .6, .45);
  return { ctx, all, voices, ends };
}

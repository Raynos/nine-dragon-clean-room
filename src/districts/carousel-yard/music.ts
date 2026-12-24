// The music box in the carousel's drum: a waltz of its own on five notes, plucked, with a low note under each bar. It runs off the same wheel as the deck: when that slows down so does the tune, and where
// it stands still nothing is heard. It is as loud as he is near.
import type { Vec } from '../../core/hook';
import { PAGE } from '../../sound/page';

/** s from note to note at full pace, three to a bar */ const BEAT = .29, LOUD = .05, /** m */ NEAR = 7, FAR = 46;
/** steps of the scale D E F# A B, and up; null: a rest. Two lines of eight bars */
const TUNE: readonly (number | null)[] = [
  0, 2, 4, 5, null, 4, 3, 4, 2, 1, null, null, 1, 2, 3, 4, null, 3, 2, 3, 1, 0, null, null, 0, 2, 4, 5, null, 6, 7, 6, 5, 4, null, null, 3, 4, 3, 2, null, 1, 0, 1, 2, 0, null, null,
  5, null, 7, 6, 5, 4, 5, null, 4, 3, null, null, 4, null, 6, 5, 4, 3, 4, null, 3, 2, null, null, 5, null, 7, 8, 7, 6, 5, 6, 5, 4, null, null, 3, 4, 3, 2, 1, 2, 0, null, null, 0, null, null,
];
const LOW: readonly number[] = [0, 0, 3, 3, 1, 3, 0, 0, 0, 0, 2, 3, 1, 3, 0, 0, 2, 2, 3, 3, 1, 1, 0, 0, 2, 2, 4, 3, 1, 3, 0, 0];
const SCALE = [0, 2, 4, 7, 9], hz = (step: number, base: number): number => base * 2 ** ((SCALE[step % 5]! + 12 * Math.floor(step / 5)) / 12);
export class MusicBox {
  private out: GainNode | null = null; private ctx: AudioContext | null = null; private k = 0; private wait = 0;
  constructor(private readonly at: Vec) {}
  private note(f: number, loud: number, long: number): void {
    const { ctx, out } = this; if (!ctx || !out) return; const t = ctx.currentTime + .01; for (const [n, v] of [[1, 1], [3.01, .22], [5.4, .07]] as const) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = n === 1 ? 'triangle' : 'sine'; o.frequency.value = f * n; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud * v, t + .006); g.gain.exponentialRampToValueAtTime(1e-4, t + long / Math.sqrt(n)); o.connect(g); g.connect(out); o.start(t); o.stop(t + long + .02); o.onended = () => { o.disconnect(); g.disconnect(); }; }
  }
  /** once a picture: `pace` is 1 at full turn */
  plays(dt: number, pace: number, him: Vec): void {
    const far = Math.hypot(him.x - this.at.x, him.y - this.at.y, him.z - this.at.z); if (far > FAR || pace < .06) return;
    if (!this.out) { const to = PAGE.audio?.into('ambience'); if (!to) return; this.ctx = to.ctx as AudioContext; this.out = this.ctx.createGain(); this.out.gain.value = 0; this.out.connect(to.to); }
    this.out.gain.setTargetAtTime(Math.min(1, NEAR / Math.max(1, far)) * Math.min(1, (FAR - far) / 12), this.ctx!.currentTime, .12); this.wait -= dt * pace; if (this.wait > 0) return; this.wait = Math.max(0, this.wait + BEAT);
    const n = TUNE[this.k % TUNE.length], bar = Math.floor(this.k / 3) % LOW.length, beat = this.k % 3; if (n !== null && n !== undefined) this.note(hz(n, 587.33), LOUD, 1.1); this.note(hz(LOW[bar]! + (beat ? 2 + beat : 0), beat ? 293.66 : 146.83), LOUD * (beat ? .28 : .7), beat ? .35 : .8); this.k++;
  }
  stop(): void { this.out?.disconnect(); this.out = null; this.ctx = null; }
}

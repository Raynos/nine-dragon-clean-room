// What one hears of the night fishers: pine that cracks in the nearest basket, and a bird that goes in or comes up. Quiet, and only at the water: nobody hears it beyond FAR.
const FAR = 24, /** the fire, and a bird (a peak, right beside it) */ FIRE = .05, BIRD = .11;
interface Desk { ctx: AudioContext; out: GainNode; noise: AudioBuffer }
/** how loud it is so many metres off, 1 to 0 */ export const near = (far: number): number => far >= FAR ? 0 : (1 - far / FAR) ** 2;
export class RaftSound {
  private desk: Desk | null = null; private next = 0; private seed = 11;
  private dice(): number { this.seed = (this.seed * 16807) % 2147483647; return this.seed / 2147483647; }
  private opens(ctx: AudioContext, to: AudioNode): Desk { const out = ctx.createGain(), noise = ctx.createBuffer(1, Math.round(ctx.sampleRate * .6), ctx.sampleRate), x = noise.getChannelData(0); out.connect(to); for (let i = 0; i < x.length; i++) x[i] = this.dice() * 2 - 1; return { ctx, out, noise }; }
  /** a grain of noise: when, how long (s), round which pitch, how loud */
  private grain(t: number, long: number, pitch: number, loud: number, sharp = 1.2, to = pitch): void {
    const { ctx, out, noise } = this.desk!, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; f.type = 'bandpass'; f.Q.value = sharp; f.frequency.setValueAtTime(pitch, t); f.frequency.exponentialRampToValueAtTime(to, t + long);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + Math.min(.006, long * .2)); g.gain.exponentialRampToValueAtTime(.0001, t + long); s.connect(f).connect(g).connect(out); s.onended = () => { g.disconnect(); }; s.start(t, this.dice() * .2, long + .02);
  }
  /** once a picture: `far` metres to the nearest fire, and to a bird that touched the water just now */
  plays(ctx: AudioContext, to: AudioNode, far: number, bird: number | null): void {
    if (this.desk && this.desk.ctx !== ctx) this.stop(); const fire = near(far), wet = bird === null ? 0 : near(bird); if (!fire && !wet) { this.next = 0; return; } this.desk ??= this.opens(ctx, to); const now = ctx.currentTime; if (this.next < now) this.next = now + .05;
    for (let n = 0; fire > 0 && this.next < now + .3 && n < 12; n++) { const big = this.dice() > .86; this.grain(this.next, big ? .05 : .012 + this.dice() * .02, 900 + this.dice() * 3200, FIRE * fire * (big ? 1 : .25 + this.dice() * .4)); this.next += .03 + this.dice() ** 2 * .42; }
    if (wet > 0) { this.grain(now + .01, .16, 520, BIRD * wet, .9, 1500); this.grain(now + .07, .34, 1900, BIRD * wet * .4, .7, 700); }
  }
  stop(): void { if (!this.desk) return; this.desk.out.disconnect(); this.desk = null; this.next = 0; }
}

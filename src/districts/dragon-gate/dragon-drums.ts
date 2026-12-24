// What the dragon goes to: a big drum in twos and threes, brasses on the beat between, and a gong when it sets off. It gets fainter with how far they are, and nobody hears it beyond FAR.
import { endless } from '../../core/ends';

const FAR = 46, LOUD = .3, /** s of half a beat */ STEP = .383 / 2;
/** two bars, one letter each half beat: D the middle of the drum, d its rim, c the brasses, C both */
const BARS = 'D.d.D.C.dddcD.C.D.d.D.C.dcdcD.C.';
interface Desk { ctx: AudioContext; out: GainNode; noise: AudioBuffer }
export class Drums {
  private desk: Desk | null = null; private next = 0; private i = 0;
  private opens(ctx: AudioContext, to: AudioNode): Desk { const out = ctx.createGain(), noise = ctx.createBuffer(1, Math.round(ctx.sampleRate * .5), ctx.sampleRate), x = noise.getChannelData(0); out.gain.value = 0; out.connect(to); let r = 7; for (let i = 0; i < x.length; i++) { r = (r * 16807) % 2147483647; x[i] = r / 1073741824 - 1; } return { ctx, out, noise }; }
  /** once a picture */
  plays(ctx: AudioContext, to: AudioNode, on: boolean, far: number): void {
    if (this.desk && this.desk.ctx !== ctx) this.stop(); if (!this.desk) { if (!on || far > FAR) return; this.desk = this.opens(ctx, to); }
    const now = ctx.currentTime, heard = on && far < FAR; this.desk.out.gain.setTargetAtTime(heard ? LOUD * (1 - far / FAR) ** 1.7 : 0, now, on ? .25 : .4); if (!heard) { this.next = 0; if (!on) this.i = 0; return; }
    if (this.next < now) { this.next = now + .1; if (!this.i) this.gong(this.next); }
    let n = 0; while (this.next < now + .4 && ++n <= 200) { const c = BARS[this.i % BARS.length]!, first = this.i % 8 === 0 ? 1 : .78; if (c === 'D' || c === 'C') this.drum(this.next, first); if (c === 'd') this.hit(this.next, 420, 300, .06, .34, 'triangle'); if (c === 'c' || c === 'C') this.clash(this.next, c === 'C' ? .3 : .2); this.next += STEP; this.i++; } if (n > 200) endless('the drums of the dragon', 200);
  }
  private hit(t: number, from: number, to: number, long: number, loud: number, type: OscillatorType = 'sine'): void { const { ctx, out } = this.desk!, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + Math.min(.12, long)); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + .005); g.gain.exponentialRampToValueAtTime(.0004, t + long); o.connect(g); g.connect(out); o.start(t); o.stop(t + long + .05); o.onended = () => { g.disconnect(); }; }
  private drum(t: number, loud: number): void { this.hit(t, 142, 72, .36, loud); this.hit(t, 330, 180, .06, loud * .3, 'triangle'); }
  private gong(t: number): void { for (const [k, v, long] of [[1, .5, 3.8], [1.51, .24, 2.8], [2.03, .2, 2.2], [2.74, .13, 1.5]] as const) this.hit(t, 134 * k, 131 * k, long, v); }
  private clash(t: number, loud: number): void { const { ctx, out, noise } = this.desk!, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; f.type = 'bandpass'; f.frequency.value = 5200; f.Q.value = .8; g.gain.setValueAtTime(loud, t); g.gain.exponentialRampToValueAtTime(.0004, t + .3); s.connect(f); f.connect(g); g.connect(out); s.start(t); s.stop(t + .34); s.onended = () => { g.disconnect(); f.disconnect(); }; }
  stop(): void { if (!this.desk) return; this.desk.out.disconnect(); this.desk = null; this.next = 0; this.i = 0; }
}

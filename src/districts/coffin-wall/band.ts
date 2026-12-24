import { endless } from '../../core/ends';
// What the funeral plays: a horn with a reed that draws a slow tune, a drum on every second step and a gong once a line. The five notes the whole city's music has (A C D E G). It gets fainter with
// how far he is, and nobody hears it beyond FAR.
const FAR = 38, LOUD = .1, /** s of one beat */ BEAT = 1.05;
/** the tune: a note (half tones over A3; null: breath) and its beats */
const TUNE: readonly (readonly [note: number | null, beats: number])[] = [[7, 2], [10, 1], [7, 1], [5, 3], [null, 1], [3, 2], [5, 1], [3, 1], [0, 3], [null, 1], [0, 1], [3, 1], [5, 2], [7, 1.5], [5, .5], [3, 2], [-2, 2], [0, 1], [3, 1], [0, 3], [null, 1]];
export const BEATS = TUNE.reduce((n, [, b]) => n + b, 0);
interface Desk { ctx: AudioContext; out: GainNode; reed: BiquadFilterNode; nodes: AudioNode[] }
export class Band {
  private desk: Desk | null = null; private next = 0; private i = 0; private beat = 0;
  private opens(ctx: AudioContext, to: AudioNode): Desk {
    const out = ctx.createGain(), reed = ctx.createBiquadFilter(), body = ctx.createBiquadFilter(); out.gain.value = 0; reed.type = 'peaking'; reed.frequency.value = 1250; reed.Q.value = 1.6; reed.gain.value = 9; body.type = 'lowpass'; body.frequency.value = 2300; reed.connect(body); body.connect(out); out.connect(to); return { ctx, out, reed, nodes: [out, reed, body] };
  }
  /** once a picture */
  plays(ctx: AudioContext, to: AudioNode, on: boolean, far: number): void {
    if (this.desk && this.desk.ctx !== ctx) this.stop(); if (!this.desk) { if (!on || far > FAR) return; this.desk = this.opens(ctx, to); }
    const { out } = this.desk, now = ctx.currentTime, loud = on && far < FAR ? LOUD * (1 - far / FAR) ** 1.7 : 0; out.gain.setTargetAtTime(loud, now, on ? .25 : .5);
    if (!on || far > FAR) { this.next = 0; return; } if (this.next < now) this.next = now + .12;
    let n = 0; while (this.next < now + .5 && ++n <= 1000) { const [note, beats] = TUNE[this.i]!; if (this.beat < .01) this.gong(this.next); if (note !== null) this.horn(this.next, 220 * 2 ** (note / 12), beats * BEAT); for (let b = Math.ceil(this.beat - 1e-6); b < this.beat + beats - 1e-6; b++) if (b % 2 === 0) this.drum(this.next + (b - this.beat) * BEAT, b % 4 ? .55 : .9); this.next += beats * BEAT; this.beat += beats; this.i = (this.i + 1) % TUNE.length; if (!this.i) this.beat = 0; } if (n > 1000) endless('the notes of the coffin band', 1000);
  }
  private horn(t: number, hz: number, long: number): void {
    const { ctx, reed } = this.desk!, g = ctx.createGain(); g.connect(reed); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.42, t + .09); g.gain.setTargetAtTime(.3, t + .2, .3); g.gain.setTargetAtTime(0, t + long - .12, .05);
    const trembles = ctx.createOscillator(), much = ctx.createGain(); trembles.frequency.value = 5.1; much.gain.setValueAtTime(0, t); much.gain.linearRampToValueAtTime(hz * .012, t + Math.min(long, .9)); trembles.connect(much); trembles.start(t); trembles.stop(t + long + .3); trembles.onended = () => { much.disconnect(); g.disconnect(); };
    for (const off of [-4, 5]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.detune.value = off; o.frequency.setValueAtTime(hz * .955, t); o.frequency.setTargetAtTime(hz, t, .045); much.connect(o.frequency); o.connect(g); o.start(t); o.stop(t + long + .3); }
  }
  private hit(t: number, from: number, to: number, long: number, loud: number, type: OscillatorType = 'sine'): void { const { ctx, out } = this.desk!, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + Math.min(.12, long)); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + .006); g.gain.exponentialRampToValueAtTime(.0004, t + long); o.connect(g); g.connect(out); o.start(t); o.stop(t + long + .05); o.onended = () => { g.disconnect(); }; }
  private drum(t: number, loud: number): void { this.hit(t, 128, 66, .42, loud); this.hit(t, 300, 170, .07, loud * .35, 'triangle'); }
  private gong(t: number): void { for (const [k, v, long] of [[1, .5, 4.2], [1.51, .24, 3], [2.03, .2, 2.4], [2.74, .13, 1.6], [3.9, .07, .9]] as const) this.hit(t, 112 * k * 1.02, 112 * k, long, v); }
  stop(): void { if (!this.desk) return; for (const n of this.desk.nodes) n.disconnect(); this.desk = null; this.next = 0; }
}

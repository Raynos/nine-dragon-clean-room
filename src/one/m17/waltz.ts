// The band in the ballroom, computed: one beat at a time, so that the music is as slow as the dance is (kwan.ts draws its last beats out, and a loop could not follow).
// Sixteen bars in A minor of my own: a low string on one, two soft chords on two and three, and a fiddle over them. It gives way to a recorded band under the same calls.
//
//   const band = new Waltz(game);   band.beat(0.7)   the next beat, and how long it is (s)      band.far(0..1)   heard through a wall: 1 is outside in the cloud
import type { Game } from '../../../pages/one/types';
import type { AudioEngine } from '../../audio/engine';

const A = 220, hz = (n: number): number => A * 2 ** (n / 12);
/** each bar's bass and chord, in half tones over A3 */
const AM = [-12, 0, 3, 7], DM = [-19, -7, -4, 0], E7 = [-17, -5, -1, 2], F = [-16, -4, 0, 3], C = [-21, -5, 3, 7], G = [-14, -2, 2, 5];
export const BARS = [AM, AM, DM, AM, F, C, E7, E7, AM, G, F, C, DM, AM, E7, AM] as const;
/** the fiddle: what begins on each beat, in half tones over A4; null holds what there is */
const TUNE: readonly (readonly (number | null)[])[] = [[7, null, 3], [0, null, 3], [5, 3, 2], [0, null, null], [8, null, 7], [3, null, 7], [2, null, -1], [-1, null, null], [7, null, 8], [10, null, 7], [8, 7, 3], [7, null, null], [5, null, 8], [7, 3, 0], [-1, 2, -1], [0, null, null]];
export class Waltz {
  private n = 0; private out: { ctx: AudioContext; wall: BiquadFilterNode; loud: GainNode } | null = null; private dull = 0;
  constructor(private readonly game: Game) {}
  /** (there is no sound before his first tap, and none at all in a test) */
  private open(): typeof this.out {
    if (this.out) return this.out; const e = (this.game as { sounds?: { audio?: Pick<AudioEngine, 'into'> } }).sounds?.audio?.into('music'); if (!e) return null; const wall = e.ctx.createBiquadFilter(), loud = e.ctx.createGain(); wall.type = 'lowpass'; wall.connect(loud); loud.connect(e.to); this.out = { ctx: e.ctx, wall, loud }; this.far(this.dull); return this.out;
  }
  far(k: number): void { this.dull = k; if (!this.out) return; const { ctx, wall, loud } = this.out, t = ctx.currentTime; wall.frequency.setTargetAtTime(6500 * (420 / 6500) ** k, t, 0.2); loud.gain.setTargetAtTime(1 - 0.55 * k, t, 0.2); }
  private note(f: number, at: number, secs: number, loud: number, kind: OscillatorType, rise: number, sings = 0): void {
    const { ctx, wall } = this.out!, o = ctx.createOscillator(), g = ctx.createGain(); o.type = kind; o.frequency.value = f; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(loud, at + rise); g.gain.setTargetAtTime(0, at + secs * 0.62, secs * 0.16);
    if (sings) { const v = ctx.createOscillator(), d = ctx.createGain(); v.frequency.value = 5.4; d.gain.setValueAtTime(0, at); d.gain.linearRampToValueAtTime(f * sings, at + Math.min(0.5, secs * 0.6)); v.connect(d).connect(o.frequency); v.start(at); v.stop(at + secs * 1.5); }
    o.connect(g).connect(wall); o.start(at); o.stop(at + secs * 1.5);
  }
  beat(secs: number): void {
    const out = this.open(), n = this.n++; if (!out || out.ctx.state !== 'running') return; const bar = Math.floor(n / 3) % BARS.length, i = n % 3, [bass, ...chord] = BARS[bar]!, at = out.ctx.currentTime + 0.005;
    if (i === 0) { this.note(hz(bass!), at, secs * 1.5, 0.26, 'triangle', 0.012); this.note(hz(bass! + 12), at, secs, 0.07, 'triangle', 0.008); } else for (const c of chord) this.note(hz(c), at, secs * 0.45, i === 1 ? 0.05 : 0.042, 'triangle', 0.01);
    const row = TUNE[bar]!, own = row[i]; if (own === null || own === undefined) return; let beats = 1; while (i + beats < 3 && row[i + beats] === null) beats++; const f = hz(own + 12); this.note(f, at, secs * beats * 1.02, 0.03, 'sawtooth', 0.07, 0.006); this.note(f, at, secs * beats, 0.035, 'triangle', 0.05, 0.006);
  }
  stop(): void { const o = this.out; this.out = null; if (!o) return; o.loud.gain.setTargetAtTime(0, o.ctx.currentTime, 0.25); setTimeout(() => o.loud.disconnect(), 1500); }
}

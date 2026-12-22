// What he hears of the guards, so that he knows without looking that they are after him, on which side, and when it is over: their whistle,
// their boots, and under it a slow beat that is there only while they look for him, slower as their time runs out. Then it is quiet.
//
// The whistle is made and not recorded: a pea whistle, two tones close together that a ball beats. Long when they are called, two
// short ones when somebody sees him, one that falls when it is over. A placeholder until the sound helper records one.
import type { Vec } from '../core/hook';
import { Sounds } from '../sound/play';
import type { Chase } from './chase';

const CALLS: Readonly<Record<'called' | 'sees' | 'over', readonly (readonly [from: number, secs: number, hz: number])[]>> = { called: [[0, 0.75, 2850]], sees: [[0, 0.16, 2950], [0.24, 0.42, 2950]], over: [[0, 0.6, 2500]] };
/** m a guard goes between two steps, at a run and at a walk; m from which boots are heard */
const STRIDE = [1.25, 0.72], HEARD = 26;
export class GuardSounds {
  private boots: Sounds | null = null; private readonly gone = new Map<number, number>(); private beat = 0;
  private ctx: AudioContext | null = null; private out: GainNode | null = null; private low: GainNode | null = null;
  constructor(private readonly loud = 0.16) {}
  /** a browser lets nobody make a sound before the first press */
  wake(): void { if (!this.ctx) { this.ctx = new AudioContext(); this.out = this.ctx.createGain(); this.out.gain.value = this.loud; this.out.connect(this.ctx.destination); const low = this.ctx.createGain(); low.gain.value = 1; low.connect(this.ctx.destination); this.low = low; this.boots = new Sounds(this.ctx, low); void this.boots.ready('step-stone'); } void this.ctx.resume(); }
  /** `ear` and the way it faces: from where it came, and how far off */
  blow(why: keyof typeof CALLS, at: Vec, ear: Vec, yaw: number): void {
    const { ctx, out } = this; if (!ctx || !out || ctx.state !== 'running') return;
    const dx = at.x - ear.x, dz = at.z - ear.z, far = Math.hypot(dx, at.y - ear.y, dz), pan = ctx.createStereoPanner(); pan.connect(out); pan.pan.value = far > 0.5 ? Math.max(-0.85, Math.min(0.85, (dx * Math.cos(yaw) - dz * Math.sin(yaw)) / far)) : 0;
    for (const [from, secs, hz] of CALLS[why]) {
      const t = ctx.currentTime + 0.01 + from + far / 340, g = ctx.createGain(), beat = ctx.createOscillator(), depth = ctx.createGain(), soft = 1 / (1 + (far / 22) ** 2); g.connect(pan);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(soft, t + 0.02); g.gain.setValueAtTime(soft, t + secs - 0.05); g.gain.linearRampToValueAtTime(0, t + secs);
      beat.frequency.value = 32; depth.gain.value = soft * 0.45; beat.connect(depth).connect(g.gain); beat.start(t + 0.02); beat.stop(t + secs - 0.05);
      for (const k of [1, 1.045]) { const o = ctx.createOscillator(), l = ctx.createGain(); l.gain.value = 0.5; o.frequency.setValueAtTime(hz * k * 0.94, t); o.frequency.exponentialRampToValueAtTime(hz * k, t + 0.05); if (why === 'over') o.frequency.exponentialRampToValueAtTime(hz * k * 0.8, t + secs); o.connect(l).connect(g); o.start(t); o.stop(t + secs); }
    }
  }
  private side(at: Vec, ear: Vec, yaw: number): [pan: number, far: number] { const dx = at.x - ear.x, dz = at.z - ear.z, far = Math.hypot(dx, at.y - ear.y, dz); return [far > 0.5 ? Math.max(-0.85, Math.min(0.85, (dx * Math.cos(yaw) - dz * Math.sin(yaw)) / far)) : 0, far]; }
  /** once a frame */
  update(dt: number, chase: Chase, ear: Vec, yaw: number): void {
    const { ctx, low, boots } = this; if (!ctx || !low || !boots || ctx.state !== 'running') return;
    for (const g of chase.guards) {
      const was = this.gone.get(g.n) ?? g.walked, v = Math.hypot(g.vel.x, g.vel.z), stride = STRIDE[v > 3.4 ? 0 : 1]; if (g.walked - was < stride) { this.gone.set(g.n, was); continue; }
      this.gone.set(g.n, g.walked); const [pan, far] = this.side(g.pos, ear, yaw); if (far < HEARD) void boots.play('step-stone', { gain: (v > 3.4 ? 0.9 : 0.45) / (1 + (far / 6) ** 2), pan, pitch: 0.82 });
    }
    if (!chase.on_) { this.beat = 0; return; }
    // (a heart's beat, low: quick while they see him, and slower the nearer they are to giving up)
    const left = chase.gives / chase.patience; if ((this.beat -= dt) > 0) return; this.beat = chase.phase === 'hunt' ? 0.55 : 1.7 - 0.8 * left;
    for (const [late, loud] of [[0, 1], [0.16, 0.6]] as const) { const t = ctx.currentTime + 0.01 + late, o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(74, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.14); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime((chase.phase === 'hunt' ? 0.34 : 0.14 + 0.1 * left) * loud, t + 0.012); g.gain.exponentialRampToValueAtTime(1e-3, t + 0.2); o.connect(g).connect(low); o.start(t); o.stop(t + 0.22); }
  }
}

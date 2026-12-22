// What the kit's rooms sound like: his step under a load, his breath when he has little left, and whatever a room asks for.
// Cost: nothing to speak of, a few short sounds a second.
import type { AudioEngine } from '../audio/engine';
import type { SfxId } from '../audio/types';
import type { Vec } from '../core/hook';
import { clamp, lerp } from '../core/rng';
import type { Carrier } from './carry';

export class Sounds {
  static now: Sounds | null = null;
  private step = 0; private breath = 0; private in_ = false; private wasAir = false;
  constructor(readonly audio: AudioEngine, private readonly hero: Carrier) { Sounds.now = this; }
  play(id: SfxId, o: { volume?: number; pitch?: number; pos?: Vec } = {}): void { this.audio.play(id, o); }
  update(dt: number, eye: Vec, look: { yaw: number; pitch: number }): void {
    const h = this.hero, a = this.audio, s = Math.hypot(h.vel.x, h.vel.z), k = h.heavy;
    a.setListener(eye, { x: -Math.sin(look.yaw), y: 0, z: -Math.cos(look.yaw) });
    if (h.grounded && h.st === 'move' && s > 0.8) { this.step -= s * dt; if (this.step <= 0) { this.step = lerp(0.95, 2.1, clamp(s / 9, 0, 1)); a.play('step_stone', { volume: 0.5 + 0.5 * k, pitch: 1 - 0.22 * k }); } }
    if (h.grounded && this.wasAir) a.play(k > 0.2 ? 'land_heavy' : 'land', { volume: 0.4 + 0.4 * k });
    this.wasAir = !h.grounded && h.st !== 'climb' && h.st !== 'hang';
    // breath: in and out, faster and louder the less he has
    const tired = h.pose?.tired ?? 0;
    this.breath += dt * (0.32 + 1.15 * tired);
    const now = this.breath % 1 < 0.45;
    if (now !== this.in_) { this.in_ = now; if (tired > 0.3) a.play('dodge', { volume: 0.12 + 0.3 * tired, pitch: now ? 0.62 : 0.45 }); }
    a.update(dt);
  }
}

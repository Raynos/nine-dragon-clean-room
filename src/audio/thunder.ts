import type { Discharge } from '../look/light/storm';
import type { AudioEngine } from './engine';
import { SPEED } from './space';
import type { Vec3 } from './types';

interface Wave { at: Vec3; id: 'bay-peal' | 'bay-roll'; travelled: number }

/** Two regions of the channel reach the ear at different times. Recheck
 * the range while they travel, including movement by tram or glider.
 * Advancing with the city clock also keeps a paused game silent. */
export class Thunder {
  private readonly waves: Wave[] = [];
  constructor(private readonly sound: Pick<AudioEngine, 'play' | 'prepare'>) {}

  readonly strike = (_range: number, { x, z }: Discharge): void => {
    this.sound.prepare('bay-peal', 'bay-roll');
    this.waves.push({ at: { x, y: 305, z }, id: 'bay-peal', travelled: 0 });
    this.waves.push({ at: { x, y: 1060, z }, id: 'bay-roll', travelled: 0 });
  };

  tick(dt: number, eye: Vec3): void {
    if (dt <= 0) return;
    for (let i = 0; i < this.waves.length;) {
      const w = this.waves[i], { x, y, z } = w.at;
      w.travelled += dt * SPEED;
      if (w.travelled < Math.hypot(x - eye.x, y - eye.y, z - eye.z)) { i++; continue; }
      this.sound.play(w.id, { pos: w.at });
      this.waves.splice(i, 1);
    }
  }
}

// A shoulder on the rail bends the nearest posts, with their feet
// bolted down. Across the end of the car the links give much further.
import type { Mesh } from 'three/webgpu';
import { END_CHAIN, HANDRAIL } from '../../move/cars';

interface Pulse {
  age: number; dx: number; dz: number; chain: boolean;
  /** Pairs of vertex index and amplitude in metres. */
  bends: number[];
}

/** Work on the original mesh only while a pulse is passing through it. */
export class Flex {
  private rest?: Float32Array;
  private readonly pulses: Pulse[] = [];
  constructor(private readonly mesh: Mesh) {}

  strike(x: number, z: number, dx: number, dz: number, speed: number, chain: boolean): void {
    const p = this.mesh.geometry.getAttribute('position');
    const rest = this.rest ??= new Float32Array(p.array), bends: number[] = [];
    const amplitude = (chain ? .15 : .037) * Math.min(1, speed / 7);
    for (let i = 0; i < p.count; i++) {
      const a = rest[3 * i]!, b = rest[3 * i + 2]!, h = rest[3 * i + 1]!;
      if (h < .03 || Math.abs(b - z) > 2.3 || Math.abs(a - x) > 2.3) continue;
      const d = Math.hypot(a - x, b - z);
      if (d >= 2.3) continue;
      const k = chain ? Math.max(0, 1 - (a / END_CHAIN.half) ** 2) : (h / HANDRAIL.high) ** 2;
      bends.push(i, amplitude * k * (1 - d / 2.3) ** 2);
    }
    if (this.pulses.length === 4) this.pulses.shift();
    this.pulses.push({ age: 0, dx, dz, chain, bends });
  }

  draw(dt: number): void {
    if (!this.pulses.length || !this.rest) return;
    const p = this.mesh.geometry.getAttribute('position');
    p.array.set(this.rest);
    for (let i = this.pulses.length - 1; i >= 0; i--) {
      const wave = this.pulses[i]!, { bends, dx, dz, chain } = wave;
      const t = wave.age += dt;
      if (t >= (chain ? .96 : .55)) { this.pulses.splice(i, 1); continue; }
      const k = Math.exp(-t * (chain ? 5.4 : 10)) * Math.sin(t * (chain ? 29 : 52));
      for (let j = 0; j < bends.length; j += 2) {
        const v = bends[j]!, r = k * bends[j + 1]!;
        p.setXYZ(v, p.getX(v) + r * dx, p.getY(v), p.getZ(v) + r * dz);
      }
    }
    p.needsUpdate = true;
  }
}

// The gust on the street is a read-only signal. If the wheel is stopped or a storm
// drives the crew down, Oi demonstrates with the same cams on the hand wheel.
import { BEAT, FORCE, SHADOW, WIND } from '../../../districts/engine-row/beat';
import type { Vec } from '../../../core/hook';
import type { Visit } from '../../visit';

export class Sight {
  private last = 0;
  private pulse = -Infinity;
  private origin = 0;
  private duration = BEAT;
  private time = 0;
  practice = true;
  phase = 0;
  pressure = 0;
  cord?: { from: Vec; to: Vec };
  serving?: Vec;

  sample(now: number, speed: number, rain: number): void {
    // The crossing of the leading edge works even after a brake release. Do
    // not extrapolate the blade indefinitely when there's no moving belt.
    if (speed > 0 && this.last <= 0) this.pulse = now;
    this.last = speed;
    const grounded = rain > 1 || now - this.pulse > 1.12 * BEAT;
    if (grounded !== this.practice) {
      this.origin = now;
      this.practice = grounded;
    }
    this.time = now;
    this.duration = grounded ? BEAT * 1.27 : BEAT;
    const beat = grounded ? (now - this.origin) / this.duration : (now - this.pulse) / BEAT + WIND[0];
    this.phase = beat - Math.floor(beat);
    this.pressure = grounded ? 0 : Math.min(1, speed / FORCE);
  }

  /** The third sail holds its shade over all three divisions of the brass strip. */
  shade(index: number, fitted = false): number {
    const divisions = index === 2 && !fitted ? 3 : 1;
    const k = (this.phase - SHADOW[0]) / ((SHADOW[1] - SHADOW[0]) * divisions / 3);
    return k >= 0 && k < 1 ? k : -1;
  }
  /** A loose hem vents the shoulders of each gust. A balanced pair holds the line taut. */
  pull(choice?: string): number {
    return choice === 'edge' ? Math.max(0, (this.pressure - .64) * 1.5)
      : choice === 'pair' ? Math.sqrt(this.pressure) : this.pressure;
  }
  get quiet(): boolean {
    return this.pressure < .08 && (this.phase >= WIND[1] || this.phase < SHADOW[1]);
  }
  get nextTurn(): number {
    const elapsed = (this.phase + 1 - WIND[1]) % 1;
    return this.time + this.duration * (1 - elapsed);
  }
}

// The district's part owns the measuring tool. A streaming scene can leave or
// return independently and read it without a subscription.
const active = new WeakMap<Visit, Sight>();
export const sight = (visit: Visit): Sight | undefined => active.get(visit);
export function mount(visit: Visit, gauge: Sight): () => void {
  active.set(visit, gauge);
  return () => { if (sight(visit) === gauge) active.delete(visit); };
}

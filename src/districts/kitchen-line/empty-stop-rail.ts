// The passing train remains the two-draw, non-boardable train above the cookshops.
// Keep distance in metres from the leading nose. Every stop is made by a real
// window on the next car with room to brake. The train never backs up to oblige.
import { TRACK } from '../../rides/city-train';
import { CAR, CARS, PITCH } from '../../rides/train';

const SPEED = 17, PAUSE = 26, RAMP = 4, BRAKE = SPEED * RAMP / 2;
const LONG = TRACK.to - TRACK.from, TRIP = LONG + CARS * PITCH;
export const HANDS = -165.2, WINDOW = 7, WAIT = 16;
export const OFFSET = (WINDOW + .5 - 6) * CAR.hz / 6;
interface Halt { at: number; car: number; age: number }

export class KitchenRail {
  private gone = -6 * SPEED;
  private back = false;
  private halt?: Halt;
  private called = false;
  private missed = false;

  /** x at the middle of each car, including those still invisible in the rock. */
  x(i: number): number {
    const s = this.gone - (i + .5) * PITCH;
    return this.back ? TRACK.to - s : TRACK.from + s;
  }

  get pane(): number | undefined {
    const h = this.halt;
    if (h && h.age >= RAMP && h.age < RAMP + WAIT) return h.car;
  }
  get open(): number {
    const t = (this.halt?.age ?? 0) - RAMP;
    return Math.max(0, Math.min(1, t * 2, (WAIT - t) * 2));
  }

  /** At the end of a visit, no clock, missed order or open hatch survives.
   * On a voluntary withdrawal, accelerate smoothly from the current speed. */
  release(): void {
    this.missed = this.called = false;
    const h = this.halt;
    if (!h || h.age >= RAMP + WAIT) return;
    if (h.age <= 0) { this.halt = undefined; return; }
    const rolling = Math.max(0, RAMP - h.age);
    h.age = RAMP + WAIT + rolling;
    h.at = this.gone - SPEED * rolling ** 2 / (2 * RAMP);
  }

  /** The city asks only while someone is present at the order rope. */
  signal(how: string): boolean {
    if (how === 'release') { this.release(); return true; }
    if (how === 'open') return this.open === 1;
    if (how === 'missed') return this.missed;
    if (how !== 'call' || (!this.called && this.halt)) return false;
    if (!this.called) { this.called = true; this.schedule(); }
    return true;
  }

  private schedule(): void {
    if (this.halt || this.missed || !this.called) return;
    this.comes();
    const centre = HANDS - OFFSET;
    const lead = this.back ? TRACK.to - centre : centre - TRACK.from;
    for (let car = 0; car < CARS; car++) {
      const at = lead + (car + .5) * PITCH;
      if (at - this.gone < BRAKE) continue;
      this.halt = { at, car, age: (this.gone + BRAKE - at) / SPEED };
      return;
    }
    // This train has already passed the hatch. The next gets the signal.
  }

  step(dt: number): void {
    const h = this.halt;
    if (!h) this.gone += dt * SPEED;
    else {
      h.age += dt;
      const t = h.age - RAMP;
      if (h.age < 0) this.gone = h.at - BRAKE + SPEED * h.age;
      else if (t < 0) this.gone = h.at - SPEED * t ** 2 / (2 * RAMP);
      else if (t < WAIT) this.gone = h.at;
      else {
        if (this.called) this.missed = true;
        const out = t - WAIT;
        if (out < RAMP) this.gone = h.at + SPEED * out ** 2 / (2 * RAMP);
        else { this.gone = h.at + BRAKE + SPEED * (out - RAMP); this.halt = undefined; }
      }
    }
    if (this.gone >= TRIP) {
      this.gone -= TRIP + SPEED * PAUSE;
      this.back = !this.back;
      this.schedule();
    }
  }

  comes(): void { if (this.gone < 0) this.gone = 0; }
  put(seconds: number): void {
    this.back = this.missed = this.called = false;
    this.halt = undefined;
    this.gone = seconds * SPEED;
  }
}

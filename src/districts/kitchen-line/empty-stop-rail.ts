// The passing train remains the two-draw, non-boardable train above the cookshops.
// Keep distance in metres from the leading nose. Every stop is made by a real
// window on the next car with room to brake. The train never backs up to oblige.
import { line, TRACK } from '../../rides/city-train';
import { CAR, CARS, PITCH } from '../../rides/train';

const SPEED = 17, PAUSE = 26, RAMP = 4, BRAKE = SPEED * RAMP / 2;
const LONG = TRACK.to - TRACK.from, TRIP = LONG + CARS * PITCH;
export const HANDS = -165.2, WINDOW = 7, WAIT = 16;
const offset = (window: number) => (window + .5 - 6) * CAR.hz / 6;
export const OFFSET = offset(WINDOW);
export const reserved = () => line.taken || line.wanted || line.out;
const trains = new WeakMap<object, KitchenRail>();
export const trainAt = (hero: object) => trains.get(hero);
interface Halt { at: number; car: number; age: number }

export class KitchenRail {
  private gone = -6 * SPEED;
  private back = false;
  private halt?: Halt;
  private called = false;
  private missed = false;
  private slot = WINDOW;

  /** Only the loaded street that owns the train can offer its window. */
  attend(hero: object) {
    trains.set(hero, this);
    return { stop: () => {
      if (trains.get(hero) === this) trains.delete(hero);
      this.release();
    } };
  }

  get window(): number { return this.slot; }
  get left(): number { return Math.max(0, RAMP + WAIT - .5 - (this.halt?.age ?? 0)); }
  /** The pressure wave reaches the cooking oil just before the train. */
  wash(x: number): number {
    if (reserved()) return 0;
    const d = (this.x(0) - x) * (this.back ? -1 : 1);
    const strength = Math.max(0, Math.min(1, (d + 27) / 17, (CARS * PITCH + 12 - d) / 17));
    const age = this.halt?.age;
    const speed = age === undefined ? 1 : Math.min(1, Math.max(0, 1 - age / RAMP, (age - RAMP - WAIT) / RAMP));
    return (this.back ? -1 : 1) * strength * speed;
  }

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
  signal(how: 'release' | 'open' | 'missed' | 'call', window = WINDOW): boolean {
    if (how === 'release') { this.release(); return true; }
    if (reserved()) { this.release(); return false; }
    if (how === 'open') return this.open === 1;
    if (how === 'missed') return this.missed;
    if ((!this.called && this.halt) || !Number.isInteger(window) || window < 0 || window >= 12) return false;
    if (this.called) return this.slot === window;
    this.slot = window;
    this.called = true;
    this.schedule();
    return true;
  }

  private schedule(): void {
    if (this.halt || this.missed || !this.called) return;
    this.comes();
    const centre = HANDS - offset(this.slot);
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

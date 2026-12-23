// The breath of the White Wards: in, click, out. One beat for the street (src/districts/white-wards), the silent ward (hush.ts) and Doctor Lin's fight, so
// that he knows the rhythm by the time he needs it. The number itself is HUSH.every; change it there and all of them follow.
//
//   const breath = new Breath();   if (breath.tick(dt)) theClickIsHeard();   lamp = 1 + .12 * breath.swell;
//
// What is seen of it swells and sinks, and never flashes: some people cannot bear a flashing light. So large things go by `swell`, which has no edge in it,
// and by a few per cent only; `click` is for one small lamp on a machine.
import { HUSH } from './hush';

/** s from one click to the next */ export const EVERY = HUSH.every;
/** how full the lungs are `t` seconds after a click: 1 on the click, 0 half a breath later */
export const swell = (t: number): number => 0.5 + 0.5 * Math.cos((t / EVERY) * Math.PI * 2);
/** is it on the click? The same span in which nothing is heard in the ward */
export const onClick = (t: number): boolean => { const u = ((t % EVERY) + EVERY) % EVERY; return u < HUSH.after || u > EVERY - HUSH.before; };
export class Breath {
  /** s since the last click */ t = EVERY / 2;
  /** a machine that is stopped, or a patient who is waking and breathes faster: how fast, 1 is the plain beat */ pace = 1;
  /** true once for each click */
  tick(dt: number): boolean { this.t += dt * this.pace; if (this.t < EVERY) return false; this.t %= EVERY; return true; }
  get swell(): number { return swell(this.t); }
  get click(): boolean { return onClick(this.t); }
}
/** The one the clinic street breathes by. The street moves it on (src/districts/white-wards/look.ts); whoever does something on its beat reads where it is */
export const STREET = new Breath();

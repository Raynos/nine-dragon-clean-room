import { cableHeight, LINE } from '../../../districts/engine-watch/site';
import type { StreetEntry } from '../../street-life';

export const TRAVEL = 12;
export const reading = (n: number) => [3, 1, 2][(n - 1) % 3];
export const notches = (n: number) => ['one notch', 'two notches', 'three notches'][n - 1];
export const origin = (n: number) => n % 2 ? 'east' : 'west';
export const destination = (n: number) => n % 2 ? 'west' : 'east';

// A foot either side of the white centre plate turns the hand. The order never times out.
export function tooth(x: number, occurrence: number): number {
  const dx = x - LINE[origin(occurrence)];
  return dx < -.33 ? 1 : dx > .33 ? 3 : 2;
}

const ease = (t: number) => .5 - .5 * Math.cos(Math.PI * Math.min(1, Math.max(0, t)));

/** The packet winds up for two seconds, crosses, then drops into reach inside the far post.
 * The same clock and receipt drive the lift and the clamp, even after loading a save. */
export function position(now: number, order?: Readonly<StreetEntry>) {
  const occurrence = order?.occurrence ?? 1;
  const elapsed = !order || order.step !== 'receive' ? 0 : Math.max(0, now - order.updated);
  const t = order?.result ? 1 : ease((elapsed - 2) / (TRAVEL - 4));
  const a = LINE.east - .79, b = LINE.west + .79;
  const x = a + (b - a) * (occurrence % 2 ? t : 1 - t);
  const lifted = order?.result ? 0 : ease(elapsed / 2) - ease((elapsed - TRAVEL + 2) / 2);
  const drop = 2.11 - 1.41 * lifted;
  return { x, y: cableHeight(x), z: LINE.z, drop, arrived: elapsed >= TRAVEL || !!order?.result };
}

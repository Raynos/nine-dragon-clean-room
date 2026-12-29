import type { Vec } from '../../../core/hook';
import type { StreetEntry } from '../../street-life';

// In the same coordinates as the cleats and the supporting beams. The two lines share a
// brake. A signed order is the authority for where its load is, even on the first frame back.
export const kitchen: Vec = { x: 61.12, y: 214.375, z: -1.187 };
export const catchAt: Vec = { x: 82.115, y: 214.375, z: 2.046 };
export const dorm: Vec = { x: 92.876, y: 214.375, z: -1.866 };
export const felt: Vec = { ...dorm, y: 215.376 };
export const SAG = .22;

function segment(a: Vec, b: Vec, t: number): Vec {
  if (t === 0) return a;
  if (t === 1) return b;
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t - SAG * Math.sin(t * Math.PI), z: a.z + (b.z - a.z) * t };
}

/** 0 and 2 have an attendant, 1 has a safety pawl. Do not let the dish run beyond either fork. */
export function onLine(turns: number, high: boolean): Vec {
  return turns <= 1 ? segment(kitchen, catchAt, Math.max(0, turns)) : segment(catchAt, high ? felt : dorm, Math.min(1, turns - 1));
}

export function loadAt(time: number, order?: Readonly<StreetEntry>, job?: Readonly<StreetEntry>): number {
  const elapsed = (s: Readonly<StreetEntry>) => Math.max(0, time - s.updated);
  const glide = (t: number) => .5 - .5 * Math.cos(Math.PI * Math.max(0, Math.min(1, t)));
  if (job && !job.result) return job.step === 'catch' ? 1 + glide(elapsed(job) / 6) : 1;
  if (order && !order.result) return 1;
  if (!order) {
    // A tired carrier walks one trip by hand. The next full bowl stops for her.
    const t = time % 26;
    return t < 8 ? glide(t / 8) : 1 - glide((t - 16) / 8);
  }
  const t = elapsed(order) % 32;
  if (t < 6) return 1 + glide(t / 6);
  if (t <= 9) return 2;
  if (t < 15) return 2 - glide((t - 9) / 6);
  if (t < 23) return 1 - glide((t - 15) / 8);
  if (t < 24) return 0;
  return glide((t - 24) / 8);
}

/** Four detents, then the pin seats. No race for a briefly lit frame. */
export const NOTCHES = 4;
export const pinAngle = (count: number): number => (Math.min(count, NOTCHES) - NOTCHES) * Math.PI / 4;

/** Markings in metres on the treadle. A different load on each returning shift. */
export function balanceAt(x: number, occurrence: number) {
  const aim = [79.44, 78.53, 79.865][(occurrence - 1) % 3];
  const delta = x - aim, level = Math.abs(delta) <= .265;
  return { aim, level, tilt: Math.max(-.37, Math.min(.37, delta * .34)),
    word: level ? 'Latch the level beam' : delta < 0 ? 'Move toward the shutter' : 'Move toward the cook' };
}

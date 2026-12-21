import type { Foe } from '../foes/foe';
import type { Move } from './data';

export const FLIGHT = {
  rise: 9.7, hold: 5.4, fall: -17, dive: -11, drift: 1.35,
  throw: 14, toss: 5.9, chaseRange: 3.8, grabRange: 2.15,
};

export function launchable(f: Foe): boolean {
  return f.open && f.grounded && !f.boss && !f.kind.heavy && !f.kind.elite && !f.perched
    && !f.kind.guard && !f.talisman && !f.broken && f.st !== 'down' && f.st !== 'fallen';
}

/** A charged rush has its own throw window. Save the hook for the tag on a jiangshi. */
export function grabbable(f: Foe, level: number): boolean {
  if (!f.open || !f.grounded || f.kind.heavy || f.kind.elite || f.boss || f.talisman || f.perched) return false;
  if (f.st === 'stagger' || f.broken) return true;
  return level >= 4 && !!f.act && !f.act.hit && !f.act.over && (f.act.a.strike === 'dash' || (f.act.a.lunge ?? 0) >= 2);
}

/** A held cut on foot, then two separate presses. A missed follow-up lets gravity win. */
export const LIFT: Move = {
  id: 'launch', wind: 0.21, active: 0.08, next: 0.33, end: 0.61, commit: [0.15, 0.29],
  reach: 2.45, arc: 100, mul: 1.65, poise: 2.2, lunge: 2, knock: 0, stop: 7, heavy: true, stamina: 24,
  lift: 11.7,
};
export const CHASE: Move = {
  id: 'sky cut', wind: 0.15, active: 0.07, next: 0.26, end: 0.43,
  reach: 2.35, arc: 130, mul: 1.3, poise: 1.5, lunge: 1.4, knock: 0, stop: 5,
};
export const SPIKE: Move = {
  id: 'sky fall', wind: 0.13, active: 0.1, next: 0.44, end: 0.55, commit: [0.08, 0.23],
  reach: 2.75, arc: 115, mul: 1.95, poise: 3, lunge: 1.3, knock: 0, stop: 8, heavy: true,
};
export const THROW: Move = {
  id: 'hook throw', wind: 0.31, active: 0.08, next: 0.58, end: 0.68, commit: [0, 0.39],
  reach: 2.55, arc: 80, mul: 1.65, poise: 2.2, lunge: 1.45, knock: 0, stop: 7, heavy: true,
};

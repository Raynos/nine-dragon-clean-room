// The district owns the only ticking clock and the campaign owns every
// power switch. A steady light changes the light curve alone. The valves,
// hands, click and descriptions all still read the same lung.
import { EVERY, STREET } from '../../../kit/breath';
import type { Life } from '../work';

const reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
let fixed: boolean | undefined;
export const steady = (): boolean => fixed ?? reduced?.matches ?? false;
/** Local to this page, including a visit to the other end of the tower. */
export function steadyLight(on?: boolean): void { fixed = on; }
export const glowAt = (full: number): number => steady() ? .75 : full;

// Read the switches themselves. Leaving a scene during the blackout must
// not leave the shutters down for the next visit.
const circuits = new WeakMap<object, ReadonlySet<string>>();
export function switches(scene: object, dark: ReadonlySet<string>): () => void {
  circuits.set(scene, dark);
  return () => { if (circuits.get(scene) === dark) circuits.delete(scene); };
}
export const darkWard = (scene: object): boolean => (circuits.get(scene)?.size ?? 0) !== 0;

/** The little branch at bay four is separate from the main breaker. */
export function stalled(life: Pick<Life, 'read'>): boolean {
  const docket = life.read('job/supply/light');
  return !!docket && !docket.result && docket.step !== 'offer';
}

export const exhale = (t = STREET.t): boolean => t < EVERY / 2;
export const caption = (t = STREET.t): string =>
  t < .16 ? 'Click · out' : exhale(t) ? 'Breathing out' : 'Breathing in';

/** A ratchet catches the line on the long out-breath. Holding the hand
 * down through a whole cycle works from every starting phase. */
export class Winder {
  pull = 0;
  tick(dt: number, held: boolean, t = STREET.t): boolean {
    if (held && exhale(t)) this.pull = Math.min(1, this.pull + dt / .88);
    return this.pull === 1;
  }
}

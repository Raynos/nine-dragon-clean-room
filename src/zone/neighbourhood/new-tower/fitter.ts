// The bench keeps city time. Walking away leaves the pin, mail and
// three shifts at the same beat for the next visit. The test of a pin
// uses the same unrounded value as the brass marks on the frame.
import hours from '../../../../story/city-hours.json';
import type { Visit } from '../../visit';

export const HINGE = 'tale/new-tower/hinge', CHUTE = 'job/new-tower/chute';
export const RUN = 'job/new-tower/folds', MAP = 'secret/new-tower/rubbing';
export const folds = ['fan', 'beak', 'step'] as const;
export function foldOf(occurrence: number) { return folds[(occurrence - 1) % folds.length]!; }

type Story = Pick<Visit['quests'], 'on' | 'done' | 'past'>;
/** Keep the approach clear from the first gathering of Tai’s crowd.
 * The cart and the missing people belong to that night, even after a loss. */
export function taken(q: Story): boolean {
  if (q.on(hours.quiet)) return true;
  // This is when the rope first goes up, whether the player talks to
  // the crowd or walks on. Also cover completed days in older saves.
  return !q.done(hours.bothHands) && (q.past(hours.lastDay, 'studio') || q.done(hours.lastDay));
}
export function opened(q: Story): boolean { return q.done(hours.quiet) && !taken(q); }
export function shift(hour: number): 'early' | 'day' | 'late' | 'nine' | 'away' {
  if (hour >= 21 && hour < 21.15) return 'nine';
  if (hour < 6 || hour >= 21) return 'away';
  return hour < 11 ? 'early' : hour < 16 ? 'day' : 'late';
}
export const closed = (hour: number) => hour < 6 || hour >= 21;
export const smooth = (x: number) => {
  const u = Math.max(0, Math.min(1, x));
  return u * u * (3 - 2 * u);
};
const openBy = (t: number) => smooth((t - 1.3) / 1.9) * smooth((6.4 - t) / 2);
// Every test follows the porter's approach and the loaded turn.
// A leaf trimmed to clear him swings to the other side of the pin.
export const period = 12;
export function swing(now: number, hour: number, trimmed: boolean): number {
  const sign = trimmed ? -1 : 1;
  if (shift(hour) === 'nine') return sign * .5;
  if (closed(hour)) return 0;
  return sign * openBy(now % period);
}

/** A dry fit. Slide too early and the brass rides up the shoulder of the pin.
 * The wide part of each notch is still for a short while. */
export function notch(time: number, wet: boolean): number {
  const t = (time / (wet ? 5.9 : 4.8)) % 1;
  return smooth((t - .08) / .31) * smooth((.97 - t) / .31);
}
export function pinFits(t: number, wet: boolean): boolean { return notch(t, wet) >= .97; }

/** The chute crosses the mouth from either side. The second folded
 * joint lets a child hold it steady if the first few passes go by. */
export function chute(now: number, since: number, wet: boolean): number {
  const lap = wet ? 5.5 : 4.5;
  const t = Math.max(0, now - since) / lap;
  const a = Math.cos(t * 2 * Math.PI);
  return a * (1 - .79 * smooth((t - 2) / 1.5));
}
export function linesUp(now: number, since: number, wet: boolean): boolean {
  return Math.abs(chute(now, since, wet)) <= .28;
}

/** At the rail the two halves draw apart together, then the clips meet.
 * The view stays open for a little longer in rain as the wet hems drag. */
export function opening(now: number, wet: boolean): number {
  const t = now % 9.6;
  return smooth((t - .72) / .94) * smooth(((wet ? 6.65 : 5.45) - t) / 1.1);
}
/** Just before nine the lifted hems pass the top of the rubbing plate. */
export const gathered = (hour: number) => closed(hour) ? 1 : smooth((hour - 20.6) / .4);
export const canRub = (now: number, hour: number, wet: boolean) => !closed(hour) &&
  (opening(now, wet) >= .74 || gathered(hour) > .55);

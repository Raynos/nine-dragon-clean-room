// The river of the west quay rises and falls: the dam above lets water through at fixed hours, twice a day of the city. One day is 48 minutes of play,
// so it turns every twelve. Reckoned from the city's clock alone: the same for whoever comes back, and nothing to save.
//
// Low, half the bed is a bar of gravel one walks on; high, the river stands a hand under the quay and the bar lies deep under it.
import { STREET } from './where';

/** the river's surface. Low is a hair over the city's own sheet (62.7), which lies under ours */
export const LOW = 62.72, HIGH = STREET - 0.1;
/** The hours at which the dam opens and shuts: what stands on the board */
export const OPENS = [6, 18] as const, SHUTS = [0, 12] as const;
/** hours of the city's day from one stand to the other (90 s of play), and how long before it the siren sounds (30 s) */
export const TURNS = 0.75, WARNS = 0.25;

const since = (hour: number, at: number): number => (((hour - at) % 24) + 24) % 24, soft = (t: number): number => t * t * (3 - 2 * t);
/** 0 low, 1 high */
export function stand(hour: number): number { const up = Math.min(...OPENS.map((h) => since(hour, h))), down = Math.min(...SHUTS.map((h) => since(hour, h))); return up < down ? soft(Math.min(1, up / TURNS)) : 1 - soft(Math.min(1, down / TURNS)); }
export const level = (hour: number): number => LOW + (HIGH - LOW) * stand(hour);
/** the siren: which way it will turn, or null while there is nothing to say */
export function warns(hour: number): 'up' | 'down' | null { const soon = (at: readonly number[]): boolean => at.some((h) => since(h, hour) <= WARNS && since(h, hour) > 0); return soon(OPENS) ? 'up' : soon(SHUTS) ? 'down' : null; }

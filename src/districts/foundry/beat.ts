// The pour: every three minutes the furnace is tapped, the melt runs down the channel, and until the next pour it cools and the street darkens with it.
// Plain numbers and no renderer; what is drawn, the lamps and whoever steps into it all read the same clock.
import { CHANNEL } from './where';

/** s from tap to tap; how long it runs; how fast its front goes (m/s); s in which it loses two thirds of its heat */
export const POUR = { every: 180, runs: 46, speed: 2.2, cools: 26 } as const;
/** he comes near while it runs, so that nobody meets the street for the first time in the dark */
const FIRST = 8;
let seconds = FIRST, runs: number = POUR.runs, rested: number = POUR.every - POUR.runs;
/** how long this pour runs, and how long the channel had cooled before it: the melt's shader reads the same two */
export const pour = (): { runs: number; rested: number } => ({ runs, rested });
/** the tap: opened by hand, a new pour begins, if none runs; closed, this one ends */
export function tap(open: boolean): void { if (open && seconds >= runs) { rested = seconds - runs; seconds = 0; runs = POUR.runs; } else if (!open && seconds < runs) runs = Math.max(1, seconds); }
/** the drop hammer: s from blow to blow, when it is up again, and how long it falls. It strikes as its round begins */
export const BLOW = { every: 3.4, up: 2.7, falls: .16 } as const;
let worked = 0;
/** s that the works have run, for whatever goes round by itself */
export const clock = (): number => worked;
/** once a picture */
export const passes = (dt: number): void => { worked += Math.min(dt, .1); seconds += Math.min(dt, .1); if (seconds >= POUR.every) tap(true); };
/** s since the tap was opened */
export const since = (): number => seconds;
/** 0 cold to 1 as it comes from the tap, `u` metres down the channel */
export function heat(u: number, t = seconds): number {
  const comes = u / POUR.speed, goes = runs + comes;
  if (t >= comes) return t < goes ? Math.min(1, (t - comes) / .6) : Math.exp(-(t - goes) / POUR.cools);
  // (what is left of the pour before)
  return Math.exp(-Math.max(0, t + rested - comes) / POUR.cools);
}
/** it throws light by more than its heat: red iron gives little */
export const light = (h: number): number => h ** 1.7;
/** what a lamp of the melt gives over a whole pour: the wide soft light keeps to that */
export const USUAL = .4;
/** its colour as light, linear: yellow white from the tap, orange, then red */
export const colour = (h: number): readonly [number, number, number] => [1, .08 + .3 * h, .015 + .07 * h * h];
/** below this it is a dark crust, and bears him */
export const BURNS = .22;
/** may one be burnt there now? */
export const burns = (s: number, q: number): boolean => s > CHANNEL.from && s < CHANNEL.to && Math.abs(q - CHANNEL.q) < CHANNEL.half && heat(s - CHANNEL.from) > BURNS;

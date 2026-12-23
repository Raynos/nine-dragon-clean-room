// The four hours of the city and all between them (row L8). Each is a handful of numbers: where the sun stands and its light,
// the sky's light, the colours of the sky itself, the haze, and how much the ground throws back. The clock (src/zone/clock.ts) gives the
// hour; this only reads it. How much of any of it reaches a place is the light grid's business: there the depth comes from.
//
// The lamps are the measure: a shop's lamp puts about 2 on the street under it. In the open the sun puts 26 at noon.
import type { Sun } from './bake';

export type RGB = readonly [number, number, number];
export interface Hour {
  /** degrees clockwise from north (-z), and above the skyline */
  bearing: number; height: number; sun: RGB;
  /** light on a face turned up under the whole sky, and what comes back from below */
  sky: RGB; ground: RGB;
  /** the sky as seen: overhead, at the skyline, and round the sun */
  zenith: RGB; skyline: RGB; glow: RGB;
  /** haze: how much there is, and its own faint light */
  haze: number; tint: RGB;
  /** the haze begins at the first of these (m) and is whole at the second: far off on a clear day, near in wet air */
  clear: readonly [number, number];
  /** how much of the light that walls and ground throw back is shown: little where only lamps shine, so that the deep stays dark; by day
   *  all of it and more, for the grids carry it on once and the sun's goes on and on between pale walls */
  thrown: number;
  /** the same light once it has gone back and forth between pale walls: from all round, and warm. None where only lamps shine */
  round: RGB;
  /** how much of the haze lies before the sky itself, 0 to 1: little on a clear day, for the sky has its own colour */
  over: number;
  /** how bright the day is to those who light the lamps: the sky's light, and far less when it rains (`burning`) */
  day: number;
  /** how the hour leans the picture step (dark.ts): times its exposure, its saturation and its contrast */
  lens: RGB;
  /** the light in the haze against the sky's light on the walls: over 1 where cloud and wet air glow by themselves, and bluer than
   *  the sky by day, for clear air throws back the blue first */
  air: RGB;
  /** how many times thicker the air is in the deep: a cold morning's mist lies there, over it all is clear */
  mist: number;
  /** how much of the lamps' glow in the air is seen: less by day, when the eye is set for the sky */
  seen: number;
  /** the share of homes with a light in the window: the plainest sign of the hour */
  home: number;
  /** how far the picture's film leans to the day's (hour-light.ts `DAY`), 0 to 1, where the sky stands open */
  film: number;
}
/** by the clock, 0 to 24. Night runs from the last to the first. Pictures: 16; 03b; 03, 05 and 18; 01, 02 and 17. */
export const HOURS: readonly (Omit<Hour, 'lens' | 'day'> & { at: number; name: string })[] = [
  { at: 4.6, name: 'late night', bearing: 95, height: 2, sun: [0, 0, 0], sky: [.05, .085, .15], ground: [.012, .012, .02], zenith: [.006, .011, .022], skyline: [.03, .045, .07], glow: [0, 0, 0], haze: 1.15, clear: [16, 75], tint: [.02, .03, .045], thrown: 0.4, round: [0, 0, 0], over: 1, air: [1, 1, 1], mist: 5, seen: 1, home: .45, film: 0 },
  { at: 6.3, name: 'dawn', bearing: 100, height: 9, sun: [14, 10.8, 7.2], sky: [1.7, 2.4, 3.6], ground: [.2, .25, .31], zenith: [.42, .82, 1.6], skyline: [1.8, 2.1, 2.6], glow: [1.6, 1.2, .7], haze: .9, clear: [40, 180], tint: [.035, .05, .07], thrown: 0.9, round: [.3, .34, .4], over: .35, air: [.8, 1, 1.25], mist: 16, seen: .6, home: .16, film: .7 },
  { at: 9.5, name: 'morning', bearing: 135, height: 42, sun: [19, 17, 14], sky: [3.2, 4.2, 6.0], ground: [.5, .5, .46], zenith: [.75, 1.35, 2.5], skyline: [3.3, 3.4, 3.6], glow: [.6, .5, .4], haze: 9, clear: [38, 210], tint: [0, 0, 0], thrown: 2.8, round: [2.85, 2.5, 2.05], over: .15, air: [.282, .269, .264], mist: 2, seen: .5, home: 1, film: 1 },
  { at: 12.5, name: 'noon', bearing: 200, height: 64, sun: [26, 24, 21], sky: [3.9, 5.1, 7.3], ground: [.7, .7, .64], zenith: [.85, 1.45, 2.6], skyline: [3.6, 3.7, 3.9], glow: [.6, .55, .45], haze: 9, clear: [38, 210], tint: [0, 0, 0], thrown: 3.25, round: [3.35, 2.92, 2.38], over: .15, air: [.282, .269, .264], mist: 2, seen: .5, home: 1, film: 1 },
  { at: 16.2, name: 'afternoon', bearing: 245, height: 34, sun: [20, 16.5, 12], sky: [2.8, 3.6, 5.1], ground: [.5, .46, .4], zenith: [.6, 1.05, 2.0], skyline: [3.0, 2.9, 2.8], glow: [.8, .55, .35], haze: 9, clear: [38, 210], tint: [0, 0, 0], thrown: 2.9, round: [3.1, 2.5, 1.9], over: .2, air: [.343, .318, .295], mist: 2, seen: .5, home: 1, film: 1 },
  { at: 18.5, name: 'dusk', bearing: 268, height: 7, sun: [15, 7, 2.3], sky: [1.15, .74, .66], ground: [.15, .10, .08], zenith: [.30, .21, .38], skyline: [2.2, .98, .40], glow: [3.0, 1.1, .26], haze: 2.4, clear: [24, 110], tint: [.04, .022, .02], thrown: 0.6, round: [.34, .2, .12], over: .6, air: [1.7, .95, .6], mist: 5, seen: 1, home: 1, film: .35 },
  { at: 20, name: 'night', bearing: 275, height: 2, sun: [0, 0, 0], sky: [.085, .135, .235], ground: [.015, .015, .024], zenith: [.010, .018, .036], skyline: [.045, .055, .085], glow: [.03, .015, .01], haze: 1.1, clear: [16, 75], tint: [.02, .03, .045], thrown: 0.4, round: [0, 0, 0], over: 1, air: [1, 1, 1], mist: 5, seen: 1, home: 1, film: 0 },
];
const mix = (a: number, b: number, k: number): number => a + (b - a) * k, grey = (c: RGB): number => c[0] * 0.3 + c[1] * 0.55 + c[2] * 0.15;

/** The city's light at an hour. */
export function hourAt(clock: number): Hour {
  const h = ((clock % 24) + 24) % 24, n = HOURS.length; let i = n - 1; for (let j = 0; j < n; j++) if (HOURS[j].at <= h) i = j;
  if (h < HOURS[0].at) i = n - 1;
  const a = HOURS[i], b = HOURS[(i + 1) % n], long = (b.at - a.at + 24) % 24, t = ((h - a.at + 24) % 24) / long, k = t * t * (3 - 2 * t), c = (x: RGB, y: RGB): RGB => [mix(x[0], y[0], k), mix(x[1], y[1], k), mix(x[2], y[2], k)];
  // (the sun does not cross under the city at night: it stands still, unlit, and moves over while nobody can see it)
  const turn = i === n - 1 ? (t < 0.5 ? a.bearing : b.bearing) : mix(a.bearing, b.bearing, t);
  return { bearing: turn, height: mix(a.height, b.height, t), sun: c(a.sun, b.sun), sky: c(a.sky, b.sky), ground: c(a.ground, b.ground), zenith: c(a.zenith, b.zenith), skyline: c(a.skyline, b.skyline), glow: c(a.glow, b.glow), haze: mix(a.haze, b.haze, k), clear: [mix(a.clear[0], b.clear[0], k), mix(a.clear[1], b.clear[1], k)], tint: c(a.tint, b.tint), thrown: mix(a.thrown, b.thrown, k), round: c(a.round, b.round), over: mix(a.over, b.over, k), day: grey(c(a.sky, b.sky)), lens: [1, 1, 1], air: c(a.air, b.air), mist: mix(a.mist, b.mist, k), seen: mix(a.seen, b.seen, k), home: mix(a.home, b.home, k), film: mix(a.film, b.film, k) };
}
/** Does a lamp burn, 0 to 1, where so much of the sky is open on so bright a day? Out in the daylight of an open market, lit in a lane between high houses and in the deep at the same hour.
 *  (The lamps of the lanes see 0.23 to 0.37 of the sky, those of the open market 0.47 and more. With the lanes' own out too, their counters stood black at noon) */
export const DAYLIGHT = [1.5, 2.4] as const;
export function burning(open: number, day: number): number { const t = Math.min(1, Math.max(0, (Math.max(0, open) * day - DAYLIGHT[0]) / (DAYLIGHT[1] - DAYLIGHT[0]))); return 1 - t * t * (3 - 2 * t); }
/** so much open sky round the eye (CityLight.opens): none of the day's film at the first, all of it at the second. The bottom of the deep has 0.07, a street ten metres wide between houses of sixteen 0.19 */
export const OPEN = [0.1, 0.22] as const;
/** how far the film leans to the day's, 0 to 1 */
export function filmAt(h: Pick<Hour, 'film'>, open: number): number { const t = Math.min(1, Math.max(0, (open - OPEN[0]) / (OPEN[1] - OPEN[0]))); return h.film * t * t * (3 - 2 * t); }
/** Under a roof or in a walk beside a drop, with the sunny side before him, an eye opens and sees into the shade: so far, 0 to 1. Out in a sunny street (0.6 of the sky) not at all, nor in the deep, where there is no day's film. */
export const shadeAt = (h: Pick<Hour, 'film'>, open: number): number => { const t = Math.min(1, Math.max(0, (open - 0.28) / 0.22)); return filmAt(h, open) * (1 - t * t * (3 - 2 * t)); };
/** towards the sun */
export function toSun(h: Pick<Hour, 'bearing' | 'height'>): [number, number, number] { const b = h.bearing * Math.PI / 180, e = h.height * Math.PI / 180; return [Math.sin(b) * Math.cos(e), Math.sin(e), -Math.cos(b) * Math.cos(e)]; }
/**
 * By day all of the light that walls throw back is shown and more (`thrown`), for the sun's goes back and forth between pale
 * walls. That lift belongs to the sun alone: it is laid on its light before the grids are made, and the lamps' stays as it is by
 * night. Laid on both, a deep street of shops burned out at noon.
 */
export const lift = (h: Pick<Hour, 'thrown'>): number => Math.max(1, h.thrown / 0.5);
/** the sun as the grids take it: they only pass on what it throws back */
export const sunOf = (h: Hour): Sun => { const k = lift(h); return { dir: toSun(h), colour: [h.sun[0] * k, h.sun[1] * k, h.sun[2] * k] }; };
/** would the grids look different enough to be made again? Two degrees of sun, or a tenth of its light. */
export function another(a: Sun, b: Sun): boolean { const [x, y] = [a, b].map((s) => s.colour[0] + s.colour[1] + s.colour[2]); if (x < 0.05 && y < 0.05) return false; return a.dir[0] * b.dir[0] + a.dir[1] * b.dir[1] + a.dir[2] * b.dir[2] < Math.cos(2 * Math.PI / 180) || Math.abs(x - y) > 0.1 * Math.max(x, y); }

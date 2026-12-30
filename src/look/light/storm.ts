// Weather over the hour (row L9): how much it rains, how wet things are, how hard the wind blows, and lightning. Rain takes the
// sun away and lays a pale lid of cloud over the city, which is the light of the approved pictures 01, 02, 02b and 04.
import type { Hour, RGB } from './hours';

export interface Weather { /** 0 dry, 1 a wet evening, 2 a storm */ rain: number; /** m/s, and the way it blows (radians, 0 is +x) */ wind: number; from: number }
export const WEATHER = { dry: { rain: 0, wind: 1.5, from: 0.6 }, rain: { rain: 1, wind: 2.2, from: 0.6 }, storm: { rain: 2, wind: 11, from: 0.4 } } as const satisfies Record<string, Weather>;

const mix = (a: number, b: number, k: number): number => a + (b - a) * k, grey = (c: RGB): number => c[0] * 0.3 + c[1] * 0.55 + c[2] * 0.15;
/** The hour with this weather over it. */
export function under(h: Hour, w: Weather): Hour {
  const k = Math.min(1, w.rain), s = Math.max(0, w.rain - 1), day = grey(h.sun) * Math.sin(h.height * Math.PI / 180) + grey(h.sky);
  // the cloud takes the sun's light and gives part of it back from everywhere, blue and grey
  // (by night the cloud hangs over a city of neon: it is violet, and never black)
  const lit = day * 0.77, city = 0.3, lid = Math.max(lit, city) * (1 - 0.45 * s), v = Math.min(1, Math.max(0, 1 - lit / city)), c = (x: RGB, y: RGB, q = k): RGB => [mix(x[0], y[0], q), mix(x[1], y[1], q), mix(x[2], y[2], q)], cloud = (a: number, b: number, d: number, q = 1): RGB => [lid * a * q, lid * b * q, lid * d * q];
  // (by day the cloud as seen is darker than its light, as an eye sees it that has got used to the deep: brighter, every slit of sky was a hard white sheet. By night it keeps the city's glow)
  const seen = mix(0.6, 2.6, v);
  return { ...h, sun: [h.sun[0] * (1 - k), h.sun[1] * (1 - k), h.sun[2] * (1 - k)], sky: c(h.sky, cloud(mix(0.7, 0.86, v), mix(1, 0.9, v), 1.36, 0.27)), ground: c(h.ground, cloud(0.10, 0.11, 0.13, 0.5)), zenith: c(h.zenith, cloud(mix(0.44, 0.42, v), mix(0.48, 0.42, v), mix(0.6, 0.66, v), seen)), skyline: c(h.skyline, cloud(mix(0.4, 0.4, v), mix(0.43, 0.38, v), mix(0.54, 0.6, v), seen)), glow: c(h.glow, [0, 0, 0]), haze: mix(h.haze, Math.min(h.haze, 1.1) * 7.65, k) * mix(1, 1.4, s), tint: h.tint, clear: [mix(h.clear[0], 34, k), mix(h.clear[1], 150, k)], day: h.day * mix(1, 0.35, k), thrown: mix(h.thrown, 0.4, k), round: c(h.round, [0, 0, 0]), over: mix(h.over, 1, k), lens: [h.lens[0] * mix(1, 0.66, k), h.lens[1] * mix(1, 1.18, k), h.lens[2] * mix(1, 1.3, k)], air: c(h.air, [2, 1.7, 2]), mist: mix(h.mist, 1.2, k), seen: mix(h.seen, 1, k), home: h.home, film: h.film * (1 - k) };
}
/** how far the rain leans: metres sideways for each it falls. Far less than the wind over the roofs would have it: in a street 11 m wide and 60 m deep, rain that leans more never reaches the ground */
export const leanOf = (w: Weather): [number, number] => { const s = Math.min(0.16, w.wind / 68); return [Math.cos(w.from) * s, Math.sin(w.from) * s]; };

/** One exposure for the whole train of return strokes. Ease up through
 * two or three frames, then let the weaker glow in the cloud die away. */
export function stroke(t: number): number {
  if (t <= 0 || t >= 1.35) return 0;
  if (t < .08) { const k = t / .08; return k * k * (3 - 2 * k); }
  return .68 * Math.exp((.08 - t) / .092) + .32 * Math.exp((.08 - t) / .258);
}

/** Fixed in the city's coordinates even if the player is in a moving car. */
export interface Discharge { x: number; z: number; pattern: number }

/** Wind, wetness and strokes as they go on. `flash` is for the sky, `thunder` tells sound how far off it struck (m). */
export class Storm {
  now: Weather = { ...WEATHER.dry }; wet = 0; flash = 0; gust = 1; time = 0;
  coast = false; reduced = false; bolt?: Discharge;
  thunder?: (metres: number, at: Discharge) => void;
  private gathering = 0;
  private interval = 0;
  private count = 0;
  private next = 6; private struck = -9; private to: Weather = WEATHER.dry; private strong = 1;
  /** seconds a change of weather takes */
  constructor(private readonly random: () => number = Math.random, readonly slow = 20) {}
  turn(to: Weather, at_once = false): void { this.to = to; if (at_once) { this.now = { ...to }; this.wet = Math.min(1, to.rain); } }
  strike(strong = 1, bearing = this.count ? this.random() * Math.PI * 2 : -1.91): void {
    this.struck = this.time; this.strong = strong;
    this.interval = 55 + this.random() * 34;
    this.gathering = 0;
    const metres = 950 + (1 - strong) * 1850;
    this.bolt = { x: Math.cos(bearing) * metres, z: Math.sin(bearing) * metres, pattern: this.count++ % 8 };
    this.thunder?.(metres, this.bolt);
  }
  tick(dt: number): void {
    this.time += dt; const k = 1 - Math.exp(-dt / (this.slow / 3)), n = this.now; n.rain += (this.to.rain - n.rain) * k; n.wind += (this.to.wind - n.wind) * k; n.from = this.to.from;
    // wet in a minute, dry in five
    this.wet += (Math.min(1, n.rain * 1.4) - this.wet) * (1 - Math.exp(-dt / (n.rain * 1.4 > this.wet ? 20 : 110)));
    this.gust = 1 + 0.35 * Math.sin(this.time * 0.7) * Math.sin(this.time * 0.31 + 1) + 0.2 * Math.sin(this.time * 2.3);
    if (n.rain > 1.4) { this.next -= dt; if (this.next <= 0) { this.next = 5 + this.random() * 14; this.strike(0.35 + this.random() * 0.65); } }
    // A sustained sea shower can catch a storm crossing the far bank.
    // Short bursts of rain leave no credit for the following shower.
    if (this.coast && this.to.rain >= .86 && n.rain >= .55 && n.rain <= 1.4) {
      this.gathering += dt;
      if (this.gathering >= 6.4 && this.time - this.struck >= this.interval) this.strike(this.count ? .36 + this.random() * .33 : .63);
    } else this.gathering = 0;
    this.flash = this.reduced ? 0 : stroke(this.time - this.struck) * this.strong;
  }
}

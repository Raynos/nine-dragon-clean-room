// Where each thing that moves in the city is at a time: by formula alone, so that nothing has to be kept or saved, and a test can ask. Seconds and metres.
import { hash2 } from '../core/rng';

export type V = [x: number, y: number, z: number];
/** A line through points the same way apart (./bake.ts lays them so). `round`: its end is its beginning */
export class Lane {
  readonly long: number; private readonly n: number; private readonly sums: Float64Array;
  constructor(private readonly p: readonly number[], readonly round = false, private readonly unit = .1) {
    this.n = p.length / 3; const legs = round ? this.n : this.n - 1; this.sums = new Float64Array(legs + 1);
    for (let i = 0; i < legs; i++) { const a = i * 3, b = ((i + 1) % this.n) * 3; this.sums[i + 1] = this.sums[i]! + Math.hypot(p[b]! - p[a]!, p[b + 1]! - p[a + 1]!, p[b + 2]! - p[a + 2]!) * unit; } this.long = this.sums[legs]!;
  }
  /** after so many metres */
  at(s: number, out: V): V {
    const { sums, p, n, unit, long } = this; let d = this.round ? ((s % long) + long) % long : Math.min(long, Math.max(0, s)), lo = 0, hi = sums.length - 2; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (sums[m]! <= d) lo = m; else hi = m - 1; }
    d = (d - sums[lo]!) / Math.max(1e-6, sums[lo + 1]! - sums[lo]!); const a = lo * 3, b = ((lo + 1) % n) * 3; for (let k = 0; k < 3; k++) out[k] = (p[a + k]! + (p[b + k]! - p[a + k]!) * d) * unit; return out;
  }
}
/** 0 to 1 with a gentle start and end, each `e` of the whole */
export const eased = (k: number, e: number): number => (k <= 0 ? 0 : k >= 1 ? 1 : k < e ? k * k / (2 * e * (1 - e)) : k > 1 - e ? 1 - (1 - k) * (1 - k) / (2 * e * (1 - e)) : (k - e / 2) / (1 - e));
export interface Leg { /** 0 at its beginning, 1 at its end */ s: number; /** 1 on its way there, -1 on its way back, 0 it waits */ way: -1 | 0 | 1; /** it has what it carries */ laden: boolean; /** 0 to 1: how far it has turned round for the way it goes next. It waits looking the old way first */ turned: number }
/** To and fro: `goes` seconds each way, `waits` at both ends, with its load on the way there and without it on the way back */
export function shuttle(t: number, goes: number, waits: number, out: Leg): Leg {
  const all = 2 * (goes + waits), q = ((t % all) + all) % all, e = Math.min(.5, 2 / goes);
  if (q < goes) { out.s = eased(q / goes, e); out.way = 1; out.laden = true; out.turned = 0; }
  else if (q < goes + waits) { const k = (q - goes) / waits; out.s = 1; out.way = 0; out.laden = k < .5; out.turned = eased((k - .25) / .5, .3); }
  else if (q < 2 * goes + waits) { out.s = 1 - eased((q - goes - waits) / goes, e); out.way = -1; out.laden = false; out.turned = 1; }
  else { const k = (q - 2 * goes - waits) / waits; out.s = 0; out.way = 0; out.laden = k > .5; out.turned = 1 - eased((k - .25) / .5, .3); }
  return out;
}
/** how much of its light a tired sign has: mostly all of it, now and then a stutter, and one in five dies for a while */
export function flicker(t: number, i: number): number {
  const slow = Math.floor(t / 7), own = hash2(i, slow), k = t / 7 - slow; if (i % 5 === 3 && hash2(i, Math.floor(t / 26)) < .3) return .04;
  return own < .24 && k < .22 ? (hash2(i, Math.floor(t * 17)) < .5 ? .15 : 1) : 1;
}

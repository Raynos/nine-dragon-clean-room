// An old radio tuned by hand: a needle, three stations that hide between two hisses, and a set that drifts. No sound and no picture: heard.ts and
// set.ts make those out of what stands here.
import { Rng } from '../../core/rng';

/** On the dial (0 left, 1 right): how wide a station is, how clear it has to be, and for how long (s) */
export const DIAL = { wide: .02, clear: .82, holds: 1.3, apart: .2, ends: .06 } as const;
/** of the dial in a second: a touch of the knob, and the most it does when it is held; how soon (s) it gets there, and how soon it stands still */
const TURNS = { least: .035, most: .3, soon: 1.1, stops: .09 } as const;
/** how far the found ones wander: the first stands still */
const DRIFTS = [0, .006, .012] as const;
export interface Station { /** where it is meant to be */ base: number; found: boolean }

export class Tuning {
  at: number; /** how clear it is (0 to 1), of which station, and how far the needle is off it */ signal = 0; near = 0; off = 1; /** how long he has held it (0 to 1) */ held = 0; /** every one is found */ done = false; readonly stations: readonly Station[];
  private v = 0; private long = 0; private t = 0;
  /** the same seed has the same stations */
  constructor(seed: string) {
    const r = new Rng(seed), { apart, ends } = DIAL, room = 1 - 2 * ends - 2 * apart, cuts = [r.next(), r.next(), r.next()].sort((a, b) => a - b).map((c, i) => ends + c * room + i * apart), order = r.next() < .5 ? [0, 1, 2] : [2, 0, 1];
    this.stations = order.map((i) => ({ base: cuts[i]!, found: false }));
    // the needle begins where nothing is heard, in the widest gap
    const edges = [0, ...cuts, 1], gap = edges.slice(1).map((e, i) => e - edges[i]!), w = gap.indexOf(Math.max(...gap)); this.at = edges[w]! + gap[w]! / 2; this.hears();
  }
  where(i: number): number { return this.stations[i]!.base + Math.sin(this.t * .55 + i * 2) * DRIFTS[i]!; }
  get found(): number { return this.stations.filter((s) => s.found).length; }
  private hears(): void { this.signal = 0; this.off = 1; this.stations.forEach((_, i) => { const d = this.at - this.where(i), k = Math.exp(-((d / DIAL.wide) ** 2)); if (Math.abs(d) < Math.abs(this.off)) { this.off = d; this.near = i; } this.signal = Math.max(this.signal, k); }); }
  /** `turn`: the knob, -1 to 1. True: a station has just been found */
  tick(dt: number, turn: number): boolean {
    this.t += dt; const pushed = Math.abs(turn) > .12; this.long = pushed ? this.long + dt : 0; const want = pushed ? turn * (TURNS.least + (TURNS.most - TURNS.least) * Math.min(1, this.long / TURNS.soon) ** 2) : 0;
    this.v += (want - this.v) * Math.min(1, dt / TURNS.stops); const to = this.at + this.v * dt; this.at = Math.min(.985, Math.max(.015, to)); if (this.at !== to) this.v = 0; this.hears();
    const s = this.stations[this.near]!; if (s.found || this.signal < DIAL.clear) { this.held = Math.max(0, this.held - dt * 1.5); return false; }
    this.held = Math.min(1, this.held + dt / DIAL.holds); if (this.held < 1) return false; s.found = true; this.held = 0; this.done = this.stations.every((q) => q.found); return true;
  }
  /** what somebody would do who has understood it (tests) */
  wise(): number { const i = this.stations.map((s, n) => ({ n, s, d: Math.abs(this.where(n) - this.at) })).filter((q) => !q.s.found).sort((a, b) => a.d - b.d)[0]?.n; if (i === undefined) return 0; const d = this.where(i) - this.at; return Math.abs(d) < .004 ? 0 : Math.abs(d) < .03 ? (this.long > .1 ? 0 : Math.sign(d) * .6) : Math.sign(d); }
}

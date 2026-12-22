// Two loose ends in a high wind, and somebody pulling at each. They can be joined only while both hang still, and between two gusts
// that is about a second.
import { at, show, type Game as G, type GameKind, type Show, type Wise, type World, Game } from '../game';
import type { Ask } from '../../play/ask';
import type { Rng } from '../../core/rng';

interface Data { pullers: readonly { id: string; dress: string }[]; /** how long it hangs still (s) */ still: number; /** a gust lasts from this to that (s) */ gust: readonly [number, number]; /** gusts before the first still moment */ before: number; say?: string; cue: string }
class Still extends Game {
  private t = 0; private long: number; private calm = false; private n = 0; private phase = 0; private wild = 1; private joined = false; private end = 0; private readonly ask: Ask;
  constructor(private readonly d: Data, private readonly rng: Rng) { super(); this.start = at(0, 0.4); this.pinned = this.start; this.view = { from: at(1.5, 2.9, 2), to: at(0, -0.7, 1.5) }; this.long = rng.range(...d.gust); this.ask = { button: 'interact', ...(d.say && { say: d.say }) }; }
  tick(w: World): void {
    if (this.over) return;
    if (this.joined) { if ((this.end += w.dt) > 1.2) this.over = true; return; }
    if (this.t === 0 && this.n === 0) { w.cue(this.d.cue); w.sound('wind', undefined, 0.8); }
    this.t += w.dt; this.phase += w.dt * (2.5 + this.wild * 5); this.wild += ((this.calm ? 0 : 1) - this.wild) * Math.min(1, w.dt * (this.calm ? 14 : 5));
    this.light(this.ask);
    if (this.heard(w) === 'done') { this.dark(); if (this.calm && this.wild < 0.35) { this.joined = true; w.sound('spark'); w.sound('yes'); return; } this.tries++; w.sound('spark'); this.gust(w); }
    if (this.t < this.long) return;
    if (!this.calm && ++this.n > this.d.before) { this.calm = true; this.t = 0; this.long = this.d.still; } else this.gust(w);
  }
  private gust(w: World): void { this.calm = false; this.t = 1e-6; this.long = this.rng.range(...this.d.gust); w.sound('wind', undefined, 0.8); }
  /** where an end hangs */
  private tip(side: number) { const a = this.wild * 0.75, x = this.joined ? side * 0.02 : side * 0.16 + Math.sin(this.phase * (side > 0 ? 1 : 1.31)) * a; return at(x, -0.7 + Math.cos(this.phase * 0.7) * a * 0.3, 1.45 + Math.abs(Math.sin(this.phase * 0.9 + side)) * a * 0.5); }
  show(): Show {
    const [a, b] = this.d.pullers, ends = [-1, 1].map((s) => ({ s, tip: this.tip(s) })), lit = this.joined;
    return show({
      men: [{ id: a.id, at: at(-2.6, -0.9), facing: Math.PI / 2, dress: a.dress }, { id: b.id, at: at(2.6, -0.9), facing: -Math.PI / 2, dress: b.dress }],
      lines: ends.flatMap(({ s, tip }) => { const mid = at(s * 1.2, -0.8, 1.55 + this.wild * 0.1); return [{ from: at(s * 2.3, -0.9, 1.25), to: mid, hue: 0x23201c, thick: 0.035 }, { from: mid, to: tip, hue: 0x23201c, thick: 0.035 }]; }),
      things: [{ at: at(0, -0.8, 2.75), size: [7, 0.2, 2.6], hue: 0x5e4a36 }, ...ends.map(({ tip }) => ({ at: tip, size: [0.09, 0.09, 0.09] as const, hue: lit ? 0xffd27a : 0xc77a3a, glow: true })), { at: at(0, -0.8, 2.5), size: [0.25, 0.3, 0.25], hue: lit ? 0xffe2a0 : 0x33302c, glow: lit }], light: lit ? 0.9 : 0.5,
    });
  }
  wise(): Wise { return { press: this.calm && this.t > 0.35 && !this.joined }; }
}
export default { kind: 'still', make: (d, rng): G => new Still(d, rng), faults: (d) => [...(d.still >= 0.9 ? [] : ['it has to hang still for 0.9 s or more']), ...(d.pullers?.length === 2 ? [] : ['two ends, so two people'])] } satisfies GameKind<Data>;

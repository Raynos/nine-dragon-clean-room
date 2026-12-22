// Cards against somebody who cheats. His foot goes under the table all the time he deals. When it stops, his hand is in his
// sleeve: that is when to take hold of his wrist. Too early or too late, and they deal the hand again.
import { at, show, USE, type Game as G, type GameKind, type Show, type Wise, type World, Game } from '../game';
import { guess } from '../guesses';
import type { Rng } from '../../core/rng';

interface Data { rival: string; dress: string; /** each hand (s) */ hands: readonly number[]; /** how long his hand stays in the sleeve (s) */ open: number; cues: readonly string[] }
const TAP = guess('tell').tap;
export class Tell extends Game {
  private n = 0; private t = 0; private stops: number; private tap = 0; private last = -9;
  constructor(private readonly d: Data, private readonly rng: Rng) { super(); this.start = at(0, 0.95); this.pinned = this.start; this.view = { from: at(1.75, 1.7, 1.5), to: at(0.1, -0.5, 0.75) }; this.stops = this.when(); }
  private when(): number { const h = this.d.hands[this.d.hands.length - 1]; return this.rng.range(h * 0.35, h * 0.7); }
  private get final(): boolean { return this.n === this.d.hands.length - 1; }
  private get still(): boolean { return this.final && this.t >= this.stops; }
  tick(w: World): void {
    if (this.over) return;
    if (this.t === 0) w.cue(this.d.cues[Math.min(this.n, this.d.cues.length - 1)]);
    this.t += w.dt; this.last += w.dt; this.light(USE);
    if (!this.still && (this.tap -= w.dt) <= 0) { this.tap = TAP; w.sound('tap', at(0.2, -0.7), 0.8); }
    const heard = this.heard(w);
    if (heard === 'done') {
      if (this.still) { this.over = true; this.dark(); w.sound('slap'); return; }
      this.deal(w); return;
    }
    if (this.still ? this.t > this.stops + this.d.open : this.t > this.d.hands[this.n]) { if (this.final) this.deal(w); else { this.n++; this.t = 0; w.sound('cards'); } }
  }
  /** the same hand again */
  private deal(w: World): void { this.tries++; this.last = 0; this.dark(); this.t = 1e-6; this.stops = this.when(); w.sound('cards'); }
  /** what there is to see of it: how high his foot is (m), and how many cards each has */
  get seen(): { foot: number; cards: number } { return { foot: this.still ? 0 : Math.max(0, this.tap / TAP - 0.5) * 0.16, cards: Math.min(3, 1 + Math.floor(this.t / 1.2)) }; }
  show(): Show {
    const { d } = this, { foot, cards } = this.seen;
    return show({
      men: [{ id: d.rival, at: at(0, -0.95), facing: 0, dress: d.dress, stance: 'sit' }],
      things: [
        { at: at(0, 0, 0.72), size: [1.5, 0.05, 0.9], hue: 0x5b3226 }, { at: at(-0.65, 0, 0.35), size: [0.07, 0.7, 0.07], hue: 0x3a2018 }, { at: at(0.65, 0, 0.35), size: [0.07, 0.7, 0.07], hue: 0x3a2018 },
        // (his foot, out at the side of the table where one can see it)
        { at: at(0.86, -0.35, 0.05 + foot), size: [0.12, 0.09, 0.27], hue: 0xe8e2d2 },
        ...Array.from({ length: cards }, (_, i) => ({ at: at(-0.24 + i * 0.22, 0.24, 0.752), size: [0.16, 0.008, 0.23] as const, hue: 0xf4efe2 })),
        ...Array.from({ length: cards }, (_, i) => ({ at: at(-0.24 + i * 0.22, -0.24, 0.752), size: [0.16, 0.008, 0.23] as const, hue: 0x9c2b22 })),
        ...(this.last < 0.5 ? [{ at: at(0, 0, 0.77), size: [0.7, 0.01, 0.4] as const, hue: 0x9c2b22 }] : []),
      ], light: 0.8,
    });
  }
  wise(): Wise { return { press: this.still && this.t > this.stops + 0.35 }; }
}
export default { kind: 'tell', make: (d, rng): G => new Tell(d, rng), faults: (d) => [...(d.hands?.length >= 2 ? [] : ['two hands or more']), ...(d.open >= 0.8 ? [] : ['nobody can press in less than 0.8 s'])] } satisfies GameKind<Data>;

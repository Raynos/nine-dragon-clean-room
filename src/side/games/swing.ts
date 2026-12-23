// Somebody old swings at men who are not afraid of him, and each time one of them has to fall, and nobody may see why. Behind him
// there is a row of barrels; along it lie the things that will do it. He taps twice, and then he swings: that second is all there is.
import { at, face, off, show, wall, type GameKind, type Show, type Wise, type World, Game } from '../game';
import { guess } from '../guesses';
import type { Ask } from '../../play/ask';

interface Data { who: { id: string; dress: string }; /** one for each swing: where the thing is along the barrels (m), what it is, how many it takes, and whether he taps first */ swings: readonly { x: number; thing: 'tile' | 'hook' | 'rope'; men: number; taps: boolean; cue?: string }[]; dress: string; say?: string; /** how long the second is (s) */ open: number; /** half the length of the row of barrels (m); left out: 7 */ row?: number; /** they come through a narrow way, so many side by side; left out: in one wide row */ abreast?: number }
const COME = guess('swing').comes, TAP = guess('swing').tap, FRONT = -3.4;
class Swing extends Game {
  private n = 0; private t = 0; private hit = -1; private missed = -1; private fallen = 0; private readonly ask: Ask;
  constructor(private readonly d: Data) { super(); this.ask = { button: 'interact', ...(d.say && { say: d.say }) }; this.start = at(0, 2.2); this.pace = 4; this.view = { from: at(0, 8.6, 5.2), to: at(0, -2.5, 0.7) }; const r = d.row ?? 7; this.solids.push(wall(0, 0.6, r, 0.45, 1.15), wall(-r - 0.4, 2.5, 0.3, 2.4, 1.1), wall(r + 0.4, 2.5, 0.3, 2.4, 1.1), wall(0, 4.6, r + 0.6, 0.3, 0.7)); }
  /** who is down lies where he fell */ private readonly down: { id: string; at: ReturnType<typeof at>; facing: number }[] = [];
  /** where the one stands who is so many places from the front */
  private waits(i: number) { const n = this.d.abreast; return n ? at(((i % n) - (n - 1) / 2) * 1.3, -10 - Math.floor(i / n) * 1.4) : at(-3 + i * 1.5, -10); }
  private comes(i: number, come: number) { const { x } = this.now; if (!this.d.abreast) return at(x * (1 - come * 0.75) + i * 0.8, -9 + come * (5.2 - this.n * 0.7)); const a = this.waits(i); return at(a.x + (x * 0.25 + i * 0.8 - a.x) * come, a.z + (-3.8 - this.n * 0.7 - a.z) * come); }
  private get now() { return this.d.swings[Math.min(this.n, this.d.swings.length - 1)]; }
  /** when he swings */
  private get strike(): number { return COME + (this.now.taps ? TAP * 3 : 0); }
  private get second(): boolean { return this.hit < 0 && this.missed < 0 && this.t >= this.strike && this.t <= this.strike + this.d.open; }
  private place() { return at(this.now.x, 1.7); }
  tick(w: World): void {
    if (this.over) return;
    const was = this.t, on = (s: number): boolean => was < s && this.t >= s; this.t += w.dt;
    if (this.hit >= 0) {
      if (this.t < this.hit + 2) return;
      for (let i = 0; i < this.now.men; i++) { const p = this.comes(i, 1); this.down.push({ id: `man ${this.fallen + i}`, at: p, facing: face(p, at(0, -1.5)) }); }
      this.fallen += this.now.men; if (this.now.cue) w.cue(this.now.cue);
      if (++this.n === this.d.swings.length) { this.over = true; return; }
      this.t = 0; this.hit = -1; return;
    }
    if (this.missed >= 0) { if (this.t > this.missed + 1.6) { this.missed = -1; this.t = 0.8; } return; }
    if (this.now.taps) for (const k of [0, 1]) if (on(COME + TAP * k)) w.sound('stick', at(0, -1.5));
    if (on(this.strike)) w.sound('swing', at(0, -1.5));
    if (off(w.him, this.place()) < 1.3) { this.light(this.ask); if (this.heard(w) === 'done') { this.dark(); if (this.second) { this.hit = this.t; w.sound(this.now.thing === 'rope' ? 'flap' : 'thud', at(this.now.x, FRONT)); return; } this.miss(w); return; } } else this.dark();
    if (this.t > this.strike + this.d.open) this.miss(w);
  }
  /** (the blow lands on his arm, and he does not sit down) */
  private miss(w: World): void { this.tries++; this.missed = this.t; this.dark(); w.sound('slap', at(0, -1.5)); }
  show(): Show {
    const { d } = this, s = this.now, come = Math.min(1, this.t / COME), left = d.swings.slice(this.n).reduce((n, x) => n + x.men, 0), down = this.hit >= 0 ? Math.min(1, (this.t - this.hit) / 0.35) : 0, swing = Math.max(0, 1 - Math.abs(this.t - this.strike - 0.25) / 0.35), tap = s.taps && this.t > COME && this.t < COME + TAP * 2 ? Math.abs(Math.sin((this.t - COME) / TAP * Math.PI)) * 0.25 : 0;
    const men: Show['men'] = [{ id: d.who.id, at: at(0, -1.5), facing: Math.PI, dress: d.who.dress, stance: 'ready' }];
    for (let i = 0; i < left; i++) { const mine = i < s.men && !this.over, p = mine ? this.comes(i, come) : this.waits(i); men.push({ id: `man ${this.fallen + i}`, at: p, facing: face(p, at(0, -1.5)), dress: d.dress, ahead: mine && come < 1 ? 1.5 : 0, lie: mine ? down : 0 }); }
    for (const m of this.down) men.push({ ...m, dress: d.dress, lie: 1 });
    const p = this.place(), hue = this.second ? 0xffb03b : 0xb9ad94;
    return show({
      men,
      things: [...this.solids.map((b) => ({ at: { x: b.x, y: b.y, z: b.z }, size: [b.hx * 2, b.hy * 2, b.hz * 2] as const, hue: 0x6a5640 })), { at: at(p.x, 1.1, s.thing === 'rope' ? 2 : 1.25), size: s.thing === 'tile' ? [0.5, 0.2, 0.35] : s.thing === 'hook' ? [0.18, 0.18, 0.4] : [0.06, 1.9, 0.06], hue, glow: this.second }, ...(s.thing === 'rope' ? [{ at: at(p.x * 0.25, FRONT - 0.4 - this.n * 0.7, down ? 0.4 : 3), size: [4, 0.08, 2.4] as const, hue: 0xb03a2a }] : [])],
      // (his stick)
      lines: [{ from: at(0.25, -1.7, 1.1), to: at(0.25 - swing * 0.9, -2.6 - swing * 0.4, 0.9 + swing * 0.9 + tap), hue: 0x5b3226, thick: 0.05 }], mark: this.over ? null : at(p.x, 1.9), light: 0.8,
    });
  }
  wise(him: { x: number; y: number; z: number }): Wise { return this.hit >= 0 ? {} : off(him, this.place()) > 0.9 ? { to: at(this.now.x, 2) } : { press: this.second && this.t > this.strike + 0.25 }; }
}
export default { kind: 'swing', make: (d) => new Swing(d), faults: (d) => [...(d.open >= 0.8 ? [] : ['nobody can press in less than 0.8 s']), ...d.swings.filter((s) => Math.abs(s.x) > (d.row ?? 7) - 1).map(() => 'a thing lies past the end of the barrels')] } satisfies GameKind<Data>;

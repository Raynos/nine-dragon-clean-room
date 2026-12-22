// One catch. He hangs by one arm in the dark, swinging a little. A rope goes slack above him, and somebody comes down past. Take
// hold as they pass, and then do not let go.
import { at, show, USE, type GameKind, type Show, type Wise, type World, Game } from '../game';
import { guess } from '../guesses';
import type { Ask } from '../../play/ask';

interface Data { who: { id: string; dress: string }; /** the wait before the rope goes, from this to that (s) */ wait: readonly [number, number]; /** how far above him it begins (m) */ high: number; /** the part of the way down in which a hand can reach (m, up and down) */ reach: number; /** how long to hold on (s) */ hold: number; cues: { slack: string; caught: string } }
const HERE = 9, SLOW = guess('catch').slow;
class Catch extends Game {
  private t = 0; private wait: number; private fall = 0; private v = 0; private state: 'hang' | 'fall' | 'held' = 'hang'; private begun = false; private readonly grip: Ask;
  constructor(private readonly d: Data, private readonly wind: () => number) { super(); this.start = at(0, 0, HERE); this.pinned = this.start; this.view = { from: at(3.4, 5.6, HERE + 1), to: at(0.3, -0.6, HERE + 2.2) }; this.wait = wind(); this.grip = { button: 'interact', how: 'hold', secs: d.hold }; }
  private get above(): number { return this.d.high - this.fall; }
  tick(w: World): void {
    if (this.over) return;
    this.t += w.dt;
    if (!this.begun) { this.begun = true; w.sound('wind', undefined, 0.6); }
    if (this.state === 'hang') { if (this.t < this.wait) return; this.state = 'fall'; this.t = 0; w.cue(this.d.cues.slack); w.sound('snap', at(1, -0.6, HERE + this.d.high)); return; }
    if (this.state === 'fall') {
      // (the last metres go slowly: this is what he came for)
      this.slow = this.above < 6 ? SLOW : 1; const dt = w.dt / this.slow;
      this.v += 9.8 * dt; this.fall += this.v * dt;
      this.light(USE);
      if (this.heard(w) === 'done') { this.dark(); if (Math.abs(this.above) <= this.d.reach) { this.state = 'held'; this.slow = 1; this.t = 0; w.sound('slap'); this.light(this.grip).tick({ held: () => false, hit: () => false }); return; } }
      if (this.above < -this.d.reach - 1) this.again(w);
      return;
    }
    // (the hand that took hold is the hand that holds: he need not press again)
    // both of them on one arm: whoever lets go, drops him
    const a = this.light(this.grip), held = w.hands.held('interact');
    if (this.heard(w) === 'done') { this.over = true; this.dark(); w.cue(this.d.cues.caught); return; }
    if (!held && this.t > 1.1 && a.share <= 0) this.again(w);
  }
  /** (it was only the first strand: he hangs above again) */
  private again(w: World): void { this.tries++; this.state = 'hang'; this.t = 0; this.fall = this.v = 0; this.slow = 1; this.wait = this.wind(); this.dark(); w.sound('gasp'); }
  show(): Show {
    const y = this.state === 'held' || this.over ? -1.35 : this.above, x = this.state === 'held' ? 0.15 : 0.75, near = this.state === 'fall' && Math.abs(this.above) <= this.d.reach;
    return show({
      men: [{ id: this.d.who.id, at: at(x, -0.75, HERE + y), facing: 0, dress: this.d.who.dress, stance: this.state === 'hang' ? 'climb' : 'hands_up' }],
      lines: [{ from: at(0.1, -0.2, HERE + 1.9), to: at(0.4, -0.9, HERE + 12), hue: 0x8a8a84, thick: 0.03 }, ...(this.state === 'hang' ? [{ from: at(x, -0.75, HERE + y + 1.4), to: at(x, -0.9, HERE + y + 12), hue: 0xb9a070, thick: 0.05 }] : [])],
      things: [{ at: at(0, -2.2, 12), size: [16, 40, 1.4], hue: 0x3a4148 }, ...(near ? [{ at: at(x, -0.75, HERE + y + 1.9), size: [0.22, 0.22, 0.22] as const, hue: 0xffb03b, glow: true }] : [])], light: 0.45,
    });
  }
  wise(): Wise { return { press: this.state === 'held' || (this.state === 'fall' && Math.abs(this.above) < this.d.reach * 0.5) }; }
}
export default { kind: 'catch', make: (d, rng) => new Catch(d, () => rng.range(...d.wait)), faults(d) { const v = Math.sqrt(2 * 9.8 * d.high), secs = d.reach * 2 / v * SLOW; return secs >= 0.5 ? [] : [`he is in reach for ${secs.toFixed(2)} s, and half a second is the least`]; } } satisfies GameKind<Data>;

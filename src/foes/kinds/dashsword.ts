// The dash sword fences for money. One step to the side, one to the other, one straight in, and the cut is part of the third.
// You can count it. In the first two there is nobody where you strike; in the third he has all his weight on one foot, and
// anything at all that touches him then takes the cut out of his hand: there is time for it, if you were counting. Whoever
// was not, and swung at one or two, has shown him his blade: then he comes through on three whatever touches him.
import { angDiff } from '../../core/rng';
import { flat, pack, TOGETHER, way } from '../field';
import type { Blow, Foe } from '../foe';
import type { Act, Grip, Mind, OwnKind, Shown } from '../mind';

/** when each step starts, before the cut lands (s), and how long it takes */
const STEPS = [1.65, 1.15, 0.64] as const, LONG = 0.24;
/** among friends, from TOGETHER on: he doesn't come from where one of them stands, but so far round from him (rad), and takes so long for the way at the most (s) */
const ROUND = 1.3, WAY = 2.6;

class DashSword implements Mind {
  readonly look: Shown = { stance: 'drawn' };
  /** which step he is in: 0 to 2, or -1 */
  step = -1;
  private side = 1;
  /** somebody swung at nothing while he was on his way in: his point comes round from behind him and stays on them, so that it can be seen that he saw */
  private shown = false;
  private hears = false;
  private v = { x: 0, z: 0 };
  private walks = 0;
  constructor(private f: Foe, private b: Grip) { this.side = f.id % 2 ? 1 : -1; }
  private get through(): boolean { const { f } = this; return this.shown && this.step === 2 && f.st === 'attack' && !f.act?.tell.struck; }
  tick(): void {
    if (!this.hears) { this.hears = true; this.f.fight.on((e) => { if (e.type === 'swing' && (this.step === 0 || this.step === 1) && flat(this.f.pos, this.f.fight.hero.pos) < 6) this.shown = true; }, this.f); }
    if (this.f.st !== 'attack') { this.step = -1; this.shown = false; }
    this.look.as = this.shown ? 'seen' : undefined;
  }
  /** (a heavy one still stops him) */
  blow(b: Blow) { return this.through && !b.heavy ? { poise: 0, knock: 0 } : null; }
  fight(): boolean {
    const { f, b } = this, h = f.fight.hero.pos, w = way(h, f.pos);
    this.look.stance = 'drawn';
    b.face(h, 8);
    if (w.d > 4 && this.round(w)) return true;
    if (w.d > 4 && b.ask('steps')) return true;
    if (w.d < 2 && b.ask('flick')) return true;
    if (w.d < 5.5) { if (!b.step(w.x, w.z, 4.2)) b.step(w.z * this.side, -w.x * this.side, 4.2); } else if (w.d > 8.5) b.go(f.fight.heroGround, f.kind.speed); else b.step(w.z * this.side, -w.x * this.side, 1.5);
    return true;
  }
  /** he is still on his way round you, to the side where nobody stands */
  private round(w: { x: number; z: number; d: number }): boolean {
    const { f, b } = this, h = f.fight.hero.pos; if (f.level < TOGETHER || w.d > 9 || this.walks > WAY) return false;
    const mate = pack(f).sort((x, y) => flat(x.pos, h) - flat(y.pos, h))[0]; if (!mate) return false;
    const m = way(h, mate.pos), off = angDiff(Math.atan2(m.x, m.z), Math.atan2(w.x, w.z)), s = off === 0 ? this.side : Math.sign(off); if (Math.abs(off) > ROUND) return false;
    this.walks += 1 / 60; return b.step(w.z * s, -w.x * s, 4.2);
  }
  during(act: Act, left: number): void {
    this.walks = 0;
    if (act.a.id !== 'steps') return;
    const { f, b } = this, h = f.fight.hero.pos, n: -1 | 0 | 1 | 2 = left > STEPS[0] ? -1 : left > STEPS[1] ? 0 : left > STEPS[2] ? 1 : 2;
    if (n < 0) return;
    if (n !== this.step) {
      this.step = n;
      if (n === 0) this.side = -this.side;
      // two thirds of the way and off to one side, one third and off to the other, and there
      const w = way(h, f.pos), r = n === 2 ? 1.5 : 1.5 + (w.d - 1.5) * (n === 0 ? 0.66 : 0.5), s = n === 2 ? 0 : (n === 0 ? 1.7 : -3) * this.side;
      const to = { x: h.x + w.x * r + w.z * s, z: h.z + w.z * r - w.x * s };
      this.v = { x: (to.x - f.pos.x) / LONG, z: (to.z - f.pos.z) / LONG };
      const l = Math.hypot(this.v.x, this.v.z);
      if (l > 17) { this.v.x *= 17 / l; this.v.z *= 17 / l; }
    }
    const on = STEPS[this.step as 0 | 1 | 2] - left < LONG && !(n === 2 && flat(f.pos, h) < 1.3);
    this.look.stance = on ? 'step' : 'drawn';
    b.shove(on ? this.v.x : 0, on ? this.v.z : 0);
  }
  slips(): boolean | undefined {
    if (this.f.st !== 'attack' || this.f.act?.a.id !== 'steps' || this.f.act.tell.struck || this.step === 2) return undefined;
    this.f.fight.emit({ type: 'slipped', foe: this.f });
    return true;
  }
  struck(): void {
    const { f, b } = this;
    if (this.step !== 2 || f.st !== 'attack' || f.act?.tell.struck || this.shown) return;
    this.step = -1;
    b.drop(); b.shove(0, 0);
    f.crack(2.2);
  }
}

export const kind: OwnKind = {
  id: 'dashsword', family: 'hired', name: 'Dash sword', zh: '快劍', levels: [5, 20], outline: 'Down on a bent front leg with the back one far behind, sword drawn right back past the hip, the empty scabbard out the other way.',
  asks: 'Count: left, right, in. Hit him on three and he never lands it. Swing before three and he comes through.',
  hp: 0.8, speed: 5.4, keep: 7, poise: 2, radius: 0.36, height: 1.76,
  attacks: [
    { id: 'steps', name: 'Three steps', strike: 'arc', from: [3.6, 9.5], wind: 1.9, lock: 0.2, recover: 1.15, cd: 2.2, mul: 1.5, reach: 2.1, arc: 90, knock: 5 },
    { id: 'flick', name: 'Get back', strike: 'arc', from: [0, 2.3], wind: 0.7, recover: 0.7, cd: 2.6, mul: 0.6, reach: 1.9, arc: 70, knock: 4 },
  ],
  mind: (f, b) => new DashSword(f, b),
};

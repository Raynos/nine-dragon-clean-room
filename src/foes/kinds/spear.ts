// The spear has worked warehouse doors for twenty years. He wants you three or four metres off, where he can reach you and
// you cannot reach him, and he gives ground at the pace you take it. The point is no use to him once you are past it: then
// he has only the shaft, to put you back where he wants you. Two of them stand a quarter turn apart round you.
import { angDiff, TAU } from '../../core/rng';
import { pack, way } from '../field';
import type { Foe } from '../foe';
import type { Blow } from '../foe';
import type { Act, Grip, Mind, OwnKind, Shown } from '../mind';

const HOLD = 3.7, PAST = 1.75;

class Spear implements Mind {
  readonly look: Shown = { stance: 'level' };
  swivel = 5;
  constructor(private f: Foe, private b: Grip) {}
  fight(): boolean {
    const { f, b } = this, h = f.fight.hero.pos, w = way(h, f.pos);
    b.face(h, 7);
    this.look.stance = w.d < PAST + 0.3 ? 'short' : 'level';
    if (w.d < PAST + 0.2 && b.ask('shaft')) return true;
    if (w.d > 2.1 && b.ask('thrust')) return true;
    // the other one's side is his: a quarter turn from it
    const mate = pack(f, 'spear')[0];
    if (mate && w.d < 6.5) {
      const mine = Math.atan2(w.x, w.z), m = way(h, mate.pos), off = angDiff(Math.atan2(m.x, m.z), mine), s = off === 0 ? (f.id > mate.id ? 1 : -1) : Math.sign(off);
      if (Math.abs(off) < TAU / 4 - 0.15) { const back = w.d < HOLD ? 0.5 : 0; if (b.step(w.z * s + w.x * back, -w.x * s + w.z * back, 3.4)) return true; }
    }
    if (w.d < HOLD - 0.5) { if (!b.step(w.x, w.z, 3.1)) b.step(w.z, -w.x, 3.1); }
    else if (w.d > HOLD + 0.6) b.go(f.fight.heroGround, f.kind.speed);
    else b.step(w.z, -w.x, 0.9);
    return true;
  }
  /** he aims on the way back: until the thrust is fixed he keeps the length of it between you */
  during(act: Act): void {
    this.look.stance = act.a.id === 'shaft' ? 'short' : 'level';
    if (act.a.id !== 'thrust') return;
    const w = way(this.f.fight.hero.pos, this.f.pos);
    if (!act.tell.locked && w.d < HOLD - 0.4) this.b.step(w.x, w.z, 3.4);
  }
  /** past the point he has both hands full of wood and nothing in the way: every cut counts half as much again */
  blow(b: Blow) { return way(this.f.fight.hero.pos, this.f.pos).d < PAST ? { amount: b.amount * 1.5, poise: b.poise * 2 } : null; }
}

export const kind: OwnKind = {
  id: 'spear', family: 'hired', name: 'Spear', zh: '長槍', levels: [5, 20], outline: 'Side on, and a shaft half as long again as he is tall, level at your chest.',
  asks: 'His point owns three to four metres. Let a thrust go past, then get inside it and stay there.',
  hp: 0.95, speed: 5, keep: 3.7, poise: 2.5, radius: 0.38, height: 1.78,
  attacks: [
    { id: 'thrust', name: 'Thrust', strike: 'arc', from: [1.9, 4.6], wind: 0.8, recover: 0.85, cd: 1.3, mul: 1.1, reach: 4, arc: 22, inside: 1.7, lunge: 0.5, knock: 4 },
    { id: 'shaft', name: 'Shaft', strike: 'arc', from: [0, 2], wind: 0.8, recover: 0.8, cd: 2.4, mul: 0.45, reach: 1.8, arc: 120, knock: 11 },
  ],
  mind: (f, b) => new Spear(f, b),
};

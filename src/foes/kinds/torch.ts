// The torch man cuts rail for a living. His flame reaches four metres and lasts two seconds, and he brings it round after
// you, but the hose is stiff and he turns like a crane. Everything it burns is in the bottle on his back. Open that from
// behind and he is a man in a leather apron with nothing in his hands.
import { angDiff } from '../../core/rng';
import { way } from '../field';
import type { Blow, Foe } from '../foe';
import { quits, type Act, type Grip, type Mind, type OwnKind, type Shown } from '../mind';

const BURN = 2.2, TURN = 0.95;

class Torch implements Mind {
  readonly look: Shown = { stance: 'torch', spent: false, k: 0 };
  swivel = 2;
  /** what the bottle on his back can still take, in plain cuts from behind */
  bottle = 2;
  constructor(private f: Foe, private b: Grip) {}
  tick(): void { if (this.f.st !== 'attack') this.look.k = 0; }
  fight(): boolean {
    const { f, b, look } = this, h = f.fight.hero.pos, w = way(h, f.pos);
    if (look.spent) {
      // no gas: he shoves you off, and when that does not help he has had enough
      look.stance = 'bare'; b.face(h, 5);
      if (f.hp < f.maxHp * 0.35) { look.stance = 'hands_up'; quits(f); return true; }
      if (w.d < 2 && b.ask('shove')) return true;
      if (w.d < 5) b.step(w.x, w.z, 3.4);
      return true;
    }
    look.stance = 'torch';
    b.face(h, 1.5);
    if (w.d < 4.2 && Math.abs(angDiff(f.facing, Math.atan2(-w.x, -w.z))) < 0.35 && b.ask('flame')) return true;
    if (w.d > 2.8) b.go(f.fight.heroGround, f.kind.speed);
    return true;
  }
  strike(act: Act): boolean {
    const { f, b, look } = this, { a, tell } = act;
    if (a.id !== 'flame') return false;
    b.face(f.fight.hero.pos, TURN);
    tell.yaw = f.facing; tell.at = { ...f.pos };
    look.k = 1; act.dashed = act.t;
    b.sweep(a, tell, f.pos, a.reach);
    if (act.t > BURN) { act.over = true; look.k = 0; }
    return true;
  }
  blow(b: Blow) { return !this.look.spent && Math.abs(angDiff(this.f.facing, Math.atan2(b.dx, b.dz))) < 1 && !b.bolt ? this.opened(b) : null; }
  /** (a bolt goes past the bottle: it is steel) */
  private opened(b: Blow): null {
    this.bottle -= b.heavy ? 2 : 1;
    if (this.bottle > 0) return null;
    const { f } = this;
    this.look.spent = true; this.look.k = 0;
    this.b.drop();
    f.fight.emit({ type: 'sever', foe: f, at: f.chest });
    f.crack(2.6);
    return null;
  }
  out(): void { this.look.stance = 'hands_up'; this.b.face(this.f.fight.hero.pos, 4); }
}

export const kind: OwnKind = {
  id: 'torch', family: 'works', name: 'Torch man', zh: '燒焊佬', levels: [7, 12], outline: 'A welder\'s mask like a bucket, a tall bottle on his back above his head, a long lance held low in both hands.',
  asks: 'He turns slowly. Run round him while it burns and cut the bottle on his back.',
  hp: 1.15, speed: 3.2, keep: 3, poise: 3.5, radius: 0.46, height: 1.82,
  attacks: [
    { id: 'flame', name: 'Cutting flame', strike: 'arc', from: [0, 4.4], wind: 0.95, recover: 1.1, cd: 2.2, mul: 0.42, reach: 4.2, arc: 44, element: 'heat', knock: 2 },
    { id: 'shove', name: 'Shoves you off', strike: 'arc', from: [0, 2], wind: 0.7, recover: 0.9, cd: 2, mul: 0.4, reach: 1.7, arc: 90, knock: 9 },
  ],
  mind: (f, b) => new Torch(f, b),
};

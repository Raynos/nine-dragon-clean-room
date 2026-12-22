// The cleaver: a cook's knife and no manners. He takes no turns and never circles. He walks straight at you and chops, and
// each chop is a step: back off and he keeps coming. The third goes in with all of him and the blade sticks where it lands.
import { flat, way } from '../field';
import type { Blow, Foe } from '../foe';
import type { Act, Grip, Mind, OwnKind, Shown } from '../mind';

class Cleaver implements Mind {
  readonly look: Shown = { stance: 'low' };
  /** he hardly turns while he chops: walk round him */
  swivel = 2.2;
  constructor(private f: Foe, private b: Grip) {}
  fight(): boolean {
    const { f, b } = this, h = f.fight.heroGround, d = flat(f.pos, h), hot = f.hp < f.maxHp * 0.4;
    f.soft = 1; this.look.spent = false; this.look.hot = hot ? 1 : 0;
    b.face(f.fight.hero.pos, 6);
    b.ask('chop');
    if (d > 1.5) b.go(h, f.kind.speed * (hot ? 1.25 : d > 5 ? 1 : 0.62));
    return true;
  }
  during(act: Act, left: number): void {
    // between two chops he walks, and that is the trouble with him
    if (left > 0.16 && act.a.chained) { const w = way(this.f.pos, this.f.fight.hero.pos); if (w.d > 1.4) this.b.step(Math.sin(this.f.facing), Math.cos(this.f.facing), 2.6); }
  }
  strike(act: Act): boolean {
    if (act.a.id === 'bury' && act.t > 0.05 && !act.hit) { this.f.soft = 1.35; this.look.spent = true; }
    return false;
  }
  blow(b: Blow) { return b.heavy ? null : { knock: b.knock * 0.2 }; }
}

export const kind: OwnKind = {
  id: 'cleaver', family: 'gang', name: 'Cleaver', zh: '刀手', levels: [1, 15], outline: 'Bare arms and a long apron, a square blade hanging low from a heavy fist, head pushed forward.',
  asks: 'Backing off feeds him. Step to the side, and cut while his blade is stuck.',
  hp: 0.95, speed: 4.4, keep: 1.6, poise: 4, radius: 0.42, height: 1.74,
  attacks: [
    { id: 'chop', name: 'Chop', strike: 'arc', from: [0, 2.6], wind: 0.85, recover: 0.12, cd: 1.6, mul: 1, reach: 2.1, arc: 64, lunge: 1.1, knock: 3, then: 'again' },
    { id: 'again', name: 'And again', strike: 'arc', from: [0, 9], wind: 0.62, recover: 0.12, cd: 1.6, mul: 1, reach: 2.1, arc: 64, lunge: 1.1, knock: 3, chained: true, then: 'bury' },
    { id: 'bury', name: 'Buries it', strike: 'arc', from: [0, 9], wind: 0.9, recover: 1.6, cd: 2, mul: 1.7, reach: 2.3, arc: 44, lunge: 1.3, knock: 7, heavy: true, chained: true },
  ],
  mind: (f, b) => new Cleaver(f, b),
};

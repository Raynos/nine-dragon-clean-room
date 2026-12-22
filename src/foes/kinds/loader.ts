// The loader moves containers. It is as slow as it looks and nothing you do in front of it matters. What it hits stays hit,
// its own side too. But the forks go into the floor, and until they come out it cannot turn, and its engine is at the back
// behind a grille you could put a blade through. It shows you that itself: whoever hammers at its front is swept off, and the
// sweep carries it half round, so that there is the engine in front of you, red hot and blowing off steam, while it drags
// itself about again.
import { angDiff, TAU } from '../../core/rng';
import { flat, way } from '../field';
import type { Blow, Foe } from '../foe';
import type { Act, Grip, Mind, OwnKind, Shown } from '../mind';

const TURN = 0.95, SPIN = 0.45, VENT = 2.3;
/** so many blows on the plate and it has had enough of you there */
const KNOCKS = 3;

class Loader implements Mind {
  readonly look: Shown = { stance: 'walk', spent: false };
  readonly dogged = true;
  swivel = 0;
  private knocks = 0;
  /** blowing off steam, with its back to you, for so long yet (s) */
  private vent = 0;
  get winded(): boolean { return this.vent > 0; }
  constructor(private f: Foe, private b: Grip) {}
  /** how hot the engine is, 0 to 1: always warm, and up with everything it does */
  tick(): void {
    const { f, look } = this, open = this.vent > 0 || look.stance === 'stuck', to = open ? 1 : f.act ? 0.6 : 0.3;
    this.vent -= 1 / 60;
    look.hot = (look.hot ?? 0.3) + (to - (look.hot ?? 0.3)) * (to > (look.hot ?? 0.3) ? 0.12 : 0.02);
  }
  fight(): boolean {
    const { f, b } = this, h = f.fight.heroGround, w = way(f.pos, h), off = Math.abs(angDiff(f.facing, Math.atan2(w.x, w.z)));
    if (this.vent > 0) { this.look.stance = 'vent'; this.look.spent = true; return true; }
    this.look.stance = 'walk'; this.look.spent = false;
    b.face(h, TURN);
    if (this.knocks >= KNOCKS) { b.rest('swing', 0); if (w.d < 3 && b.ask('swing')) return true; }
    if (off < 0.45 && b.ask('press')) return true;
    if (w.d < 2.8 && b.ask('swing')) return true;
    if (w.d > 2.2 && off < 0.7) b.go(h, f.kind.speed);
    return true;
  }
  aim(act: Act): boolean {
    const { f, b } = this;
    if (act.a.id !== 'press') return false;
    b.face(f.fight.heroGround, TURN);
    act.tell.yaw = f.facing; act.tell.at = { ...f.pos };
    const d = Math.min(3.2, Math.max(1.8, flat(f.pos, f.fight.heroGround)));
    act.tell.spot = { x: f.pos.x + Math.sin(f.facing) * d, y: f.pos.y, z: f.pos.z + Math.cos(f.facing) * d };
    return true;
  }
  during(act: Act): void { this.look.stance = act.a.id === 'press' ? 'raise' : 'walk'; }
  strike(act: Act): boolean {
    const { f, b } = this, { a, tell } = act;
    if (a.id === 'swing') return this.sweepRound(act);
    if (a.id !== 'press') return false;
    b.sweep(a, tell, tell.spot!, a.reach);
    for (const o of [...f.fight.foes]) {
      const w = way(tell.spot!, o.pos);
      if (o !== f && o.open && w.d < a.reach && Math.abs(o.pos.y - f.pos.y) < 1.5) o.hit({ amount: Math.round(f.maxHp * 0.12), poise: 9, knock: 8, heavy: true, dx: w.x, dz: w.z });
    }
    f.fight.emit({ type: 'clang' });
    this.look.stance = 'stuck'; this.look.spent = true;
    act.over = true;
    return true;
  }
  /** round it goes with both forks out, and it cannot stop where it began: it ends with its back to you */
  private sweepRound(act: Act): boolean {
    const { f, b } = this, w = way(f.fight.hero.pos, f.pos);
    this.knocks = 0;
    if (!act.hit && act.t < 0.12) act.hit = b.sweep(act.a, act.tell, f.pos, act.a.reach);
    b.face({ x: f.pos.x + w.x * 9, y: f.pos.y, z: f.pos.z + w.z * 9 }, TAU / 2 / SPIN);
    act.dashed = act.t;
    if (act.t < SPIN) return true;
    act.over = true;
    this.vent = VENT + act.a.recover; this.look.stance = 'vent'; this.look.spent = true;
    f.fight.emit({ type: 'clang' });
    return true;
  }
  blow(b: Blow) {
    const { f } = this, side = Math.abs(angDiff(f.facing, Math.atan2(-b.dx, -b.dz)));
    if (b.drop) return { amount: b.amount * 1.3, knock: 0 };
    if (side < TAU * 0.3) { this.knocks++; f.fight.emit({ type: 'clang' }); return { amount: b.amount * 0.12, poise: b.poise * 0.2, knock: 0, blocked: true }; }
    return { amount: b.amount * 1.25, knock: 0 };
  }
}

export const kind: OwnKind = {
  id: 'loader', family: 'machine', name: 'Loader', zh: '裝卸機', levels: [10, 20], strong: true, outline: 'Three metres tall and as wide as a door, two forks for arms, short thick legs, an exhaust over the shoulder.',
  asks: 'Its front is plate; the engine is at the back. Get round while its forks are stuck, or let it sweep: that leaves its back to you.',
  hp: 6.4, speed: 2.2, keep: 1.5, poise: 14, radius: 0.95, height: 2.7, heavy: true, elite: true,
  attacks: [
    { id: 'press', name: 'Forks down', strike: 'ring', ground: true, from: [0, 4], wind: 1.5, lock: 0.5, recover: 2.1, cd: 1.6, mul: 2.2, reach: 1.7, knock: 13, heavy: true },
    { id: 'swing', name: 'Clears its side', strike: 'arc', from: [0, 3], wind: 1.2, recover: 0.2, cd: 6, mul: 1.2, reach: 2.7, arc: 300, knock: 13, heavy: true },
  ],
  mind: (f, b) => new Loader(f, b),
};

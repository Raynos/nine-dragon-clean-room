// The hound is faster than you and it does not lose you: out of its sight it runs where you ran. But it is ninety kilos on
// four hard feet. It cannot turn short and it cannot stop. All its armour is in front, and it has nothing along its sides.
import type { Vec } from '../../core/hook';
import { angDiff } from '../../core/rng';
import { flat, way } from '../field';
import type { Blow, Foe } from '../foe';
import type { Act, Grip, Mind, OwnKind, Shown } from '../mind';

const TURN = 2.3, DT = 1 / 60;

class Hound implements Mind {
  readonly look: Shown = { stance: 'run' };
  readonly dogged = true;
  swivel = 3;
  /** where you went, a point each half metre */
  private trail: Vec[] = [];
  private away = 0;
  constructor(private f: Foe, private b: Grip) {}
  tick(): void {
    const g = this.f.fight.heroGround, last = this.trail[this.trail.length - 1];
    if (this.f.awake && this.f.fight.hero.grounded && (!last || flat(last, g) > 0.5)) { this.trail.push({ ...g }); if (this.trail.length > 240) this.trail.shift(); }
    this.away -= DT;
  }
  fight(): boolean {
    const { f, b } = this, h = f.fight.heroGround, w = way(f.pos, h), open = f.nav.lineClear(f.pos, h);
    this.look.stance = 'run';
    if (open) {
      this.trail.length = 0;
      const off = Math.abs(angDiff(f.facing, Math.atan2(w.x, w.z)));
      if (this.away <= 0 && off < 0.3 && b.ask('leap')) return true;
      // too near to jump, or it has just jumped: on past you and round
      if (w.d < 2.6 && this.away <= 0) this.away = 0.7;
      return this.run(this.away > 0 ? { x: f.pos.x + Math.sin(f.facing) * 6, y: h.y, z: f.pos.z + Math.cos(f.facing) * 6 } : h);
    }
    // the trail: the oldest point it has not come to yet
    while (this.trail.length > 1 && flat(this.trail[0], f.pos) < 0.9) this.trail.shift();
    const to = this.trail[0] ?? h;
    if (f.nav.lineClear(f.pos, to)) return this.run(to);
    b.face(to, 6);
    b.go(to, f.kind.speed * 0.8);
    return true;
  }
  /** it goes where its nose points */
  private run(to: Vec): boolean {
    const { f, b } = this, off = Math.abs(angDiff(f.facing, Math.atan2(to.x - f.pos.x, to.z - f.pos.z)));
    b.face(to, TURN);
    if (!b.step(Math.sin(f.facing), Math.cos(f.facing), f.kind.speed * (off > 1 ? 0.55 : 1))) { b.face(to, 7); this.away = 0; this.look.stance = 'stand'; }
    return true;
  }
  during(_act: Act, left: number): void { this.look.stance = left > 0.12 ? 'crouch' : 'leap'; }
  strike(act: Act): boolean {
    // it lands and slides: that is when its side is towards you
    if (act.over || act.t < act.a.far! / act.a.speed!) return false;
    this.away = 0.5;
    return false;
  }
  blow(b: Blow) {
    const front = Math.abs(angDiff(this.f.facing, Math.atan2(-b.dx, -b.dz))) < 0.75 && !b.drop;
    if (front) this.f.fight.emit({ type: 'clang' });
    return front ? { amount: b.amount * 0.4, poise: b.poise * 0.5, knock: b.knock * 0.4 } : { amount: b.amount * 1.35, poise: b.poise * 2 };
  }
}

export const kind: OwnKind = {
  id: 'hound', family: 'machine', name: 'Hound', zh: '機犬', levels: [9, 20], outline: 'Low, on four legs that bend the wrong way, a thick wedge of a front and no head.',
  asks: 'You cannot outrun it. Let it jump, step aside, and cut its flank while it slides. It cannot climb.',
  hp: 1.15, speed: 8.4, keep: 1, poise: 2.5, radius: 0.5, height: 0.9,
  attacks: [{ id: 'leap', name: 'Leap', strike: 'dash', from: [2.6, 6.5], wind: 0.8, lock: 0.32, recover: 1.05, cd: 2.2, mul: 1.1, reach: 0.55, speed: 14, far: 10.5, knock: 9 }],
  mind: (f, b) => new Hound(f, b),
};

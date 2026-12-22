// The slinger throws roof bolts from a strap. They are small and there are three of them, and then he is off to another
// ledge, so that by the time you have climbed to where he was he is above you somewhere else. But a bolt that meets a blade
// goes back the way it came.
import { fieldOf, flat, way } from '../field';
import type { Foe } from '../foe';
import type { Act, Grip, Mind, OwnKind, Shown } from '../mind';
import { ledge, Ropes } from '../ropes';

class Slinger implements Mind {
  readonly look: Shown = { stance: 'sling' };
  readonly dogged = true;
  private readonly ropes: Ropes;
  private thrown = 0;
  get stays(): boolean { return this.ropes.busy || !!fieldOf(this.f.fight).perchOf(this.f); }
  constructor(private f: Foe, private b: Grip) { this.ropes = new Ropes(f, b, 6.5); }
  fight(): boolean {
    const { f, b, look } = this, h = f.fight.hero.pos, w = way(h, f.pos), here = ledge(f);
    if (this.ropes.busy) { look.stance = this.ropes.up ? 'climb' : 'run_low'; this.ropes.go(); return true; }
    look.stance = 'sling';
    b.face(h, 7);
    if (this.thrown > 0 || w.d < 3 || !here) {
      const next = fieldOf(f.fight).pick(f, (p) => (p === here || flat(p.at, h) < 5 ? null : -flat(p.foot, f.pos) - Math.abs(flat(p.at, h) - 12) * 0.5));
      this.thrown = 0;
      if (next) { this.ropes.to(next); return true; }
      // nowhere to go: he backs off, and keeps throwing
      if (w.d < 6) b.step(w.x, w.z, f.kind.speed * 0.7);
    }
    if (!b.ask('bolts') && w.d > 16 && !here) b.go(f.fight.heroGround, f.kind.speed);
    return true;
  }
  /** (then he stands there for a second to see where they went) */
  strike(act: Act): boolean {
    const { f } = this, { a, tell } = act;
    if (act.shots >= 3) { act.over = true; this.thrown++; return true; }
    if (act.t < act.shots * a.every!) return true;
    const from = { x: f.pos.x + Math.sin(f.facing) * 0.4, y: f.pos.y + 1.6, z: f.pos.z + Math.cos(f.facing) * 0.4 }, to = tell.to!, x = to.x - from.x, z = to.z - from.z, d = Math.hypot(x, z) || 1, g = 9;
    // each a little to the side of the last, in a low curve
    const off = (act.shots - 1) * 0.05 * (f.id % 2 ? 1 : -1), c = Math.cos(off), s = Math.sin(off), t = d / a.speed!, y = (to.y - from.y) / t + 0.5 * g * t, dx = (x * c + z * s) / t, dz = (z * c - x * s) / t, v = Math.hypot(dx, y, dz), dir = { x: dx / v, y: y / v, z: dz / v };
    act.shots++; tell.flying++;
    f.fight.shots.fire({ by: f, tell, p: from, d: dir, speed: v, far: Math.min(a.far!, d + 3), r: a.reach, gravity: g, onHero: () => { f.fight.fighter.hurt(tell, f.damageMul(a), dir, a.knock ?? 0, false); } });
    return true;
  }
  /** He stands on the very edge to throw: whatever hits him there, his own bolt sent back by a blade included, has him off it */
  struck(): void {
    const { f } = this, here = fieldOf(f.fight).perchOf(f);
    if (!here || this.ropes.busy || Math.abs(here.at.y - f.pos.y) > 1 || f.st === 'air') return;
    const out = way(here.at, here.foot);
    this.ropes.drop();
    // (out over the edge, whichever way the blow came: far enough to clear a ledge two metres deep)
    f.hurl(out.x * 7, out.z * 7, 3.6);
  }
  move(): boolean { return this.ropes.move(); }
  land(): void { this.ropes.fell(); }
}

export const kind: OwnKind = {
  id: 'slinger', family: 'cutoff', name: 'Slinger', zh: '彈叉手', levels: [8, 14], outline: 'Standing up straight on an edge, one arm high and a strap going round above the head, bag at the hip, short trousers.',
  asks: 'Do not climb after him. One hit and he is off his ledge, and a bolt you turn aside is a hit. Or cut him off on the ground between two ledges.',
  hp: 0.55, speed: 6.4, keep: 12, poise: 1, radius: 0.34, height: 1.7,
  attacks: [{ id: 'bolts', name: 'Three bolts', strike: 'shot', from: [3, 20], wind: 0.85, lock: 0.3, recover: 1.1, cd: 1.2, mul: 0.55, reach: 0.12, speed: 19, far: 24, shots: 3, every: 0.28, knock: 2 }],
  mind: (f, b) => new Slinger(f, b),
};

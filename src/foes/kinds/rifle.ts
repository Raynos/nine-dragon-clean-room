// The rifle fires stoppers, hard rubber, six in a row and swept across you. He never fires twice from one place: a burst,
// then he runs, bent low, to where he sees you from another side. Six bursts of cover are worth nothing against him.
import { angDiff } from '../../core/rng';
import { blocked, flat, way } from '../field';
import type { Foe } from '../foe';
import type { Vec } from '../../core/hook';
import type { Act, Grip, Mind, OwnKind, Shown } from '../mind';

const FAR = 11, SHIFT = 0.8;

class Rifle implements Mind {
  readonly look: Shown = { stance: 'rifle' };
  swivel = 4;
  private to: Vec | null = null;
  private since = 0;
  private fired = 0;
  /** the way he last fired from, seen from the hero */
  private from: number | null = null;
  constructor(private f: Foe, private b: Grip) {}
  private place(): Vec | null {
    const { f } = this, h = f.fight.heroGround, now = Math.atan2(f.pos.x - h.x, f.pos.z - h.z);
    let best: Vec | null = null, bs = -Infinity;
    for (let i = 0; i < 12; i++) for (const r of [FAR, 7.5]) {
      const a = now + ((i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI) / 6, p = f.nav.nearest({ x: h.x + Math.sin(a) * r, y: h.y, z: h.z + Math.cos(a) * r }, 1.5);
      if (!p || Math.abs(p.y - h.y) > 3 || !f.fight.clear({ ...p, y: p.y + 1.35 }, { ...h, y: h.y + 1.1 })) continue;
      const off = this.from === null ? 1 : Math.abs(angDiff(this.from, a));
      // (where he can be seen: nobody is shot at from out of the picture, so there he could only wait)
      const shown = Math.abs(angDiff(f.fight.look.yaw + Math.PI, a)) < f.fight.halfView * 0.9 ? 2.5 : 0;
      const s = shown + Math.min(off, 0.8) * 4 - flat(p, f.pos) * 0.18 + (r === FAR ? 0.6 : 0) - (blocked(f, p) ? 0.5 : 0);
      if (s > bs) { bs = s; best = p; }
    }
    return best;
  }
  fight(): boolean {
    const { f, b } = this, h = f.fight.hero.pos, w = way(h, f.pos), now = f.fight.time;
    if (w.d < 2 && b.ask('butt')) { b.face(h, 7); return true; }
    if (this.to) {
      // running low, eyes on where he is going
      this.look.stance = 'run_low';
      b.face(this.to, 9);
      if (flat(f.pos, this.to) < 0.7 || now - this.since > 4 || !b.go(this.to, f.kind.speed)) { this.to = null; this.since = now; }
      return true;
    }
    this.look.stance = 'rifle';
    b.face(h, 6);
    const again = this.from !== null && Math.abs(angDiff(this.from, Math.atan2(-w.x * -1, -w.z * -1))) < SHIFT * 0.5 && this.fired > 0;
    if (w.d < 4.5 || again || !f.fight.clear(f.chest, { x: h.x, y: h.y + 1.1, z: h.z })) {
      if (now - this.since > 0.35) { this.to = this.place(); this.since = now; this.fired = 0; }
      if (w.d < 4.5) b.step(w.x, w.z, 2.6);
      return true;
    }
    if (!blocked(f, h, 0.5)) b.ask('burst');
    else if (now - this.since > 0.6) { this.to = this.place(); this.since = now; }
    if (w.d > 16) b.go(f.fight.heroGround, f.kind.speed);
    return true;
  }
  strike(act: Act): boolean {
    if (act.a.id === 'burst' && !act.shots) { const w = way(this.f.fight.hero.pos, this.f.pos); this.from = Math.atan2(w.x, w.z); this.fired++; }
    return false;
  }
  /** struck, he goes: he does not stand and fight */
  struck(): void { this.to = null; this.since = -9; this.fired = 1; const w = way(this.f.fight.hero.pos, this.f.pos); this.from = Math.atan2(w.x, w.z); }
}

export const kind: OwnKind = {
  id: 'rifle', family: 'company', name: 'Rifle', zh: '步槍手', levels: [5, 20], outline: 'Helmet with a visor, a short gun up at the cheek with one elbow out, half crouched. Runs bent low.',
  asks: 'The burst sweeps across. Run the way it comes from, or put something solid between you, and catch him as he moves.',
  hp: 0.75, speed: 5.6, keep: FAR, poise: 2.5, radius: 0.38, height: 1.78,
  attacks: [
    { id: 'burst', name: 'Six stoppers', strike: 'shot', from: [3.5, 20], wind: 0.95, recover: 0.6, cd: 1.2, mul: 1, reach: 0.1, speed: 40, far: 26, shots: 6, every: 0.1, sweep: 30, knock: 3 },
    { id: 'butt', name: 'Rifle butt', strike: 'arc', from: [0, 2], wind: 0.65, recover: 0.8, cd: 2.6, mul: 0.6, reach: 1.7, arc: 80, knock: 7 },
  ],
  mind: (f, b) => new Rifle(f, b),
};

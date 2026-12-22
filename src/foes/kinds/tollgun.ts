// The toll gun: one barrel, one shell, home made. The shot fills the street in front of him and throws a man off his feet.
// Then he has nothing, breaks it open and stands there loading in plain sight, or behind a friend if he has one.
import { blocked, flat, isKind, pack, way } from '../field';
import type { Foe } from '../foe';
import type { Act, Grip, Mind, OwnKind, Shown } from '../mind';

const LOAD = 3.6;

class TollGun implements Mind {
  readonly look: Shown = { stance: 'gun', k: 0 };
  swivel = 3.4;
  private loading = 0;
  private side = 1;
  /** (he loads, for all to see) */
  get winded(): boolean { return this.loading > 0; }
  constructor(private f: Foe, private b: Grip) {}
  tick(): void {
    // his hands go on loading while his feet are busy, but not while he is knocked about
    if (this.loading > 0 && this.f.st === 'fight') this.loading -= 1 / 60;
    this.look.spent = this.loading > 0;
    this.look.k = this.loading > 0 ? 1 - this.loading / LOAD : 0;
    this.look.stance = this.loading > 0 ? 'load' : 'gun';
  }
  fight(): boolean {
    const { f, b } = this, h = f.fight.hero.pos, w = way(h, f.pos);
    b.face(h, 5);
    if (this.loading > 0) {
      if (w.d < 1.7 && b.ask('club')) return true;
      // behind the nearest friend, or just away, and slowly: he is looking at his hands
      const mate = pack(f).filter((o) => !isKind(o, 'tollgun')).sort((x, y) => flat(x.pos, f.pos) - flat(y.pos, f.pos))[0];
      if (mate && flat(mate.pos, f.pos) < 14) {
        const m = way(h, mate.pos), to = { x: mate.pos.x + m.x * 2.4, y: mate.pos.y, z: mate.pos.z + m.z * 2.4 };
        if (flat(to, f.pos) > 0.6) b.go(f.nav.nearest(to, 1.5) ?? to, 2.6);
      } else if (w.d < 9) { if (!b.step(w.x, w.z, 2.1)) this.edge(w); }
      return true;
    }
    const mate = blocked(f, h);
    if (mate) { if (!b.step(-w.z * this.side, w.x * this.side, 2.6)) this.side = -this.side; return true; }
    if (b.ask('toll')) return true;
    if (w.d > 9) b.go(f.fight.heroGround, f.kind.speed);
    else if (w.d < 4) { if (!b.step(w.x, w.z, 2.8)) this.edge(w); }
    return true;
  }
  private edge(w: { x: number; z: number }): void { if (!this.b.step(-w.z * this.side, w.x * this.side, 2.1)) this.side = -this.side; }
  strike(act: Act): boolean {
    if (act.a.id === 'toll' && act.shots === 0) this.loading = LOAD;
    return false;
  }
  /** struck while he loads: the shell is on the floor and he starts again */
  struck(): void { if (this.loading > 0) this.loading = Math.max(this.loading, LOAD * 0.8); }
}

export const kind: OwnKind = {
  id: 'tollgun', family: 'gang', name: 'Toll gun', zh: '收費佬', levels: [3, 15], outline: 'Long coat and a flat cap, a thick pipe of a gun at the hip, wide at the mouth. Bent over it when it is broken open.',
  asks: 'One shot, then he is empty. Slip the shot and get to him while he loads.',
  hp: 0.85, speed: 4, keep: 8, poise: 2, radius: 0.4, height: 1.76,
  attacks: [
    { id: 'toll', name: 'One shot', strike: 'shot', from: [1.2, 12], wind: 1.25, lock: 0.4, recover: 0.5, cd: 0.5, mul: 1.7, reach: 0.16, speed: 42, far: 13, shots: 7, every: 0, sweep: 22, knock: 11, heavy: true },
    { id: 'club', name: 'Gun butt', strike: 'arc', from: [0, 1.9], wind: 0.7, recover: 0.9, cd: 2.6, mul: 0.6, reach: 1.7, arc: 80, knock: 6 },
  ],
  mind: (f, b) => new TollGun(f, b),
};

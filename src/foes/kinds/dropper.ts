// The dropper hangs under a floor and waits. There is a shadow on the ground that has no business there, and it gets
// smaller. She comes down on it, cuts twice, and runs for her rope: she does not mean to be here when you have turned round.
import { fieldOf, flat, way } from '../field';
import type { Foe } from '../foe';
import type { Act, Grip, Mind, OwnKind, Shown } from '../mind';
import { ledge, Ropes } from '../ropes';

const CUTS = 2, UNDER = 6.5;

class Dropper implements Mind {
  readonly look: Shown = { stance: 'hang' };
  readonly dogged = true;
  private readonly ropes: Ropes;
  private cuts = 0;
  private still = 0;
  private waits = 0;
  get stays(): boolean { return this.ropes.busy; }
  constructor(private f: Foe, private b: Grip) { this.ropes = new Ropes(f, b, 6); }
  fight(): boolean {
    const { f, b, look } = this, h = f.fight.hero.pos, w = way(h, f.pos), field = fieldOf(f.fight);
    if (this.ropes.busy) { look.stance = this.ropes.up ? 'climb' : 'run_low'; this.ropes.go(); return true; }
    const here = ledge(f);
    if (here) {
      look.stance = 'hang';
      b.face(h, 4);
      this.cuts = 0;
      if (w.d < UNDER && b.ask('drop', { blind: true })) return true;
      // you keep away: along to a beam nearer to you, or if there is none, down and after you on foot
      if ((this.still += 1 / 60) > 3) { this.still = 0; const next = field.pick(f, (p) => (flat(p.at, h) < w.d - 2 ? -flat(p.at, h) : null)); if (next) this.ropes.to(next); else if (++this.waits >= 2) { this.waits = 0; this.ropes.down(here); } }
      return true;
    }
    look.stance = 'low';
    b.face(h, 9);
    if (this.cuts >= CUTS || f.fight.time - f.hurtAt < 0.4) {
      const next = field.pick(f, (p) => -flat(p.foot, f.pos) + flat(p.foot, h) * 0.6);
      if (next) { this.ropes.to(next); this.cuts = 0; return true; }
    }
    if (w.d < 2.4 && b.ask('stab')) return true;
    if (w.d > 1.4) b.go(f.fight.heroGround, f.kind.speed);
    return true;
  }
  during(act: Act, left: number): void { this.look.stance = act.a.id === 'drop' ? (left > 0.55 ? 'hang' : 'fall') : 'low'; }
  strike(act: Act): boolean { if (act.a.id === 'stab' && act.t <= 0) this.cuts++; if (act.a.id === 'drop') fieldOf(this.f.fight).leave(this.f); return false; }
  move(): boolean { return this.ropes.move(); }
  land(): void { this.ropes.fell(); }
}

export const kind: OwnKind = {
  id: 'dropper', family: 'cutoff', name: 'Dropper', zh: '樑上人', levels: [8, 14], outline: 'Folded up small under an edge with knees at the ears. On the ground: thin, bent low, a hooked knife in each hand, rope across the back.',
  asks: 'Look down: the shadow says where. Step off it, and hit her before she is back on her rope.',
  hp: 0.6, speed: 6.6, keep: 2, poise: 1.5, radius: 0.34, height: 1.66,
  attacks: [
    { id: 'drop', name: 'Comes down', strike: 'leap', from: [0, 9], wind: 1.05, recover: 0.75, cd: 2, mul: 1.6, reach: 1.5, knock: 6, heavy: true },
    { id: 'stab', name: 'Two quick ones', strike: 'arc', from: [0, 2.4], wind: 0.62, recover: 0.4, cd: 0.4, mul: 0.7, reach: 1.7, arc: 70, lunge: 0.6, knock: 2 },
  ],
  mind: (f, b) => new Dropper(f, b),
};

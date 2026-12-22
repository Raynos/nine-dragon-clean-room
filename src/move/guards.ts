// Many guards in one fight, and never too many at once (row P8): the opening's twenty come in as the ones before them fall.
import type { Fight } from '../combat/fight';
import type { Vec } from '../core/hook';
import { KINDS, type KindId } from '../foes/data';
import type { Foe } from '../foes/foe';
import { send } from '../foes/kinds';
import type { Nav } from '../foes/nav';
import { M } from '../metrics';
import { N } from './numbers';

export interface GuardPlan {
  /** who comes, in this order: the new city's kinds (src/foes/kinds) or the old game's */
  kinds: readonly string[];
  level: number;
  phone: boolean;
  nav?: Nav;
  /** where the next one comes in: the farthest of these from him that nobody stands on. Asked anew each time, for a deck moves */
  doors: () => readonly Vec[];
  /** each one as he comes in: his line, his rule for falls */
  each?: (f: Foe, n: number) => void;
}

export class Guards {
  readonly here: Foe[] = [];
  /** how many have come */
  came = 0;
  /** the most there were at once */
  most = 0;
  private wait = 0;
  constructor(readonly fight: Fight, readonly plan: GuardPlan) {}
  get cap(): number { return this.plan.phone ? N.guardsPhone : N.guardsAtOnce; }
  get alive(): number { return this.here.filter((f) => f.alive && !f.gone && !f.yielded).length; }
  get left(): number { return this.plan.kinds.length - this.came; }
  get done(): boolean { return this.left === 0 && this.alive === 0; }

  /** once a tick, after the fight's own */
  tick(): void {
    this.wait -= M.tick;
    // (nobody here has a den to go back to: who gave up comes again)
    if (!this.fight.fighter.down) for (const f of this.here) if (f.alive && !f.awake && !f.yielded) f.wake();
    const n = this.alive;
    this.most = Math.max(this.most, n);
    if (this.left === 0 || n >= this.cap || this.wait > 0 || this.fight.fighter.down) return;
    const p = this.door();
    if (!p) return;
    const h = this.fight.hero.pos, kind = this.plan.kinds[this.came], o = { nav: this.plan.nav, facing: Math.atan2(h.x - p.x, h.z - p.z) };
    const f = kind in KINDS ? this.fight.spawn(kind as KindId, this.plan.level, p, o) : send(this.fight, kind, this.plan.level, p, o);
    this.plan.each?.(f, this.came);
    f.wake();
    this.here.push(f); this.came++; this.most = Math.max(this.most, n + 1);
    // (the first ones stand there together; after that one at a time)
    this.wait = this.came < this.cap ? N.guardsApart / 4 : N.guardsApart;
  }
  private door(): Vec | null {
    const h = this.fight.hero.pos;
    let best: Vec | null = null, far = -1;
    for (const p of this.plan.doors()) {
      if (this.fight.foes.some((f) => f.alive && Math.hypot(f.pos.x - p.x, f.pos.z - p.z) < 1 && Math.abs(f.pos.y - p.y) < 2)) continue;
      const d = Math.hypot(p.x - h.x, p.y - h.y, p.z - h.z);
      if (d > far) { far = d; best = p; }
    }
    return best;
  }
}

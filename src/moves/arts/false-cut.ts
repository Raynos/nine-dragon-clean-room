// The False Cut (Lady Sung, M9): a heavy blow he does not mean. A light press while it is still going up lets it go, and a
// quick cut comes from the other side. Whoever set himself against the heavy one is open to it.
import { WEAPONS, type Move } from '../../combat/data';
import type { Foe } from '../../foes/foe';
import { M } from '../../metrics';
import { mindOf, type Art, type Moves, type Press } from '../moves';

export const FALSE_CUT: Move = { id: 'false cut', wind: 0.1, active: 0.07, next: 0.32, end: 0.48, reach: 2.8, arc: 120, mul: 1.3, poise: 2, lunge: 1.4, knock: 2, stop: 6 };
export const FEINT = {
  /** whoever is this near (m, to his skin) and sees it goes for the heavy one, and is open this long (s) */
  near: 3.6, open: 0.5,
  /** and it comes from so far round to their left (rad) */
  round: 1.35,
  /** this share of the heavy one's breath comes back: it was never struck */
  back: 0.6,
} as const;

export class FalseCut implements Art {
  readonly id = 'false-cut'; readonly button = 'attack';
  constructor(private readonly m: Moves) {}
  /** he is in the part of a heavy blow that can still be let go */
  private get lie(): boolean { const f = this.m.fight.fighter, a = f.act; return !!a && !a.kill && !a.grab && (a.move === this.heavy || a.move.id === 'launch') && a.t < (a.move.commit?.[0] ?? a.move.wind); }
  private get heavy(): Move { return WEAPONS[this.m.fight.fighter.melee].heavy; }
  private get foe(): Foe | null { return this.m.pick(0, FEINT.near, this.m.fight.fighter.act?.yaw ?? null, 1); }
  chance(): boolean { const f = this.foe; return !!f && (f.guarding || !!f.mind) && this.m.ready; }
  hands(p: Press): void {
    if (!this.lie || !this.m.knows.does('false-cut') || !p.c.consume('attack', 0.12)) return;
    const { fight } = this.m, a = fight.fighter.act!, foe = this.foe;
    fight.hero.stamina = Math.min(M.staminaMax, fight.hero.stamina + (a.move.stamina ?? 0) * FEINT.back);
    if (foe) this.m.swingAt(FALSE_CUT, foe, Math.max(0, Math.min(FALSE_CUT.lunge, this.m.to(foe).gap - 1.4)), FEINT.round);
    else this.m.swing(FALSE_CUT, a.yaw);
    if (foe) { if (foe.st === 'fight') foe.gape(fight.fighter.eye, FEINT.open); mindOf(foe).fooled?.(); }
    this.m.did('false-cut', foe);
  }
}

// K4a, one breath: air that is no good lies in a low place like water in a bath (M11, the pump pit). He has ten seconds in it
// before the edges go dark, and not many after that. He gets it back in good air, or off somebody's face.
import type { Fight } from '../combat/fight';
import type { Vec } from '../core/hook';
import { clamp } from '../core/rng';
import type { Foe } from '../foes/foe';
import type { Mind, OwnKind } from '../foes/mind';
import { M } from '../metrics';

const DT = M.tick;
export const AIR = {
  /** s on one breath; s on somebody's mask */
  breath: 10, mask: 30,
  /** the edges close over this long (s), and take his strength with them; from then on it costs him this share of his health, so often (s) */
  closes: 3, saps: 0.75, share: 0.09, every: 1,
  /** back in good air: the whole breath in so long (s) */
  back: 1.6,
  /** a mask comes off a man who reels or is down, or who has his back to him: this near (m), this soon after (s) */
  near: 1.7, dazed: 1.3, behind: 1.9,
};
export interface AirPlan {
  /** is the air bad there? (his mouth, not his feet) */
  bad: (mouth: Vec) => boolean;
  /** where somebody without a mask runs to */
  out: Vec;
}
export type AirEvent = { type: 'in' | 'dark' | 'gasps' | 'empty' } | { type: 'took'; foe: Foe } | { type: 'away'; foe: Foe };
type Masked = Foe & { masked?: boolean; runs?: boolean };

export class Air {
  /** s left on his own breath (under 0: past it) and on the mask */
  left = AIR.breath; mask = 0;
  private was = false; private bites = 0; private readonly ears: ((e: AirEvent) => void)[] = [];
  constructor(readonly fight: Fight, readonly plan: AirPlan) {}
  onEvent(f: (e: AirEvent) => void): void { this.ears.push(f); }
  private emit(e: AirEvent): void { for (const f of this.ears) f(e); }
  get bad(): boolean { const p = this.fight.hero.pos; return this.plan.bad({ x: p.x, y: p.y + 1.55, z: p.z }); }
  /** how far the edges have closed, 0 to 1 */
  get dark(): number { return clamp(-this.left / AIR.closes, 0, 1); }
  /** how badly he wants air, 0 to 1: for his chest, and for what is heard */
  get want(): number { return this.mask > 0 ? 0 : clamp(1 - this.left / AIR.breath, 0, 1); }

  tick(): void {
    const { fight } = this, bad = this.bad, f = fight.fighter, was = this.left;
    if (bad && !this.was) this.emit({ type: 'in' });
    if (bad && this.mask > 0) { this.mask -= DT; this.left = Math.min(AIR.breath, this.left + DT * AIR.breath / AIR.back); if (this.mask <= 0) this.emit({ type: 'empty' }); }
    else if (bad) this.left -= DT;
    else { if (this.was && this.left < AIR.breath * 0.6) this.emit({ type: 'gasps' }); this.left = Math.min(AIR.breath, Math.max(this.left, 0) + DT * AIR.breath / AIR.back); }
    if (was > 0 && this.left <= 0) { this.emit({ type: 'dark' }); this.bites = AIR.closes; }
    this.was = bad;
    if (this.dark > 0) {
      fight.hero.stamina = Math.min(fight.hero.stamina, M.staminaMax * (1 - AIR.saps * this.dark));
      if ((this.bites -= DT) <= 0) { this.bites = AIR.every; f.scathe('air', AIR.share, { x: 0, y: 0, z: 0 }, 0, 'flinch'); }
    }
  }

  /** the man whose mask he can have now */
  get face(): Foe | null {
    const p = this.fight.hero.pos, f = this.fight.fighter;
    if (!f.alive || f.floored || !this.fight.hero.grounded) return null;
    let best: Foe | null = null, bd = AIR.near;
    for (const o of this.fight.foes as Masked[]) {
      const d = Math.hypot(o.pos.x - p.x, o.pos.z - p.z);
      if (!o.masked || !o.open || !o.alive || d >= bd || Math.abs(o.pos.y - p.y) > 0.8) continue;
      // (from behind: he faces away from him)
      const away = (Math.sin(o.facing) * (p.x - o.pos.x) + Math.cos(o.facing) * (p.z - o.pos.z)) / (d || 1);
      if (((o.st === 'stagger' || o.st === 'down') && this.fight.time - o.hurtAt < AIR.dazed) || o.broken || away < Math.cos(AIR.behind)) { bd = d; best = o; }
    }
    return best;
  }
  takes(): boolean {
    const o = this.face as Masked | null;
    if (!o) return false;
    o.masked = false; o.runs = true;
    this.mask = AIR.mask; this.left = Math.max(this.left, AIR.breath * 0.4);
    this.fight.freeze(5, o); this.emit({ type: 'took', foe: o });
    return true;
  }
  /** the same kind, with a mask on; without it he has one thought */
  masks(kind: OwnKind): OwnKind {
    return { ...kind, mind: (f, b) => {
      const own = kind.mind(f, b), mine = Object.create(own) as Mind, me = f as Masked;
      me.masked = true;
      let ran = false;
      mine.tick = () => { own.tick?.(); if (me.runs && !ran) { ran = true; b.drop(); } };
      mine.fight = () => {
        if (!me.runs) return own.fight?.() ?? false;
        const to = this.plan.out;
        b.face(to, 12); b.go(to, f.kind.speed * 1.25);
        if (Math.hypot(f.pos.x - to.x, f.pos.z - to.z) < 1.2) { this.emit({ type: 'away', foe: f }); f.yielded = true; }
        return true;
      };
      return mine;
    } };
  }
}

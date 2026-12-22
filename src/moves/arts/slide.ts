// The Slide (the Rail King, M2): a dash into a blow goes under it, and he comes up at the open side. The same press at
// something low with no room over it takes him through underneath.
import { M } from '../../metrics';
import { RULES } from '../../combat/data';
import type { Vec } from '../../core/hook';
import { angDiff } from '../../core/rng';
import type { Tell } from '../../combat/events';
import type { Foe } from '../../foes/foe';
import { free, under } from '../ground';
import { DT, mindOf, type Art, type Moves, type Press } from '../moves';

export const SLIDE = {
  /** a blow that lands within so long (s), of somebody this near (m), this near the way he dashes (rad) */
  before: 0.75, near: 5.5, off: 0.9,
  /** he comes up this far from them (m), so far round to their left, where a sword hand does not reach (rad); at about this pace (m/s), and never quicker or slower than so (s) */
  behind: 1.7, round: 2.2, pace: 13, secs: [0.32, 0.5],
  /** the furthest he goes under anything (m) */
  far: 7,
  /** half the height of the straight part of him, down there */
  low: 0.1,
} as const;

interface Run { yaw: number; far: number; t: number; secs: number; foe: Foe | null; tell: Tell | null; faced: number; low: boolean }

export class Slide implements Art {
  readonly id = 'slide'; readonly button = 'dodge';
  run: Run | null = null;
  constructor(private readonly m: Moves) {}
  get busy(): boolean { return this.run !== null; }
  /** how far through it he is, 0 to 1 */
  get at(): number { return this.run ? Math.min(1, this.run.t / this.run.secs) : 0; }

  /** the blow he would go under, that way */
  private blow(stick: number): Tell | null {
    return this.m.coming((t, left) => {
      const to = this.m.to(t.foe);
      return left <= SLIDE.before && !t.attack.low && to.d < SLIDE.near && to.d > 0.6 && Math.abs(angDiff(stick, to.yaw)) < SLIDE.off && t.attack.strike !== 'shot';
    });
  }
  /** past them on their left, or on their right, or straight through, whichever there is floor and room for */
  private past(foe: Foe): { yaw: number; far: number } | null {
    const { hero: h, phys } = this.m.fight, to = this.m.to(foe);
    for (const turn of [SLIDE.round, -SLIDE.round, null]) {
      const at = turn === null ? to.yaw : foe.facing + turn, x = foe.pos.x + Math.sin(at) * SLIDE.behind - h.pos.x, z = foe.pos.z + Math.cos(at) * SLIDE.behind - h.pos.z, yaw = Math.atan2(x, z), far = Math.hypot(x, z);
      if (free(phys, h.pos, yaw, far)) return { yaw, far };
    }
    return null;
  }
  chance(): boolean { return this.m.ready && this.m.coming((t, left) => left <= SLIDE.before && !t.attack.low && t.attack.strike !== 'shot' && this.m.to(t.foe).d < SLIDE.near) !== null; }

  hands(p: Press): void {
    if (this.run) return this.go(this.run);
    const { fight } = this.m, { hero: h, fighter } = fight, a = fighter.act;
    if (p.stick === null || !this.m.knows.does('slide') || !fighter.alive || h.st !== 'move' || !h.grounded || fighter.floored || fighter.plunge || fighter.paired || h.stamina < h.dodgeCost) return;
    // (out of a blow of his own when a dodge would do it, and no sooner)
    if (a?.move.commit && a.t >= a.move.commit[0] && a.t < a.move.commit[1]) return;
    const tell = this.blow(p.stick), foe = tell?.foe ?? null, to = foe && this.m.to(foe), phys = fight.phys;
    let run: Run | null = null;
    const way = foe && this.past(foe);
    if (foe && to && way) {
      const { yaw, far } = way;
      run = { yaw, far, t: 0, secs: Math.min(SLIDE.secs[1], Math.max(SLIDE.secs[0], far / SLIDE.pace)), foe, tell, faced: foe.facing, low: false };
    } else if (!fight.fighting || !foe) {
      const far = under(phys, h.pos, p.stick, SLIDE.far);
      if (far !== null && !fight.train.aboard) run = { yaw: p.stick, far, t: 0, secs: Math.max(SLIDE.secs[0], far / SLIDE.pace), foe: null, tell: null, faced: 0, low: true };
    }
    if (!run || !this.m.pressed(p.c, 'dodge')) return;
    h.stamina -= h.dodgeCost;
    fighter.act = null; fighter.parrying = 0; fighter.counter = 0;
    this.run = run;
    if (run.low) this.body(SLIDE.low);
    this.go(run);
  }
  private go(r: Run): void {
    const { hero: h, fighter } = this.m.fight;
    if (!fighter.alive || h.st !== 'move') return this.end();
    // fast off the mark, and braking as he comes up: the paces add up to `far`
    const n = Math.round(r.secs / DT), i = Math.round(r.t / DT), share = (k: number) => 1 - 0.7 * (k / n) ** 2;
    let sum = 0;
    for (let k = 0; k < n; k++) sum += share(k);
    if (i >= n) {
      if (r.low && !this.room()) { h.drive(Math.sin(r.yaw) * 4, Math.cos(r.yaw) * 4); h.facing = r.yaw; return; } // (still under it: on, until there is room over him)
      return this.end();
    }
    const v = (r.far * share(i)) / (sum * DT);
    h.drive(Math.sin(r.yaw) * v, Math.cos(r.yaw) * v); h.facing = r.yaw;
    r.t += DT;
  }
  /** Their blow is on its way to where he was, and does not come round after him. */
  after(): void { const r = this.run; if (r?.foe && r.tell && !r.tell.struck && !r.tell.done) r.foe.facing = r.faced; }
  private end(): void {
    const r = this.run!, { fight } = this.m, { hero: h, fighter } = fight;
    if (r.low) this.body(M.bodyHalfHeight);
    this.run = null;
    if (r.foe) {
      h.facing = this.m.to(r.foe).yaw;
      if (r.foe.open) { fighter.edge = RULES.slipTime; h.stamina = Math.min(M.staminaMax, h.stamina + RULES.slipStamina); }
    }
    if (r.foe) mindOf(r.foe).under?.();
    this.m.did('slide', r.foe);
  }
  /** everything goes over him */
  meets(tell: Tell): boolean {
    if (!this.run) return false;
    this.m.fight.emit({ type: 'evade', tell, slip: tell === this.run.tell });
    return true;
  }
  // ---- how high he is: his feet stay where they are
  private body(half: number): void {
    const { hero: h, phys } = this.m.fight, { cap } = h;
    cap.halfH = half; cap.collider.setHalfHeight(half);
    phys.teleport(cap, h.pos.x, h.pos.y + half + cap.radius, h.pos.z);
  }
  private room(): boolean {
    const { hero: h, phys } = this.m.fight, p: Vec = h.pos;
    return !phys.cast(p.x, p.y + 0.4, p.z, 0, 1, 0, 1.45) && phys.sweepBall(M.bodyRadius * 0.95, p.x, p.y + 0.5, p.z, 0, 1, 0, 1) >= 1;
  }
}

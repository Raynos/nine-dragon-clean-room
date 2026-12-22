// A step round somebody whose blow is on its way: along a circle, his face to them, and the blow goes where he was. The Half
// Step takes a short one and the Swerve a long one.
import { RULES } from '../../combat/data';
import type { Tell } from '../../combat/events';
import type { Vec } from '../../core/hook';
import { angDiff } from '../../core/rng';
import type { Foe } from '../../foes/foe';
import { M } from '../../metrics';
import { free } from '../ground';
import { DT, type Moves } from '../moves';

export interface Step { /** how far round them (rad), in how long (s), and how near he ends (m, to the middle of them) */ by: number; secs: number; near: number }
export class Round {
  /** `faced`: where they looked when he went. They go on looking there until their blow is over */
  run: { foe: Foe; tell: Tell | null; from: number; r0: number; r1: number; by: number; secs: number; t: number; faced: number; over: number; end: () => void } | null = null;
  constructor(private readonly m: Moves) {}
  get busy(): boolean { return !!this.run && this.run.t < this.run.secs; }
  /** the way there is floor for, the side he leans to first; null: neither */
  way(foe: Foe, s: Step, stick: number | null): number | null {
    const { m } = this, p = m.fight.hero.pos, to = m.to(foe), first = stick !== null && angDiff(to.yaw, stick) > 0 ? -1 : 1;
    for (const side of [first, -first]) { const q = this.at(foe.pos, to.yaw + Math.PI + side * s.by, Math.min(s.near, Math.max(to.d, 1.1))), dx = q.x - p.x, dz = q.z - p.z; if (free(m.fight.phys, p, Math.atan2(dx, dz), Math.hypot(dx, dz))) return side * s.by; }
    return null;
  }
  private at(c: Vec, a: number, r: number): { x: number; z: number } { return { x: c.x + Math.sin(a) * r, z: c.z + Math.cos(a) * r }; }
  go(foe: Foe, tell: Tell | null, by: number, s: Step, end: () => void): void {
    const { fighter } = this.m.fight, to = this.m.to(foe);
    fighter.act = null; fighter.parrying = 0;
    this.run = { foe, tell, from: to.yaw + Math.PI, r0: to.d, r1: Math.min(s.near, Math.max(to.d, 1.1)), by, secs: s.secs, t: 0, faced: foe.facing, over: 0, end };
    this.hands();
  }
  hands(): void {
    const r = this.run, { hero: h, fighter } = this.m.fight;
    if (!r || r.t >= r.secs) return;
    if (!fighter.alive || h.st !== 'move' || !r.foe.alive) { this.run = null; return; }
    r.t += DT;
    const u = Math.min(1, r.t / r.secs), k = 1 - (1 - u) ** 2, q = this.at(r.foe.pos, r.from + r.by * k, r.r0 + (r.r1 - r.r0) * k), p = h.pos;
    h.drive((q.x - p.x) / DT, (q.z - p.z) / DT); h.facing = this.m.to(r.foe).yaw;
    if (r.t < r.secs) return;
    fighter.edge = RULES.slipTime; h.stamina = Math.min(M.staminaMax, h.stamina + RULES.slipStamina);
    r.end();
  }
  after(): void {
    const r = this.run;
    if (!r) return;
    const comes = !!r.tell && !r.tell.struck && !r.tell.cancelled && r.tell.foe.open;
    if (comes || r.t < r.secs) r.foe.facing = r.faced;
    if (r.t >= r.secs) { if (this.m.fight.hero.st === 'move' && r.over === 0) this.m.fight.hero.drive(0, 0); if ((r.over += DT) > 0.12 && !comes) this.run = null; }
  }
  meets(tell: Tell): boolean {
    const r = this.run;
    // (the one he went round misses him however late it is; any other only while he goes)
    if (!r || (tell !== r.tell && tell.foe !== r.foe && r.t >= r.secs)) return false;
    this.m.fight.emit({ type: 'evade', tell, slip: tell === r.tell });
    return true;
  }
}

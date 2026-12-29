// Let down softly (K4b: floor thirty-one in M18, and the landing after it). A fight where nobody may hear a man fall. Plain
// numbers and no renderer.
//
//   const soft = new Soft(fight, hero, rail);   fight.spawn(…, { own: soft.wants(OWN.cleaver) });   soft.tick(c) once a tick, after the fight
//
// Who has had enough does not fall at once: he sways on his feet for a moment. Whoever gets to him in it has him by the
// collar and lets him down, and it takes a breath in which the others go on. Who falls by himself is heard on every floor.
// And a heavy blow by the rail makes it boom: then everybody, he too, stops for a full second and listens.
// Cost: nothing to speak of.
import type { Fight } from '../combat/fight';
import type { Vec } from '../core/hook';
import type { Foe } from '../foes/foe';
import type { Grip, Mind, OwnKind } from '../foes/mind';
import { M } from '../metrics';
import type { Carrier } from './carry';
import type { Buttons } from './pad';
import type { Offer } from './room';

export const SOFT = {
  /** he sways so long (s); he can be caught from so near (m); and it takes so long to let him down (s) */
  sways: 2, reach: 2.1, lets: 0.75,
  /** the rail: a heavy blow this near it booms (m), and they listen for so long (s) */
  near: 1.3, listens: 1,
} as const;
export type SoftEvent = { type: 'sways' | 'caught' | 'laid' | 'falls'; foe: Foe } | { type: 'boom' | 'goes on' };

export class Soft {
  /** swaying, and for how much longer */
  readonly sway = new Map<Foe, number>();
  held: { foe: Foe; t: number } | null = null;
  /** seconds they still listen */
  listen = 0;
  falls = 0; laid = 0; booms = 0;
  private readonly ears: ((e: SoftEvent) => void)[] = [];
  /** `rail`: x of a rail that runs along z; null: none here */
  constructor(readonly fight: Fight, readonly hero: Carrier, readonly rail: number | null = null) {
    if (rail === null) return;
    fight.on((e) => {
      if (e.type !== 'swing' || !e.heavy || this.listen > 0 || Math.abs(fight.hero.pos.x - rail) > SOFT.near) return;
      this.booms++; this.listen = SOFT.listens; this.emit({ type: 'boom' });
      for (const f of fight.foes) if (f.open && f.alive && !this.sway.has(f)) f.reel(SOFT.listens, false);
    });
  }
  onEvent(f: (e: SoftEvent) => void): void { this.ears.push(f); }
  private emit(e: SoftEvent): void { for (const f of this.ears) f(e); }
  wants(kind: OwnKind): OwnKind {
    return { ...kind, mind: (f: Foe, b: Grip): Mind => {
      const own = kind.mind(f, b), mine = Object.create(own) as Mind;
      mine.last = () => { if (!this.sway.has(f) && this.held?.foe !== f) { this.sway.set(f, SOFT.sways); f.reel(SOFT.sways + 1, true); this.emit({ type: 'sways', foe: f }); } return true; };
      mine.blow = (hit) => (this.sway.has(f) || this.held?.foe === f ? { amount: 0, poise: 0, knock: 0 } : own.blow?.(hit) ?? null);
      mine.fight = () => this.listen > 0 || this.sway.has(f) || (own.fight?.() ?? false);
      return mine;
    } };
  }
  /** the one he can get hold of now */
  get near(): Foe | null {
    const h = this.fight.hero.pos; let best: Foe | null = null, least: number = SOFT.reach;
    if (!this.held) for (const f of this.sway.keys()) { const d = Math.hypot(f.pos.x - h.x, f.pos.z - h.z); if (d < least && Math.abs(f.pos.y - h.y) < 1) { least = d; best = f; } }
    return best;
  }
  get offer(): Offer | null { return this.near ? { press: 'interact', text: 'Catch him' } : null; }
  private ends(f: Foe): void { f.yieldFight(); f.finishYield(); }
  tick(c: Buttons): void {
    const DT = M.tick, { hero: h } = this;
    if (this.listen > 0 && (this.listen -= DT) <= 0) this.emit({ type: 'goes on' });
    const near = this.near;
    if (near && this.listen <= 0 && c.consume('interact')) { this.sway.delete(near); this.held = { foe: near, t: 0 }; near.reel(SOFT.lets + 0.5, true); this.emit({ type: 'caught', foe: near }); }
    if (this.held) {
      const { foe } = this.held, yaw = Math.atan2(foe.pos.x - h.pos.x, foe.pos.z - h.pos.z), d = Math.hypot(foe.pos.x - h.pos.x, foe.pos.z - h.pos.z);
      h.facing = yaw; if (d > 0.75) h.drive(Math.sin(yaw) * 5, Math.cos(yaw) * 5);
      if ((this.held.t += DT) >= SOFT.lets) { this.held = null; this.laid++; this.ends(foe); this.emit({ type: 'laid', foe }); }
    }
    for (const [f, t] of this.sway) {
      if (!f.alive || f.gone) { this.sway.delete(f); continue; }
      if (t > DT) { this.sway.set(f, t - DT); continue; }
      this.sway.delete(f); this.falls++; this.ends(f); this.emit({ type: 'falls', foe: f });
    }
    h.rooted = this.held !== null || this.listen > 0;
  }
  /** where a hand goes, for the picture */
  get collar(): Vec | null { const f = this.held?.foe; return f ? { x: f.pos.x, y: f.pos.y + 1.35 * (1 - 0.75 * Math.max(0, this.held!.t / SOFT.lets - 0.3)), z: f.pos.z } : null; }
}

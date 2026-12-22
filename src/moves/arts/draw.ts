// The Draw (General Mok, M17): a heavy blow held back until all of him is in it, and let go. It is for a pause: it goes through
// whoever stands and waits. Let go early it is the heavy blow it always was.
import { WEAPONS, type Move } from '../../combat/data';
import { DT, mindOf, type Art, type Moves, type Press } from '../moves';

export const CHARGE = { /** how long until it is all there (s) */ full: 0.9, /** and the longest he can stand so (s) */ most: 2.4, /** he can creep, no more: the share of his pace */ creep: 0.25 } as const;
export const DRAW: Move = { id: 'draw', wind: 0.08, active: 0.09, next: 0.5, end: 0.85, reach: 3.6, arc: 130, mul: 3.4, poise: 4, lunge: 3, knock: 6, stop: 9, heavy: true };

export class Draw implements Art {
  readonly id = 'draw'; readonly button = 'heavy';
  /** how long he has held it (s), or null */
  held: number | null = null;
  constructor(private readonly m: Moves) {}
  get full(): boolean { return (this.held ?? 0) >= CHARGE.full; }
  chance(): boolean { return this.m.ready && this.m.pick(0, 4.5, null, 1) !== null && this.m.coming(() => true) === null; }
  hands(p: Press): void {
    const { c } = p, f = this.m.fight.fighter, a = f.act, heavy = WEAPONS[f.melee].heavy, down = c.isHeld('heavy') || c.isHeld('attack');
    if (!a || a.move !== heavy || !this.m.knows.does('draw')) { this.held = null; return; }
    const top = (a.move.commit?.[0] ?? a.move.wind) - DT * 1.5;
    if (this.held === null) { if (down && a.t >= top) this.held = 0; else return; }
    const was = this.full;
    this.held += DT;
    if (!was && this.full) this.m.emit({ type: 'full', id: 'draw' });
    // (his step in is over: held, it would go on, and carry him past whoever it was meant for)
    if (down && this.held < CHARGE.most) { a.t = Math.min(a.t, top - DT); if (a.lunge) { a.lunge = 0; this.m.fight.hero.drive(0, 0); } p.c = { move: { x: c.move.x * CHARGE.creep, y: c.move.y * CHARGE.creep }, isHeld: (b) => c.isHeld(b), heldFor: () => 0, consume: (b, s) => b === 'dodge' && c.consume(b, s) }; return; }
    const all = this.full, yaw = a.yaw;
    this.held = null;
    if (!all) return;
    const foe = this.m.pick(0, DRAW.reach + DRAW.lunge!, yaw, 0.8);
    this.m.swing(DRAW, foe ? this.m.to(foe).yaw : yaw, foe ? Math.max(0, Math.min(DRAW.lunge!, this.m.to(foe).gap - 1.4)) : 0);
    if (foe) mindOf(foe).drawn?.();
    this.m.did('draw', foe);
  }
}

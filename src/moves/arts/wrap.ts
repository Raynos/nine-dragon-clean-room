// The Wrap (Brother Shek, M8): out of a parry, the heavy button does not answer the blow. It winds round the blade that made it
// and keeps it, for one second. Nothing comes of that sword in the time, and nothing guards behind it.
import { RULES, type Move } from '../../combat/data';
import type { Tell } from '../../combat/events';
import type { FightControls } from '../../combat/fighter';
import type { Foe } from '../../foes/foe';
import { DT, mindOf, type Art, type Moves, type Press } from '../moves';

export const WRAP: Move = { id: 'wrap', wind: 0.12, active: 0.06, next: 0.3, end: 0.44, reach: 3, arc: 120, mul: 0.6, poise: 1, lunge: 1.4, knock: 0, stop: 7, heavy: true };
/** how long the sword is his (s) */
export const LOCKS = 1;

/** a thumb that stays down so long out of a parry means this (s) */
export const THUMB = 0.16;
/** his hand without the cut in it */
export const without = (c: FightControls): FightControls => ({ move: c.move, isHeld: (a) => a !== 'attack' && c.isHeld(a), heldFor: (a) => (a === 'attack' ? 0 : c.heldFor(a)), consume: (a, b) => a !== 'attack' && c.consume(a, b) });

export class Wrap implements Art {
  readonly id = 'wrap'; readonly button = 'heavy';
  /** whose blow he has just turned aside */
  private last: Foe | null = null;
  /** whose sword he has, and for how long yet */
  held: { foe: Foe; left: number } | null = null;
  private reach: Foe | null = null;
  /** it is the only blade that is coming, so she stands still for it (`Taught.mayHold`) */
  private whole = true;
  /** the thumb that did it is still down: one press is one blow, so it means nothing more until it lets go */
  private spent = false;
  constructor(private readonly m: Moves) {
    m.fight.on((e) => { if (e.type === 'parry') this.last = e.near ? (e as { tell: Tell }).tell.foe : null; });
  }
  private get foe(): Foe | null { const f = this.last; return f?.open && this.m.fight.fighter.counter > 0 && this.m.to(f).gap < WRAP.reach + 0.6 ? f : null; }
  chance(): boolean { return this.foe !== null; }
  hands(p: Press): void {
    if (this.spent) { if (p.c.isHeld('attack')) p.c = without(p.c); else this.spent = false; }
    const { fighter: f } = this.m.fight, foe = this.foe;
    if (!foe || f.finish || !this.m.knows.does('wrap') || !this.m.ready) return;
    // A thumb has one button for both: let go at once it is the counter, held down it is this
    const c = p.c, thumb = this.m.fight.thumb && c.isHeld('attack'), long = thumb && c.heldFor('attack') >= THUMB;
    if (thumb && !long) { p.c = without(c); return; }
    if (!(long && c.consume('attack', 1)) && !this.m.pressed(c, 'heavy')) return;
    this.spent = long;
    f.parrying = 0; f.counter = 0; this.last = null; this.reach = foe;
    const to = this.m.to(foe);
    this.m.swing(WRAP, to.yaw, Math.max(0, Math.min(WRAP.lunge, to.gap - 1.1)));
    // (from the press on: a sword that is being taken is not swung)
    this.whole = mindOf(foe).mayHold?.() ?? true;
    if (this.whole) foe.hold(WRAP.wind + WRAP.active + RULES.stopMax * DT);
  }
  after(): void {
    const a = this.m.fight.fighter.act;
    if (this.reach && a?.move === WRAP && (a.hit.has(this.reach) || a.t >= WRAP.wind)) {
      const foe = this.reach;
      this.reach = null;
      if (foe.open && this.whole) { if (!foe.broken) foe.crack(LOCKS); foe.hold(LOCKS); mindOf(foe).wrapped?.(LOCKS); this.held = { foe, left: LOCKS }; }
      this.m.did('wrap', foe);
    } else if (this.reach && a?.move !== WRAP) this.reach = null;
    if (this.held && ((this.held.left -= DT) <= 0 || !this.held.foe.open)) this.held = null;
  }
}

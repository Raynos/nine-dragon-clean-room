// The Stop (Kang, M3) and the Listen (Madam Rain, M4), which is the same stance held longer. He plants his feet and keeps the
// blade up: whatever comes from in front of him stops there, a heavy blow too, and each one costs him breath. After a second
// of standing still he hears the ones he cannot see, and turns to them. Only a charge goes through him: for that there is
// the Sink (Mrs Yiu).
import { RULES } from '../../combat/data';
import type { Tell } from '../../combat/events';
import { angDiff } from '../../core/rng';
import { FOES } from '../../foes/data';
import { DT, mindOf, type Art, type Moves, type Press } from '../moves';

export const STOP = {
  /** breath for a heavy one, a plain one, a shot */
  heavy: 24, plain: 12, shot: 6,
  /** what is in front of him: this far to either side (rad) */
  front: 1.25,
  /** standing so still for so long (s), he hears */
  listens: 1,
  /** both stand still for it, in ticks: a plain one, a heavy one */
  hold: [6, 10],
  /** whoever struck it goes back this fast (m/s) and reels this long (s) */
  back: 5, reels: 0.9,
} as const;
/** blows nobody can see coming: out of a sleeve, from behind another blade */
export const unseen = (t: Tell): boolean => (t.attack as { unseen?: boolean }).unseen === true;

export class Stop implements Art {
  readonly id = 'stop'; readonly button = 'parry';
  /** he has stood so with his blade up for so long (s) */
  held = 0;
  private was: 'stop' | 'listen' | null = null;
  /** the hold is used up by one blow, until General Mok has shown him how to keep it for a second */
  private spent = false;
  /** he still holds on, and it stops nothing more: he has to let go first */ get used(): boolean { return this.spent; }
  constructor(private readonly m: Moves) {}
  private get stops(): boolean { return this.m.knows.does('stop') || this.m.knows.does('sink'); }
  get stance(): 'stop' | 'listen' | null { return this.held <= 0 ? null : this.held >= STOP.listens && this.m.knows.does('listen') ? 'listen' : 'stop'; }
  chance(): boolean { return this.m.ready && this.m.coming((t, left) => !!t.attack.heavy && left < 0.7 && this.m.to(t.foe).d < 5) !== null; }

  /** the Listen: a blow is on its way that he cannot see */
  readonly also = { id: 'listen', chance: (): boolean => this.m.ready && this.m.coming((t) => (unseen(t) || !this.m.fight.inView(t.foe)) && this.m.to(t.foe).d < 5) !== null };

  hands(p: Press): void {
    const { fight: { fighter: f, hero: h }, knows } = this.m;
    if (!p.c.isHeld('parry')) this.spent = false;
    const on = (this.stops || knows.does('listen')) && !this.spent && p.c.isHeld('parry') && p.stick === null && f.alive && !f.act && !f.floored && !f.plunge && f.drawn === 'melee' && h.st === 'move' && h.grounded;
    this.held = on ? this.held + DT : 0;
    if (on) h.drive(0, 0);
    const now = this.stance;
    if (now !== this.was) { this.was = now; this.m.emit({ type: 'stance', id: now }); if (now === 'listen') this.m.emit({ type: 'full', id: 'listen' }); }
  }
  meets(tell: Tell, _mul: number, _d: unknown, heavy: boolean): boolean {
    const { fight, knows } = this.m, { fighter: f, hero: h } = fight;
    if (this.held <= 0 || f.safe) return false;
    const listens = this.stance === 'listen', a = tell.attack, near = a.strike !== 'shot' && a.strike !== 'pull', to = this.m.to(tell.foe), front = Math.abs(angDiff(h.facing, to.yaw)) < STOP.front;
    // (a plain one just as he raises it is the parry he always had, and costs nothing)
    if (f.parrying > 0 && !heavy && !unseen(tell)) return false;
    // (raising it turned him to whoever comes; that does not make him see behind his back)
    const seen = front && !unseen(tell) && fight.inView(tell.foe);
    if (seen ? !this.stops : !listens) return false;
    if (heavy && (a.strike === 'dash' || tell.foe.kind.heavy) && !knows.does('sink')) return false;
    const cost = !near ? STOP.shot : heavy ? STOP.heavy : STOP.plain;
    if (h.stamina < cost) return false;
    h.stamina -= cost;
    h.facing = to.yaw;
    f.counter = RULES.counter;
    const p = h.pos, c = tell.foe.chest;
    fight.freeze(STOP.hold[heavy ? 1 : 0], near ? tell.foe : undefined);
    fight.emit({ type: 'parry', tell, at: { x: p.x + Math.sin(to.yaw) * 0.6, y: Math.min(c.y, p.y + 1.35), z: p.z + Math.cos(to.yaw) * 0.6 }, near, precise: heavy });
    if (near) {
      tell.foe.turnedAside(true);
      if (heavy && !tell.foe.broken && tell.foe.st === 'stagger') tell.foe.reel(Math.max(STOP.reels, FOES.parried[tell.foe.rank][1]), true);
      if (heavy && !mindOf(tell.foe).rooted) { tell.foe.vel.x = Math.sin(to.yaw) * STOP.back; tell.foe.vel.z = Math.cos(to.yaw) * STOP.back; }
    }
    mindOf(tell.foe).stopped?.();
    if (!knows.does('draw')) this.spent = true;
    this.m.did(seen ? 'stop' : 'listen', tell.foe);
    return true;
  }
}

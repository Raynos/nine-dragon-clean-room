// The Turn (Captain Yip, M12): a parry takes the weight of a blow, and a lean of the stick gives it back. Whoever struck goes
// half round on their own swing, and shows him their back.
import type { Foe } from '../../foes/foe';
import { angDiff } from '../../core/rng';
import { DT, mindOf, type Art, type Moves, type Press } from '../moves';

export const TURN = {
  /** how long after the parry he may lean (s), and how far the stick must have gone from where it was (rad) */
  within: 0.35, lean: 0.6,
  /** how long it takes them to go round, and how long nothing guards them then (s) */
  secs: 0.18, open: 0.9,
} as const;

export class Turn implements Art {
  readonly id = 'turn'; readonly button = 'parry';
  private last: { foe: Foe; left: number; stick: number | null } | null = null;
  /** where the stick was on the last tick he had it: the two of them are held while a parry lands, and he leans in that time */
  private stick: number | null = null;
  /** whoever is going round now */
  going: { foe: Foe; from: number; by: number; t: number } | null = null;
  constructor(private readonly m: Moves) {
    m.fight.on((e) => { if (e.type === 'parry' && e.near) this.last = { foe: e.tell.foe, left: TURN.within, stick: this.stick }; });
  }
  chance(): boolean { return this.last !== null && this.last.foe.open; }
  hands(p: Press): void {
    const l = this.last;
    this.stick = p.stick;
    if (!l) return;
    if ((l.left -= DT) <= 0 || !l.foe.open || this.m.to(l.foe).gap > 3) { this.last = null; return; }
    // (a stick he was already holding is his walk, and not this: it has to be let go, or go another way)
    if (p.stick === null) { l.stick = null; return; }
    if (l.stick !== null && Math.abs(angDiff(l.stick, p.stick)) < TURN.lean) return;
    if (!this.m.knows.does('turn')) return;
    const side = Math.sign(angDiff(this.m.to(l.foe).yaw, p.stick)) || 1;
    this.last = null;
    // (another blade of hers is on its way: only this one goes past, and she does not go round with it)
    if (mindOf(l.foe).mayHold?.() === false) { this.m.did('turn', l.foe); return; }
    this.going = { foe: l.foe, from: l.foe.facing, by: side * Math.PI, t: 0 };
    l.foe.hold(TURN.secs + TURN.open);
    mindOf(l.foe).turned?.(TURN.secs + TURN.open);
    this.m.did('turn', l.foe);
  }
  after(): void {
    const g = this.going;
    if (!g) return;
    g.t += DT;
    const u = Math.min(1, g.t / TURN.secs);
    g.foe.facing = g.from + g.by * u * u * (3 - 2 * u);
    // (and there they stay, looking the wrong way, until they have found their feet)
    if (g.t >= TURN.secs + TURN.open || !g.foe.open) this.going = null;
  }
}

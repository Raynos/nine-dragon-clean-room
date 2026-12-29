// The moves the bosses taught him, in the fight. Each is a file in arts/ and knows its own button and its own moment; this
// one asks them in turn, before the fighter reads a button, and again when a blow arrives. What he has not learned is not
// there: the press goes on to the fighter, as if nobody had asked.
import type { Look } from '../actors/mover';
import type { Move } from '../combat/data';
import { RULES, WEAPONS } from '../combat/data';
import type { FightEvent, Tell } from '../combat/events';
import type { Fight } from '../combat/fight';
import type { FightControls } from '../combat/fighter';
import type { Action } from '../core/input';
import type { Vec } from '../core/hook';
import { angDiff } from '../core/rng';
import type { Foe } from '../foes/foe';
import { M } from '../metrics';
import { Break } from './arts/break';
import { Change } from './arts/change';
import { Draw } from './arts/draw';
import { Drop } from './arts/drop';
import { FalseCut } from './arts/false-cut';
import { Inch } from './arts/inch';
import { Pull } from './arts/pull';
import { Slide } from './arts/slide';
import { Stop } from './arts/stop';
import { Turn } from './arts/turn';
import { Rise, Snuff, Wedge, Yoke } from './arts/finishers';
import { HalfStep, Joint, Relay, Short, Stoop, Swerve, Toss } from './arts/forms';
import { Wrap } from './arts/wrap';
import type { MoveLayer } from './layer';
import { Weight } from './weight';

export const DT = M.tick;

/** What somebody with a mind of her own makes of a lesson, and whether anything moves her off her feet (src/moves/zhen.ts) */
export interface Taught { rooted?: boolean; /** Asked before a Wrap or a Turn keeps all of her still. False: another blade of hers is on its way, so only the one he met is his, and the other comes on time. Without it: yes */ mayHold?(): boolean; wrapped?(secs: number): void; /** he went under her blow, and she lost him */ under?(): void; fooled?(): void; stopped?(): void; /** sent half round, or pulled round: her back is to him for so long (s) */ turned?(secs: number): void; /** a blow with all of him in it is on its way */ drawn?(): void; /** she struck him in the middle of his own heavy blow, and it came on */ broken?(): void; /** a second form or a finisher has left nothing in front of her for so long (s) */ bared?(secs: number): void; /** his blade came up from under hers */ lifted?(): void }
export const mindOf = (f: Foe): Taught => (f.mind ?? {}) as Taught;

/** what he may do; src/moves/school.ts is one */
export interface Knows { does(id: string): boolean }

export type MoveEvent =
  /** what he holds is all there from now on: the Draw may go, the Listen hears */
  | { type: 'full'; id: string }
  /** he did it, to this one if it was to anybody */
  | { type: 'did'; id: string; foe: Foe | null; at: Vec }
  /** and the blow it opened got home; `first`: for the first time */
  | { type: 'lands'; id: string; foe: Foe; first: boolean }
  /** a stance taken up or let go: the planted blade, and the listening one */
  | { type: 'stance'; id: 'stop' | 'listen' | null };

/** the press as the arts see it */
export interface Press {
  /** (an art that is still making up its mind about a press may put a hand over it, for this tick) */
  c: FightControls;
  /** the way the stick points in the world, or null when it is let go */
  stick: number | null;
  look: Look;
}
/** one lesson */
export interface Art {
  readonly id: string;
  /** what to press, for the once that it may be shown (moves/hints.ts) */
  readonly button: Action;
  /** he is in it, and the fighter gets no buttons until it is over */
  readonly busy?: boolean;
  hands?(p: Press): void;
  meets?(tell: Tell, mul: number, d: Vec, heavy: boolean): boolean;
  after?(): void;
  /** would it work now? */
  chance?(): boolean;
  /** a second lesson in the same hands, on the same button */
  readonly also?: { readonly id: string; chance(): boolean };
}

const STILL: FightControls = { move: { x: 0, y: 0 }, isHeld: () => false, heldFor: () => 0, consume: () => false };
export class Moves implements MoveLayer {
  private readonly ears: ((e: MoveEvent) => void)[] = [];
  // A lesson may be lent for a single encounter in the long-lived city fight.
  // Unsubscribe its arts when it ends, leaving the permanent school untouched.
  private readonly ends: (() => void)[] = [];
  listen(f: (e: FightEvent) => void): void { this.ends.push(this.fight.on(f)); }
  end(): void { for (const off of this.ends.splice(0)) off(); }
  readonly arts: readonly Art[];
  /** what he has done, since this began */
  readonly found = new Set<string>();
  private readonly weight: Weight;
  constructor(readonly fight: Fight, readonly knows: Knows) {
    this.arts = [new Rise(this), new Yoke(this), new Wedge(this), new Snuff(this), new Short(this), new Toss(this), new Joint(this), new HalfStep(this), new Swerve(this), new Relay(this), new Stoop(this), new Slide(this), new Stop(this), new Wrap(this), new FalseCut(this), new Break(this), new Turn(this), new Change(this), new Pull(this), new Drop(this), new Draw(this), new Inch(this)];
    this.weight = new Weight(this, fight);
  }
  on(f: (e: MoveEvent) => void): void { this.ears.push(f); }
  emit(e: MoveEvent): void { for (const f of this.ears) f(e); }
  did(id: string, foe: Foe | null = null): void {
    this.found.add(id);
    this.emit({ type: 'did', id, foe, at: { ...this.fight.hero.pos } });
  }

  /** somebody has his sword (Brother Shek, who does it to him first): for so long (s) he strikes nothing, and may only walk or dodge */
  bound = 0;
  bind(secs: number): void { this.bound = secs; const f = this.fight.fighter; f.act = null; f.counter = 0; f.parrying = 0; }

  // ---------------------------------------------------------------- what the fight asks
  hands(c: FightControls, look: Look): FightControls {
    if ((this.bound -= DT) > 0) return { move: { x: c.move.x * 0.35, y: c.move.y * 0.35 }, isHeld: (a) => a === 'dodge' && c.isHeld(a), heldFor: () => 0, consume: (a, b) => a === 'dodge' && this.bound < 0.5 && c.consume(a, b) };
    const l = Math.hypot(c.move.x, c.move.y), s = Math.sin(look.yaw), k = Math.cos(look.yaw);
    const p: Press = { c, look, stick: l > 0.3 ? Math.atan2(-s * c.move.y + k * c.move.x, -k * c.move.y - s * c.move.x) : null };
    for (const a of this.arts) { a.hands?.(p); if (a.busy) return STILL; }
    return p.c;
  }
  after(): void { this.weight.after(); this.lands(); for (const a of this.arts) a.after?.(); }
  meets(tell: Tell, mul: number, d: Vec, heavy: boolean): boolean { return this.arts.some((a) => a.meets?.(tell, mul, d, heavy) ?? false); }
  /** (out of the umbrella it is the Stoop, and not this) */
  may(what: 'drop'): boolean { return this.fight.hero.st !== 'glide' && (this.knows.does(what) || this.knows.does('stoop')); }

  // ---------------------------------------------------------------- what the arts share
  /** on his feet with a blade in his hand, and in no blow, or far enough through one for the next */
  get ready(): boolean {
    const { fighter: f, hero: h } = this.fight, a = f.act;
    return f.alive && !f.paired && !f.plunge && !f.floored && f.drawn === 'melee' && h.st === 'move' && h.grounded && (!a || a.t >= a.move.next);
  }
  /** round him that way: which way is it, and how far to its skin */
  to(f: Foe): { yaw: number; d: number; gap: number } {
    const p = this.fight.hero.pos, x = f.pos.x - p.x, z = f.pos.z - p.z, d = Math.hypot(x, z);
    return { yaw: Math.atan2(x, z), d, gap: d - f.kind.radius };
  }
  /** the one of these he most means: near, and near the way he points, or looks */
  pick(from: number, to: number, way: number | null, within: number): Foe | null {
    const yaw = way ?? this.fight.look.yaw + Math.PI;
    let best: Foe | null = null, bs = Infinity;
    for (const f of this.fight.foes) {
      if (!f.open || Math.abs(f.pos.y - this.fight.hero.pos.y) > 1.2 || this.fight.hidden(f)) continue;
      const t = this.to(f), off = Math.abs(angDiff(yaw, t.yaw)), s = t.gap + off * 1.4;
      if (t.gap < from || t.gap > to || off > within || s >= bs || !this.fight.clear(this.fight.fighter.eye, f.chest)) continue;
      best = f; bs = s;
    }
    return best;
  }
  /** the next blow that is on its way, of those that `which` lets through */
  coming(which: (t: Tell, left: number) => boolean): Tell | null {
    let best: Tell | null = null;
    for (const t of this.fight.director.tells) if (!t.struck && !t.cancelled && !t.attack.feint && t.attack.mul > 0 && t.foe.open && which(t, t.strikeAt - this.fight.time) && (!best || t.strikeAt < best.strikeAt)) best = t;
    return best;
  }
  /** he begins this blow now, this way */
  swing(move: Move, yaw: number, lunge = 0): void {
    const { fighter: f } = this.fight;
    f.act = { move, weapon: f.melee, t: 0, late: 0, yaw, lunge, hit: new Set(), arc: move.arc };
    this.fight.emit({ type: 'swing', weapon: f.melee, move: move.id, heavy: !!move.heavy });
  }
  /** a cut that goes to one, and not from where he stands: round to her left by so much (rad) */
  private side: { act: NonNullable<Fight['fighter']['act']>; foe: Foe; turn: number } | null = null;
  swingAt(move: Move, foe: Foe, lunge: number, turn: number): void {
    this.swing(move, this.to(foe).yaw, lunge);
    const act = this.fight.fighter.act!;
    act.hit.add(foe); // (the ordinary cut would come from the front: this one lands by itself, below)
    this.side = { act, foe, turn };
  }
  private lands(): void {
    const s = this.side, { fighter: f } = this.fight;
    if (!s) return;
    if (f.act !== s.act) { this.side = null; return; }
    const { act: { move, t, weapon }, foe } = s;
    if (t < move.wind) return;
    this.side = null;
    const to = this.to(foe);
    if (!foe.open || to.gap > move.reach || !this.fight.clear(f.eye, foe.chest) || (!move.heavy && foe.slips())) return;
    // it goes the way of a cut from there: from her left it goes to her right
    const way = to.yaw + s.turn, sharp = f.edge > 0 ? RULES.slipMul : 1;
    f.edge = 0;
    f.land(foe, { weapon, move: move.id, base: WEAPONS[f.melee].base, mul: move.mul * sharp, poise: move.poise, knock: move.knock, heavy: !!move.heavy, stop: move.stop, dx: Math.sin(way), dz: Math.cos(way), at: foe.chest });
  }
  /** a light press: his own, or one that the fighter has kept for him since the last cut */
  lightly(c: FightControls): boolean { return this.kept(['attack']) || this.pressed(c, 'attack'); }
  /** a heavy one, and the hold that is one where a single button is both */
  heavily(c: FightControls): boolean { return this.ready && (this.kept(['heavy', 'launch']) || this.pressed(c, 'heavy')); }
  private kept(which: readonly string[]): boolean {
    const f = this.fight.fighter as unknown as { queued: string | null };
    if (f.queued === null || !which.includes(f.queued)) return false;
    f.queued = null;
    return true;
  }
  /** a press that waited for its turn no longer than the fighter would let it */
  pressed(c: FightControls, a: Action): boolean { return c.consume(a, RULES.buffer); }
}

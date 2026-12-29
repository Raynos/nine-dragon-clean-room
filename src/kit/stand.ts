// He holds one spot (K2): a doorway (M3, M4), nine metres of floor (M11), one step (M6), the middle of a bridge (M17). A
// mission says where the line is and which way he looks from it, and sends whoever is to come through `send`. Then:
//   - whoever comes wants to get past him, not only at him. Two (or `front`) fight; the rest stand in ranks behind them;
//   - a gap he leaves is used: he is out of the doorway, too far along the floor, or on his back. In a gap he fills nobody
//     passes, though nothing but he is in it;
//   - a hard blow he does not stop drives him one step back: a step, of one length, and he stands. One he stops drives the
//     other man back into the ones behind him;
//   - who gets past goes for what is behind (`goods`), needs a moment to pick it up, and drops it when he is cut.
// It counts, and says what happened; what is won or lost by it is the mission's own.
import type { Tell } from '../combat/events';
import type { Fight } from '../combat/fight';
import type { FightControls } from '../combat/fighter';
import type { Look } from '../actors/mover';
import type { Vec } from '../core/hook';
import { clamp } from '../core/rng';
import type { Foe } from '../foes/foe';
import { OWN, send } from '../foes/kinds';
import type { Grip, Mind, OwnKind } from '../foes/mind';
import { M } from '../metrics';
import type { MoveLayer } from '../moves/layer';

export const STAND = {
  /** one step back: so long (m), in so many seconds. A man's own step, so that his feet can do it */
  step: 0.7, secs: 0.34,
  /** from this knock on a blow moves him */
  moves: 5,
  /** whoever is this far behind him, or behind the line, is past (m) */
  past: 0.9,
  /** ... and through a doorway already this far, once he is round its frame: he stands by the wall inside, and has only to turn (m) */
  round: 0.4,
  /** he fills this much to either side of him (m) */
  fills: 0.95,
  /** ... and nobody is pressed closer to him than this, from skin to skin (m): the ones behind push, and he is no gap in the air */
  arm: 0.18, holds: 9,
  /** between two tries to get by, whoever tries (s) */
  tries: 1.6,
  /** the ranks: from him to the first of them, and from one to the next (m) */
  waits: 3.1, rank: 1.15,
  /** to pick something up (s); and a cut makes them fight for so long before they think of it again */
  takes: 2.2, minds: 1.6,
  /** the lens for it: close behind him, through the door with him: past its side or over its top there is only wall. (The fight's own framing backs off to show everybody, and in a small room that is into the far corner) */
  shot: { tilt: -0.2, boom: 0.68, rise: 0.3, side: -0.05 },
  /** from outside, beside the frame, so that the blow he stops is seen: this far round from behind him (rad), where the line to him just clears the wall */
  beside: 2.15,
  /** on a long narrow one: low and close behind him, and whoever comes is a wall */
  low: { tilt: 0.05, boom: 0.72, rise: -0.15, side: 0 },
  /** a stopped man goes back into these (m), and they reel (s) */
  into: 1.9, reels: 0.55, back: 3.6,
} as const;

export interface StandPlan {
  /** the middle of the line, and the way he looks from it (a yaw): out, to where they come from */
  at: Vec; out: number;
  /** from the middle to either end of it */
  wide: number;
  /** so many steps he may be driven back before it is lost; Infinity: he is never driven far enough */
  steps?: number; step?: number;
  /** how many may be at him at once */
  front?: number;
  /** does this blow move him? A hard one does (STAND.moves) */
  moves?: (t: Tell) => boolean;
  /** between two tries to get by (s), and to how far to either side of him nobody tries (m): on a long line his blade reaches */
  tries?: number; fills?: number;
  /** what is behind him that they want. None: they go straight on to `inside`, and are gone */
  goods?: readonly Vec[]; inside?: Vec;
}
export type StandEvent =
  | { type: 'stopped'; foe: Foe; /** so many since it began */ n: number; heavy: boolean; into: number }
  | { type: 'back'; given: number }
  | { type: 'past'; foe: Foe; n: number }
  | { type: 'in' | 'takes' | 'drops' | 'away'; foe: Foe; good?: number }
  | { type: 'lost' };

/** where they keep themselves to: how a fence round him, and one of his lessons, get on */
const EDGE = 0.35;

export class Stand {
  readonly step: number; readonly steps: number; readonly front: number; readonly fills: number; readonly tries: number;
  stopped = 0; past = 0; lost = false;
  /** steps he was driven, all together */
  driven = 0;
  /** who has which of the goods in his hands, and which are gone */
  readonly holds: (Foe | 'gone' | null)[];
  readonly goods: Vec[];
  tryT = 1.6;
  private readonly ears: ((e: StandEvent) => void)[] = [];
  private readonly s: number; private readonly c: number;
  private order: Foe[] = [];
  private on = true;
  private readonly deaf: () => void;
  constructor(readonly fight: Fight, readonly plan: StandPlan) {
    this.s = Math.sin(plan.out); this.c = Math.cos(plan.out);
    this.step = plan.step ?? STAND.step; this.steps = plan.steps ?? Infinity; this.front = plan.front ?? 2;
    this.fills = plan.fills ?? STAND.fills; this.tries = plan.tries ?? STAND.tries;
    this.goods = (plan.goods ?? []).map((g) => ({ ...g })); this.holds = this.goods.map(() => null);
    this.deaf = fight.on((e) => {
      if (!this.on) return;
      if (e.type === 'parry' && e.near && this.rel(e.tell.foe.pos).out > -STAND.past) this.stops(e.tell, e.precise);
      if (e.type === 'hurt' && (plan.moves ?? ((t) => t.attack.heavy === true || (t.attack.knock ?? 0) >= STAND.moves))(e.tell)) this.drives();
    });
  }
  onEvent(f: (e: StandEvent) => void): void { this.ears.push(f); }
  private emit(e: StandEvent): void { for (const f of this.ears) f(e); }
  /** it is over: nobody is counted any more, and nobody wants past */
  end(): void { this.on = false; this.deaf(); }

  /** as he sees it from the line: how far out, and how far to his left */
  rel(p: { x: number; z: number }): { out: number; side: number } {
    const x = p.x - this.plan.at.x, z = p.z - this.plan.at.z;
    return { out: x * this.s + z * this.c, side: x * this.c - z * this.s };
  }
  spot(out: number, side: number): Vec { const { at } = this.plan; return { x: at.x + this.s * out + this.c * side, y: at.y, z: at.z + this.c * out - this.s * side }; }
  /** steps he has given, wherever he went back by himself or was driven */
  get given(): number { return Math.max(0, -this.rel(this.fight.hero.pos).out) / this.step; }
  /** the line goes back with him, as far as he may be driven */
  get line(): number { return -Math.min(this.given, this.steps === Infinity ? 2 : this.steps) * this.step; }
  /** is he up, and near enough to the line for it to be held at all? */
  get held(): boolean { const f = this.fight.fighter, r = this.rel(this.fight.hero.pos); return f.alive && !f.floored && Math.abs(r.out - this.line) < 1.6 && Math.abs(r.side) < this.plan.wide + 0.6; }
  /** a way past him, as far to the side as they need: none while he fills it */
  gap(near: number): number | null {
    const h = this.rel(this.fight.hero.pos), w = Math.max(0, this.plan.wide - 0.4), all = [-w, -w / 2, 0, w / 2, w].filter((s) => !this.held || Math.abs(s - h.side) > this.fills);
    return all.length ? all.sort((a, b) => Math.abs(a - near) - Math.abs(b - near))[0] : null;
  }
  shut(side: number): boolean { return this.held && Math.abs(side - this.rel(this.fight.hero.pos).side) <= this.fills; }

  private stops(t: Tell, precise: boolean): void {
    this.stopped++;
    const heavy = t.attack.heavy === true, f = t.foe, from = this.rel(f.pos);
    let into = 0;
    // the push goes down the whole of them
    if (heavy || precise) {
      const go = (o: Foe, v: number): void => { if ((o.mind as { rooted?: boolean } | null)?.rooted) return; o.vel.x = this.s * v; o.vel.z = this.c * v; };
      go(f, STAND.back);
      for (const o of this.fight.foes) {
        const r = this.rel(o.pos), d = r.out - from.out;
        if (o === f || !o.open || !o.grounded || d < -0.2 || d > STAND.into * (heavy ? 2 : 1) || Math.abs(r.side - from.side) > 0.9) continue;
        o.reel(STAND.reels, true); go(o, STAND.back * 0.8); into++;
      }
    }
    this.emit({ type: 'stopped', foe: f, n: this.stopped, heavy, into });
  }
  private drives(): void {
    const { fighter: f } = this.fight;
    // (flat on his back he slides no further: that is the fall's own)
    if (!f.alive || f.floored || !f.step(this.plan.out + Math.PI, this.step, STAND.secs)) return;
    this.driven++;
    this.emit({ type: 'back', given: this.given + 1 });
  }

  /** Once a tick, after the fight. */
  tick(): void {
    if (!this.on) return;
    this.tryT -= M.tick;
    this.order = this.fight.foes.filter((f) => f.open && f.alive && f.awake && !(f as Marked).past).sort((a, b) => this.rel(a.pos).out - this.rel(b.pos).out);
    this.solid();
    // (whatever he is about just then: one who followed him in, blow by blow, stood behind him and was nowhere)
    for (const f of this.order) if (this.isPast(f)) this.went(f, 'past');
    if (!this.lost && this.given >= this.steps - 0.02) { this.lost = true; this.emit({ type: 'lost' }); }
  }
  /** behind the line, or in the room beside the door while he stands in it again */
  private isPast(f: Foe): boolean {
    const { out, side } = this.rel(f.pos), { wide } = this.plan, by = Math.abs(side); if (by >= wide + 1.5) return false;
    return out < this.line - STAND.past || (wide < 1 && by > wide && /* (the frame stays where it is when he gives way) */ out < -STAND.round && this.rel(this.fight.hero.pos).out > out);
  }
  /** He is there: who is pressed up against him from outside stops, and is not pushed through him by the rest */
  private solid(): void {
    if (!this.held) return;
    const h = this.rel(this.fight.hero.pos);
    for (const f of this.order) {
      const r = this.rel(f.pos), least = f.kind.radius + M.bodyRadius + STAND.arm, in_ = least - (r.out - h.out);
      if (in_ <= 0 || r.out < h.out - 0.3 || !f.grounded || Math.abs(r.side - h.side) > (this.plan.wide < 1 ? this.fills : Math.min(this.fills, STAND.fills))) continue;
      const v = f.vel.x * this.s + f.vel.z * this.c, more = Math.max(0, in_ * STAND.holds - v);
      f.vel.x += this.s * more; f.vel.z += this.c * more;
    }
  }
  /** he makes up his mind as if only the front were there */
  alone(f: Foe, own: () => boolean): boolean {
    const { fight } = this, all = fight.foes, rear = new Set(this.order.slice(this.front));
    if (!rear.size || rear.has(f)) return own();
    fight.foes = all.filter((o) => !rear.has(o));
    const here = fight.foes, was = here.length;
    try { return own(); } finally { fight.foes = here.length === was ? all : [...here, ...rear]; }
  }
  /** his place in the crowd: 0 is the nearest */
  place(f: Foe): number { const i = this.order.indexOf(f); return i < 0 ? 0 : i; }
  /** @internal: from the ones who come */
  went(f: Foe, what: 'past' | 'in' | 'takes' | 'drops' | 'away', good?: number): void {
    if (what === 'past') { (f as Marked).past = true; this.emit({ type: 'past', foe: f, n: ++this.past }); }
    else this.emit({ type: what, foe: f, good });
  }

  /** One of the kinds of src/foes/kinds, who wants past */
  send(id: string, level: number, at: Vec, o: Parameters<typeof send>[4] = {}): Foe {
    const kind = OWN[id];
    if (!kind) throw new Error(`no such kind of foe: ${id}`);
    const f = this.fight.spawn('cleaver_boy', level, at, { facing: this.plan.out + Math.PI, committed: true, ...o, own: this.wants(kind) });
    f.wake();
    return f;
  }
  /** the same kind, with that on top of its own mind */
  wants(kind: OwnKind): OwnKind {
    return { ...kind, mind: (f, b) => {
      const own = kind.mind(f, b), mine = Object.create(own) as Mind, by = new Presses(this, f, b);
      mine.fight = () => by.fight(() => own.fight?.() ?? false);
      // (whoever is at him does not stand about, src/foes/idle.ts; whoever waits in the ranks, or has come for something, does)
      Object.defineProperty(mine, 'restless', { get: () => by.presses });
      return mine;
    } };
  }

  /** He may not leave it (M6: "he may not leave the step"): nothing he presses takes him off it, and a blow still does. Undo with what it gives back */
  fence(r = 0.5): () => void {
    const { fight } = this, was = fight.moves, never = new Set(['dodge', 'jump', 'grapple']);
    const keeps = (c: FightControls, look: Look): FightControls => {
      const s = Math.sin(look.yaw), k = Math.cos(look.yaw), h = this.rel(fight.hero.pos), out = h.out - this.line;
      const x = k * c.move.x - s * c.move.y, z = -s * c.move.x - k * c.move.y;
      let o = x * this.s + z * this.c, d = x * this.c - z * this.s;
      const room = (at: number, way: number): number => clamp((r - at * Math.sign(way)) / EDGE, 0, 1);
      o *= room(out, o); d *= room(h.side, d);
      const wx = this.s * o + this.c * d, wz = this.c * o - this.s * d;
      return { move: { x: k * wx - s * wz, y: -s * wx - k * wz }, isHeld: (a) => !never.has(a) && c.isHeld(a), heldFor: (a) => (never.has(a) ? 0 : c.heldFor(a)), consume: (a, b) => !never.has(a) && c.consume(a, b) };
    };
    const layer: MoveLayer = { fences: was ?? null, hands: (c, look) => { const m = keeps(c, look); return was?.hands(m, look) ?? m; }, after: (look) => was?.after(look), meets: (t, m, d, h) => was?.meets(t, m, d, h) ?? false, may: (w) => was?.may(w) ?? true };
    fight.moves = layer;
    return () => { if (fight.moves === layer) fight.moves = was; };
  }
}
type Marked = Foe & { past?: boolean };

/** On top of a foe's own mind: he wants to get past. */
class Presses {
  /** going by, on this side; and until when */
  private side: number | null = null; private until = 0;
  private good = -1; private takeT = 0;
  constructor(private readonly on: Stand, private readonly f: Foe, private readonly b: Grip) {}
  private get now(): number { return this.f.fight.time; }
  /** he is one of those in front, and has nothing on his mind but the man in the way */
  get presses(): boolean { return !(this.f as Marked).past && this.side === null && this.on.place(this.f) < this.on.front; }
  fight(own: () => boolean): boolean {
    const { on, f, b } = this, r = on.rel(f.pos), h = f.fight.hero.pos;
    if ((f as Marked).past) return this.inside(own);
    const i = on.place(f), hot = this.now - f.hurtAt < STAND.minds;
    // through, while there is a way
    if (this.side !== null) {
      if (hot || this.now > this.until || on.shut(this.side)) this.side = null;
      else { b.face(on.spot(-4, this.side), 9); b.go(on.spot(Math.min(r.out - 1, on.line - 1.8), this.side), f.kind.speed * 1.15); return true; }
    }
    if (!hot && on.tryT <= 0 && i < Math.max(on.front, 3)) {
      const to = on.gap(r.side);
      if (to !== null) { on.tryT = on.tries; this.side = to; this.until = this.now + 4; return true; }
    }
    // (those in the ranks are no part of what the front does together: a wall of shields follows its first man, wherever he is)
    if (i < on.front) return on.alone(f, own);
    // in the ranks: behind the ones in front, looking over their shoulders
    const back = i - on.front, row = Math.floor(back / 2), w = Math.min(on.plan.wide, 0.75 + 0.75 * Math.floor(on.plan.wide / 2)), to = on.spot(on.line + STAND.waits + row * STAND.rank, back % 2 ? w * 0.6 : -w * 0.6), d = Math.hypot(to.x - f.pos.x, to.z - f.pos.z);
    b.face(h, 5);
    if (d > 0.35) b.go(to, Math.min(f.kind.speed, 0.8 + d * 1.6));
    return true;
  }
  private inside(own: () => boolean): boolean {
    const { on, f, b } = this, hot = this.now - f.hurtAt < STAND.minds, { goods, holds } = on;
    // away with it: out the way he came
    if (this.good >= 0 && holds[this.good] === f) {
      if (hot) { holds[this.good] = null; goods[this.good] = { x: f.pos.x, y: on.plan.at.y, z: f.pos.z }; on.went(f, 'drops', this.good); this.good = -1; return own(); }
      const out = on.rel(f.pos).out;
      goods[this.good] = { ...f.pos, y: f.pos.y + 0.9 };
      if (out > 8) { holds[this.good] = 'gone'; on.went(f, 'away', this.good); f.fight.remove(f); return true; }
      b.face(on.spot(12, 0), 9); b.go(on.spot(9, clamp(on.rel(f.pos).side, -on.plan.wide, on.plan.wide)), f.kind.speed);
      return true;
    }
    if (hot) { this.takeT = 0; return own(); }
    if (!goods.length) {
      const to = on.plan.inside ?? on.spot(-6, 0);
      if (Math.hypot(to.x - f.pos.x, to.z - f.pos.z) < 1) { on.went(f, 'in'); f.fight.remove(f); return true; }
      b.face(to, 9); b.go(to, f.kind.speed); return true;
    }
    let best = -1, bd = Infinity;
    goods.forEach((g, i) => { const d = Math.hypot(g.x - f.pos.x, g.z - f.pos.z); if (holds[i] === null && d < bd) { bd = d; best = i; } });
    if (best < 0) return own();
    b.face(goods[best], 9);
    if (bd > 0.9) { this.takeT = 0; b.go(goods[best], f.kind.speed); return true; }
    if ((this.takeT += M.tick) >= STAND.takes) { this.takeT = 0; this.good = best; holds[best] = f; on.went(f, 'takes', best); }
    return true;
  }
  /** 0 to 1: how nearly he has it in his hands */
  get taking(): number { return this.takeT / STAND.takes; }
}

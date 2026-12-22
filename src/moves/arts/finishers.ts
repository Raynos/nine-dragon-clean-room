// The four finishers, which take no lesson's place. All of them are the heavy button, but for the Snuff, and none of them comes
// but in its own moment: after three light cuts, straight out of a dodge, with a wall behind them, and before they have seen him.
import { WEAPONS, type Move } from '../../combat/data';
import { DT, mindOf, type Art, type Moves, type Press } from '../moves';
import type { Foe } from '../../foes/foe';

export const YOKE = {
  move: { id: 'yoke', wind: 0.24, active: 0.12, next: 0.72, end: 0.95, commit: [0.12, 0.42], reach: 3.1, arc: 360, mul: 2.2, poise: 5, lunge: 0, knock: 10, stop: 9, heavy: true, stamina: 24 } as Move,
  /** so many light cuts first, each no longer after the last than this (s) */
  cuts: 3, within: 1.2,
} as const;
/** The Yoke (Luk): once all the way round with the sword out, and everybody in reach goes back */
export class Yoke implements Art {
  readonly id = 'yoke'; readonly button = 'heavy';
  private n = 0; private last = -9; private turn: { act: object; from: number } | null = null;
  constructor(private readonly m: Moves) {
    m.fight.on((e) => {
      if (e.type !== 'swing') return;
      const light = !e.heavy && WEAPONS[m.fight.fighter.melee].lights.some((l) => l.id === e.move) || e.move === 'change' || e.move === 'relay' || e.move === 'inch';
      this.n = light ? (m.fight.time - this.last < YOKE.within ? this.n + 1 : 1) : 0; this.last = m.fight.time;
    });
  }
  private get due(): boolean { return this.n >= YOKE.cuts && this.m.fight.time - this.last < YOKE.within; }
  chance(): boolean { return this.due && this.m.pick(-1, YOKE.move.reach, null, Math.PI) !== null; }
  hands(p: Press): void {
    const { fighter: f, hero: h } = this.m.fight;
    if (!this.due || f.finish || !this.m.knows.does('yoke') || h.stamina < YOKE.move.stamina! || !this.m.heavily(p.c)) return;
    h.stamina -= YOKE.move.stamina!; this.n = 0;
    this.m.swing(YOKE.move, h.facing);
    this.turn = { act: f.act!, from: h.facing };
    this.m.did('yoke');
  }
  /** (the whole of him goes round, and not only his hips) */
  after(): void {
    const t = this.turn, a = this.m.fight.fighter.act;
    if (!t) return;
    if (a !== t.act) { this.turn = null; return; }
    const { wind, active } = YOKE.move, u = Math.min(1, Math.max(0, (a!.t - wind * 0.5) / (wind * 0.5 + active + 0.1)));
    a!.yaw = this.m.fight.hero.facing = t.from + Math.PI * 2 * u * u * (3 - 2 * u);
  }
}

export const RISE = {
  move: { id: 'rise', wind: 0.16, active: 0.08, next: 0.42, end: 0.62, reach: 2.6, arc: 110, mul: 2, poise: 5, lunge: 2.4, knock: 0, stop: 9, heavy: true, lift: 10.5, stamina: 20 } as Move,
  /** how long after a dodge he is still low enough for it (s) */
  within: 0.35,
} as const;
/** The Rise (Tsang): he comes up out of a dodge with the blade before him, under whatever they hold up, and they go up with it */
export class Rise implements Art {
  readonly id = 'rise'; readonly button = 'heavy';
  private since = 9; private run: { act: object; done: Set<Foe> } | null = null;
  constructor(private readonly m: Moves) { m.on((e) => { if (e.type === 'did' && (e.id === 'slide' || e.id === 'half-step' || e.id === 'swerve')) this.since = 0; }); }
  /** (all round him: a dodge at somebody goes past them) */
  private get foe(): Foe | null { return this.m.pick(-1, RISE.move.reach + RISE.move.lunge, null, 4); }
  chance(): boolean { return this.since < RISE.within && this.foe !== null; }
  hands(p: Press): void {
    const { fighter: f, hero: h } = this.m.fight;
    if (h.st === 'dodge') this.since = 0; else this.since += DT;
    if (this.since > RISE.within || f.finish || !this.m.knows.does('rise') || h.stamina < RISE.move.stamina!) return;
    const foe = this.foe;
    if (!foe || !this.m.heavily(p.c)) return;
    h.stamina -= RISE.move.stamina!; this.since = 9;
    const to = this.m.to(foe);
    this.m.swing(RISE.move, to.yaw, Math.max(0, Math.min(RISE.move.lunge, to.gap - 1.3)));
    this.run = { act: f.act!, done: new Set() };
    this.m.did('rise', foe);
  }
  after(): void {
    const r = this.run, a = this.m.fight.fighter.act;
    if (!r) return;
    if (a !== r.act) { this.run = null; return; }
    for (const f of a!.hit) {
      if (r.done.has(f)) continue;
      r.done.add(f);
      // (the fighter lifts whoever has no guard. This one goes up behind the shield)
      const { yaw } = this.m.to(f);
      if (f.open && f.st !== 'air' && !f.kind.heavy && !mindOf(f).rooted) f.hurl(Math.sin(yaw) * 1.4, Math.cos(yaw) * 1.4, RISE.move.lift!);
      mindOf(f).lifted?.();
    }
  }
}

export const SNUFF = {
  move: { id: 'snuff', wind: 0.34, active: 0.06, next: 0.6, end: 0.8, commit: [0.2, 0.4], reach: 2, arc: 60, mul: 0, poise: 0, lunge: 1.2, knock: 0, stop: 0 } as Move,
  /** how near he must have come (m, to their skin), and what it takes of somebody who is more than one of many (share of the whole) */
  near: 1.7, strong: 0.6,
} as const;
/** The Snuff (Fok): one cut at somebody who has not seen him, as slow as pinching out a wick, and nobody else hears it */
export class Snuff implements Art {
  readonly id = 'snuff'; readonly button = 'attack';
  private run: { act: object; foe: Foe } | null = null;
  constructor(private readonly m: Moves) {}
  private get foe(): Foe | null {
    const { m } = this;
    let best: Foe | null = null, bd: number = SNUFF.near;
    for (const f of m.fight.foes) { const d = m.to(f).gap; if (!f.awake && f.open && f.grounded && !f.boss && d < bd && Math.abs(f.pos.y - m.fight.hero.pos.y) < 0.6 && m.fight.clear(m.fight.fighter.eye, f.chest)) { bd = d; best = f; } }
    return best;
  }
  chance(): boolean { return this.m.ready && this.foe !== null; }
  hands(p: Press): void {
    if (!this.m.ready || !this.m.knows.does('snuff')) return;
    const foe = this.foe;
    if (!foe || (!this.m.pressed(p.c, 'attack') && !this.m.heavily(p.c))) return;
    const to = this.m.to(foe);
    this.m.swing(SNUFF.move, to.yaw, Math.max(0, Math.min(SNUFF.move.lunge, to.gap - 0.9)));
    // (nobody but him is touched by it: it lands by itself, below)
    const a = this.m.fight.fighter.act!; for (const f of this.m.fight.foes) a.hit.add(f);
    this.run = { act: a, foe };
    this.m.did('snuff', foe);
  }
  after(): void {
    const r = this.run, { fight } = this.m, a = fight.fighter.act;
    if (!r) return;
    if (a !== r.act) { this.run = null; return; }
    if (a!.t < SNUFF.move.wind) return;
    this.run = null;
    const { foe } = r, to = this.m.to(foe), dx = Math.sin(to.yaw), dz = Math.cos(to.yaw);
    if (!foe.open || to.gap > SNUFF.move.reach) return;
    // (a blow wakes a whole house. Not this one)
    const dens = fight.dens as { alarm(f: Foe): void }, all = foe.rank === 'common';
    dens.alarm = () => { /* quiet */ };
    let got; try { got = foe.hit({ amount: all ? foe.hp : foe.maxHp * SNUFF.strong, poise: 0, knock: 0, heavy: true, dx, dz, finish: true }); } finally { delete (dens as Partial<typeof dens>).alarm; }
    if (!got.killed) foe.wake();
    fight.freeze(5, foe);
    fight.emit({ type: 'hit', hit: { foe, weapon: a!.weapon, move: SNUFF.move.id, amount: got.amount, crit: true, behind: true, blocked: false, killed: got.killed, heavy: false, dx, dz, at: foe.chest, stop: 5 } });
  }
}

export const WEDGE = {
  move: { id: 'wedge', wind: 0.3, active: 0.08, next: 0.5, end: 0.8, commit: [0.2, 0.38], reach: 3, arc: 90, mul: 2, poise: 5, lunge: 2.4, knock: 0, stop: 9, heavy: true, stamina: 24 } as Move,
  /** a wall this near behind them (m, from their skin); how long they stay there (s) */
  wall: 1.1, beside: 0.8, pins: 2,
} as const;
/** The Wedge (Mak): with a wall behind them, the blow goes through the coat and into the wall. While the button is down he leans on it; let go, he is free, and they are not yet */
export class Wedge implements Art {
  readonly id = 'wedge'; readonly button = 'heavy';
  private run: { act: object; foe: Foe } | null = null;
  /** whoever is on the wall, for how long yet, and is he still leaning on it? */
  held: { foe: Foe; left: number; leans: boolean; act: object } | null = null;
  constructor(private readonly m: Moves) {}
  /** (behind them, or behind them and a little to one side: nobody lines himself up with a wall) */
  private walled(f: Foe): boolean { const { yaw } = this.m.to(f), c = f.chest; return [0, WEDGE.beside, -WEDGE.beside].some((a) => !!this.m.fight.phys.cast(c.x, c.y, c.z, Math.sin(yaw + a), 0, Math.cos(yaw + a), f.kind.radius + WEDGE.wall)); }
  private get foe(): Foe | null { const f = this.m.pick(-1, WEDGE.move.reach + 1, null, 1.2); return f && this.walled(f) && !mindOf(f).rooted ? f : null; }
  chance(): boolean { return this.m.ready && this.foe !== null; }
  hands(p: Press): void {
    const { fighter: f, hero: h } = this.m.fight, a = f.act, on = this.held;
    if (on?.leans) {
      if (a === on.act && on.left > 0 && on.foe.open && (p.c.isHeld('heavy') || p.c.isHeld('attack'))) a.t = Math.min(a.t, WEDGE.move.wind + WEDGE.move.active);
      else on.leans = false;
    }
    if (f.finish || !this.m.ready || !this.m.knows.does('wedge') || h.stamina < WEDGE.move.stamina!) return;
    const foe = this.foe;
    if (!foe || on || !this.m.heavily(p.c)) return;
    h.stamina -= WEDGE.move.stamina!;
    const to = this.m.to(foe);
    this.m.swing(WEDGE.move, to.yaw, Math.max(0, Math.min(WEDGE.move.lunge, to.gap - 1.1)));
    this.run = { act: f.act!, foe };
    this.m.did('wedge', foe);
  }
  after(): void {
    const { fight } = this.m, r = this.run, a = fight.fighter.act;
    if (r && a !== r.act) this.run = null;
    else if (r && a!.t >= WEDGE.move.wind) {
      this.run = null;
      if (r.foe.open && this.m.to(r.foe).gap < WEDGE.move.reach) {
        r.foe.hold(WEDGE.pins); mindOf(r.foe).bared?.(WEDGE.pins);
        this.held = { foe: r.foe, left: WEDGE.pins, leans: true, act: r.act };
      }
    }
    if (this.held && ((this.held.left -= DT) <= 0 || !this.held.foe.open)) this.held = null;
  }
}

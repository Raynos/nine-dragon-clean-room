// Zhen to practise on: her rules, and a plain body that keeps them. The real fights are another row's (P5); this is only so
// much of her as each lesson has to beat. `Guard` is the rules alone and knows no body: whoever builds her may take it.
import { angDiff, clamp, TAU } from '../core/rng';
import type { Attack } from '../foes/data';
import { M } from '../metrics';
import type { Blow, Foe } from '../foes/foe';
import type { Act, Grip, Mind, OwnKind, Shown } from '../foes/mind';

const rad = (deg: number): number => (deg / 360) * TAU;

export const ZHEN = {
  /** her sword covers all of her but this, round to her left (degrees from where she faces) */
  open: [60, 180],
  /** she turns so fast (rad/s), and half that for so long after a blow of her own (s) */
  turns: 3.2, spent: 0.7,
  /** out of a blow with all of her behind it she comes round this fast (rad/s) after whoever stepped aside, for so long (s). One who went under it she has lost */
  after: 9, follows: 0.7,
  /** while she turns her blade goes round her: it meets whatever is struck from nearer than this (m, from her middle), and only a point at full reach comes in behind it */
  round: 2.45,
  /** between two blows, at least (s) */
  rest: 0.45,
  /** waiting for him, she stands so far off (m) */
  off: 4.2, lets: 2.5,
  /** the point of her sword is up at least this long before any blow lands (s) */
  tip: 0.3,
} as const;

/** What her sword covers, how fast she comes round, and what takes the cover away. Yaws as everywhere: + is to her left. */
export class Guard {
  /** when her last blow landed; and until when her sword is held, or gone to a cut that never came, or beaten through. On the fight's clock: held, she does not count */
  private last = -9; private chase = -9; locked = -9; fooled = -9; through = -9;
  constructor(private readonly now: () => number) {}
  struck(): void { this.last = this.now(); }
  /** she goes round after him; `lost`: she does not */
  follows(): void { this.chase = this.now() + ZHEN.follows; }
  lost(): void { this.chase = -9; this.last = this.now(); }
  get since(): number { return this.now() - this.last; }
  get held(): boolean { return this.locked > this.now(); }
  get chasing(): boolean { return this.chase > this.now(); }
  get rate(): number { return this.chase > this.now() ? ZHEN.after : this.since < ZHEN.spent ? ZHEN.turns / 2 : ZHEN.turns; }
  /** may she begin another? */
  get ready(): boolean { return this.since >= ZHEN.rest && !this.held; }
  /** does a blow that comes from `from` (a yaw, from her) meet her sword, while she faces `facing`? */
  covers(facing: number, from: number): boolean {
    if (Math.max(this.locked, this.fooled, this.through) > this.now()) return false;
    const at = angDiff(facing, from);
    return !(at >= rad(ZHEN.open[0]) && at <= rad(ZHEN.open[1]));
  }
}

export type Cut = 'cut' | 'long' | 'turning' | 'shoulder' | 'robe';
export const CUTS: Readonly<Record<Cut, Attack & { unseen?: boolean }>> = {
  cut: { id: 'cut', name: 'A cut', strike: 'arc', from: [0, 3.2], wind: 0.55, recover: 0.5, cd: 0.6, mul: 0.8, reach: 2.9, arc: 100, knock: 1 },
  /** the back heel lifts and she breathes out; at full stretch she looks down. No parry stops it */
  long: { id: 'long', name: 'The long thrust', strike: 'arc', from: [1.6, 4.8], wind: 0.7, recover: 0.95, cd: 0.6, mul: 1.5, reach: 4.8, arc: 24, knock: 7, heavy: true },
  /** her shoulder plate dips, her back comes round, and the sword after it: while it winds up her open side is to him, just out of a step's safety */
  turning: { id: 'turning', name: 'The turning cut', strike: 'arc', from: [0, 3.4], wind: 0.5, recover: 0.5, cd: 0.6, mul: 1, reach: 2.4, inside: 1.1, arc: 360, knock: 4 },
  /** she drops her point and comes in behind her shoulder */
  shoulder: { id: 'shoulder', name: 'Her shoulder', strike: 'arc', from: [0, 2.6], wind: 0.5, recover: 0.7, cd: 0.6, mul: 0.9, reach: 1.7, arc: 110, lunge: 1.1, knock: 9, heavy: true },
  /** out of her sleeve: there is nothing to see of it but the point going up */
  robe: { id: 'robe', name: 'Under her robe', strike: 'arc', from: [0, 3.2], wind: 0.6, recover: 0.6, cd: 1.8, mul: 1, reach: 3, arc: 220, knock: 2, unseen: true },
};

export class Zhen implements Mind {
  readonly look: Shown & { tip: number } = { stance: 'stand', tip: 0 };
  readonly dogged = true;
  readonly guard: Guard;
  /** nothing makes her give ground */
  readonly rooted = true;
  readonly swivel = ZHEN.turns;
  constructor(private readonly f: Foe, private readonly b: Grip, private readonly does: readonly Cut[], /** she stands off with her point up, and lets him come */ private readonly waits = false) { this.guard = new Guard(() => f.fight.time); }
  tick(): void {
    const { f, look } = this, a = f.act, dt = 1 / 60;
    // the point goes up as she makes up her mind, and stays up until the blow has gone
    const up = !!a && !a.tell.struck && !a.a.feint;
    look.tip = clamp(look.tip + (up ? dt / 0.16 : -dt / 0.3), 0, 1);
    // (she comes round with the blow still in her)
    if (a?.tell.struck && this.guard.chasing) this.round();
    look.stance = up ? 'wind' : f.st === 'stagger' ? 'spent' : 'stand';
  }
  private round(): void { this.b.face(this.f.fight.hero.pos, this.guard.rate); }
  fight(): boolean {
    const { f, b } = this, h = f.fight.hero.pos, x = h.x - f.pos.x, z = h.z - f.pos.z, d = Math.hypot(x, z);
    this.round();
    // (waiting, she strikes nobody who is not in her reach)
    if (this.guard.ready && (!this.waits || d < ZHEN.lets)) for (const id of this.does) if (b.ask(id)) break;
    if (!f.act && d > (this.waits ? ZHEN.off : 2.5)) b.step(x / d, z / d, f.kind.speed); // towards him, or not at all
    return true;
  }
  aim(act: Act): boolean {
    const { f } = this;
    f.act!.tell.yaw = f.facing; act.tell.at = { ...f.pos };
    if (act.a.id === 'turning') {
      const h = f.fight.hero.pos, u = clamp((f.fight.time - act.tell.t0) / 0.24, 0, 1);
      this.faced ??= f.facing;
      f.facing = this.faced - rad(125) * u * u * (3 - 2 * u); this.to = Math.atan2(h.x - f.pos.x, h.z - f.pos.z);
    } else this.round();
    act.tell.yaw = f.facing;
    return true;
  }
  /** the way she faced when she began to turn, and the way he was */
  private faced: number | null = null; private to = 0;
  strike(act: Act): boolean {
    if (act.t <= 0) { this.guard.struck(); if (act.a.heavy && !this.missed) this.guard.follows(); this.missed = false; }
    if (this.faced !== null) { this.f.facing = this.to; this.faced = null; } // (right round, and her sword with her)
    return false;
  }
  blow(b: Blow) {
    // (`close`: her blade is going round her. Not when something has just gone through her sword: whoever was first with that, was first)
    const { f, guard } = this, still = { knock: 0 };
    if (b.drop) return still; // (her sword is in front of her, and not over her head)
    const h = f.fight.hero.pos, close = guard.through <= f.fight.time && f.act?.a.id === 'turning' && !f.act.tell.struck && Math.hypot(h.x - f.pos.x, h.z - f.pos.z) < ZHEN.round;
    if (!close && !guard.covers(f.facing, Math.atan2(-b.dx, -b.dz))) return still;
    f.fight.emit({ type: 'clang' });
    return { amount: 0, poise: 0, knock: 0, blocked: true };
  }
  /** he was already under her blow when it went */
  private missed = false;
  under(): void { this.guard.lost(); this.missed = !!this.f.act && !this.f.act.tell.struck; }
  slips(): boolean { return false; }
  private moving = false;
  /** The ordinary step. But where they touch, nothing of it goes away from him: anybody else makes room for a man who walks into them, and here it is he who stops. Nor does a blow of her own carry her backwards once she has turned. (On her feet and further off she goes where she likes: src/kit/exchange.ts.) */
  move(): boolean {
    if (this.moving) return false;
    const { f, b } = this, was = { ...f.pos }, { hero, fighter } = f.fight;
    const near = Math.hypot(hero.pos.x - was.x, hero.pos.z - was.z);
    this.moving = true; b.move(); this.moving = false;
    const x = hero.pos.x - f.pos.x, z = hero.pos.z - f.pos.z, d = Math.hypot(x, z), room = f.kind.radius + M.bodyRadius + 0.1;
    const touch = near < room, still = f.st === 'fight' && !f.act;
    if (d < 1e-3 || !f.grounded || (!touch && (still || (f.pos.x - was.x) * Math.sin(f.facing) + (f.pos.z - was.z) * Math.cos(f.facing) >= 0))) return true;
    const ux = x / d, uz = z / d, back = -((f.pos.x - was.x) * ux + (f.pos.z - was.z) * uz), pace = f.vel.x * ux + f.vel.z * uz;
    if (back > 0) b.put({ x: f.pos.x + ux * back, y: f.pos.y, z: f.pos.z + uz * back });
    if (pace < 0) { f.vel.x -= ux * pace; f.vel.z -= uz * pace; }
    if (d < room && Math.abs(hero.pos.y - f.pos.y) < 1.8 && !fighter.act && hero.st === 'move') {
      const into = Math.min(0, hero.vel.x * ux + hero.vel.z * uz), out = (room - d) * 6 - into;
      hero.vel.x += ux * out; hero.vel.z += uz * out;
    }
    return true;
  }
  // ---- what the lessons do to her
  /** her sword is held */
  wrapped(secs: number): void { this.guard.locked = this.f.fight.time + secs; }
  /** her blow was stopped dead, with all of her behind it: at full stretch she covers nothing */
  stopped(): void { this.guard.through = this.f.fight.time + 0.8; }
  /** her own swing took her round, or his line did: her back is to him */
  turned(secs: number): void { this.guard.through = this.f.fight.time + secs; }
  /** a blow he would not be talked out of goes through her sword as well; and one with all of him in it does, if she is waiting and not striking */
  broken(): void { this.guard.through = this.f.fight.time + 0.4; }
  drawn(): void { if (!this.f.act) this.guard.through = this.f.fight.time + 0.3; }
  /** she went for a cut that was not one */
  fooled(): void { this.guard.fooled = this.f.fight.time + 0.5; }
}

export const zhen = (does: readonly Cut[], waits = false): OwnKind => ({
  id: 'zhen-practice', family: 'zhen', name: 'Zhen', zh: '真', levels: [1, 20], outline: 'A long plain coat, one sword, and she does not move back.', asks: 'Watch the point of her sword.',
  hp: 60, speed: 2.4, keep: 2, poise: 60, radius: 0.34, height: 1.72, elite: true, strong: true,
  attacks: does.map((c) => CUTS[c]), mind: (f, b) => new Zhen(f, b, does, waits),
} as OwnKind);

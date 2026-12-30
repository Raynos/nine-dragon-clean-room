// One foe: senses, the way to the hero, its telegraphed attacks, and how it takes a beating. What it is
// comes from data.ts; where it may walk comes from a Nav; whether it may attack comes from the Director.
// No renderer: the arena draws what stands here, and the tests run it as it is.
import type { Fight } from '../combat/fight';
import { RULES } from '../combat/data';
import { foeHit, foeHp, overLevelTakes, restScale } from '../combat/balance';
import { bossPlan, type BossPlan } from '../combat/boss';
import type { Cause, Tell, Weak } from '../combat/events';
import type { Vec } from '../core/hook';
import { G_ENEMY, G_PLATFORM, G_WORLD, groups, type Capsule } from '../core/physics';
import { angDiff, clamp, TAU } from '../core/rng';
import { KILL_Y } from '../core/safe-ground';
import { BODY_C, M } from '../metrics';
import { hurtBy, landing } from '../move/falls';
import type { SafetyLine } from '../move/line';
import { afar, FOES, KINDS, type Attack, type Kind, type KindId } from './data';
import { IDLE, Restless } from './idle';
import { WHOLE, type Grip, type Mind, type OwnKind } from './mind';
import { GridNav, pathLength, type Nav, type Way } from './nav';
import { mindFor, variantKind, visitor, type VariantId } from './variants';
import { endless } from '../core/ends';

export type Rank = 'common' | 'rare' | 'elite' | 'boss';
export type FoeState = 'perch' | 'idle' | 'fight' | 'attack' | 'stagger' | 'broken' | 'down' | 'air' | 'home' | 'fallen' | 'dead';
export interface Blow {
  amount: number; poise: number; knock: number; heavy: boolean;
  /** unit, level: from the hero to the foe */
  dx: number; dz: number;
  /** a drop strike */
  drop?: boolean;
  /** from the crossbow */
  bolt?: boolean;
  /** the one that ends a broken one */
  finish?: boolean;
}

const DT = M.tick;
const FILTER = groups(G_ENEMY, G_WORLD | G_PLATFORM);
const flat = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.z - b.z);
const rad = (deg: number) => (deg / 360) * TAU;
/** a leap's least time in the air; a drop starts with a hop, to clear its own ledge, and takes as long as it takes */
const FLIGHT = 0.5;
const HOP = 2.6;
const flight = (down: number) => Math.max(FLIGHT, (HOP + Math.sqrt(HOP * HOP + 2 * FOES.gravity * Math.max(0, down))) / FOES.gravity);
/** an arc is live this long */
const LIVE = 0.1;

/** from this level on a friend begins his blow at once when the hero has turned one aside */
const ANSWERS = 10;
/** s: whoever is held for longer than that is held until he is let go */
const WAITS = 1e6;

export class Foe {
  readonly kind: Kind & { id: KindId };
  readonly name: string;
  readonly rare: boolean;
  readonly variant?: VariantId;
  readonly maxHp: number;
  hp: number;
  readonly pos: Vec;
  readonly vel: Vec = { x: 0, y: 0, z: 0 };
  facing: number;
  grounded = false;
  st: FoeState = 'idle';
  stT = 0;
  /** keeps to its perch until it drops, is thrown off or has the hero beside it */
  perched: boolean;
  /** it is in the fight */
  awake = false;
  home: Vec;
  /** the attack it is in, and when that began */
  act: { a: Attack; tell: Tell; t: number; hit: boolean; shots: number; dir: Vec; dashed: number; over: boolean; /** how long out of the picture (s) */ unseen: number } | null = null;
  /** takes this much more harm (a cracked visor) */
  soft = 1;
  talisman: boolean;
  risen = false;
  hookRest = 0;
  /** for the tests: seconds it has wanted to walk and gone nowhere, and times it had to be put back */
  stuck = 0;
  rescued = 0;
  /** for the tests: times it was thrown or dropped onto a spot no way leads to, and hopped back by itself */
  hops = 0;
  /** a foe of a call, not of the den's own */
  friend = false;
  /** A linked mirror is spawned only once for this visit, including a retreat. */
  mirror: Foe | null = null;
  reflected: Foe | null = null;
  yielded = false;
  maskCracked = false;
  /** A chapter scene can stand in for a yielded fighter while it plays. */
  staged = false;
  /** Nobody can see it just now, him neither: no name over it, no dot on the map. What it does he has to find out otherwise. */
  hidden = false;
  private mirrored = false;
  readonly cap: Capsule;

  private readonly dmg: number;
  /** the share of its full health that a finishing blow takes */
  readonly ends: number;
  /** what it can do, and how fast it is: its kind's, until a boss changes */
  private attacks: readonly Attack[];
  private speed: number;
  private routeOrder: { to: Vec; until: number; ambush: boolean } | null = null;
  private post = false;
  private raid: { at: Vec; attack: Attack } | null = null;
  private routedUntil = -Infinity;
  /** no blow takes it under this, until a boss has had his turn */
  private least = 0;
  private heldT = 0;
  private cds = new Map<string, number>();
  private poise = 0;
  private steady = 0;
  /** what the water he stands in leaves of his level speed, 1 to 0 (kit/flood.ts sets it). His blows and their warnings keep their time, so a step in may fall short; in the air it is nothing to him */
  wade = 1;
  private slipT = 0;
  private slipRest = 0;
  private stunFor = 0;
  // ---- the bar under its health
  private strain = 0;
  private calm = 0;
  private sound = 0;
  private thrown = false;
  /** Momentum still available for one wall impact after a grapple throw. */
  private hurled = false;
  /** the last blow it took: when, which way it went, and whether it was a hard one. The body tips with it */
  struck: { at: number; x: number; z: number; hard: boolean } | null = null;
  get rank(): Rank { return this.boss ? 'boss' : this.rare ? 'rare' : this.kind.elite ? 'elite' : 'common'; }
  private get most(): number { return this.kind.poise * FOES.strain[this.rank]; }
  /** that bar, 0 to 1; while it is broken, what is left of that */
  get stagger(): number { return this.st === 'broken' ? Math.max(0, 1 - this.stT / this.stunFor) : this.sound > 0 ? 0 : Math.min(1, this.strain / this.most); }
  /** open for a finisher */
  get broken(): boolean { return this.st === 'broken'; }
  /** true when that was too much for it */
  private strained(by: number): boolean {
    if (this.sound > 0 || this.st === 'broken' || this.st === 'fallen' || !this.alive) return false;
    this.calm = 0;
    if ((this.strain += by) < this.most) return false;
    return this.breakGuard();
  }
  /** An arena hazard can visibly open the same guard as accumulated poise damage. */
  breakGuard(): boolean {
    if (!this.open || this.st === 'broken' || this.st === 'fallen') return false;
    this.strain = 0; this.poise = 0; this.perched = false;
    this.stunFor = FOES.broken[this.rank];
    this.cancel('broken');
    this.fight.emit({ type: 'broken', foe: this });
    return true;
  }
  /** held where it is for the blow that ends it */
  pin(secs: number): void { if (this.st === 'broken') this.stunFor = Math.max(this.stunFor, this.stT + secs); }
  /** angle still to turn while reeling from a planted guard */
  private turned = 0;
  /** its own blow met a blade */
  turnedAside(near: boolean, planted = false): void {
    const [share, secs] = FOES.parried[this.rank];
    if (!this.strained(this.most * share * (near ? 1 : 0.4)) && near && this.st !== 'broken') this.reel(secs, true);
    if (near && planted && this.rank === 'common' && this.grounded && (!this.mind || this.whole) &&
        !this.post && !this.line && !this.raid && !this.perched) this.turned = .75 * Math.PI;
    this.mind?.parried?.(near);
    if (near && this.level >= ANSWERS) this.fight.director.opens();
  }
  private mend(): void { this.sound = FOES.sound[this.rank]; this.strain = 0; this.back(); }
  /** when the hero last did it harm */
  hurtAt = -Infinity;
  private way: Way[] | null = null;
  private wayT = 0;
  private wayTo: Vec | null = null;
  private lost = 0;
  private noWay = 0;
  private leashT = 0;
  private rest = 0;
  private strafe = 1;
  private strafeT = 0;
  private side = 0;
  private peak = 0;
  /** 'his': a fall does to it what it does to the hero (src/move/falls.ts). Old: the old game's rule */
  falls: 'old' | 'his' = 'old';
  /** clipped to a line: thrown off an edge it hangs, and climbs back */
  line: SafetyLine | null = null;
  private fetched = false;
  private fleeT = 0;
  private hopped = false;
  private wasOut = false;
  private hoppedOff = -Infinity;
  private mark = { x: 0, y: 0, z: 0, t: 0 };
  private want = { x: 0, z: 0, speed: 0 };
  private readonly out: Vec = { x: 0, y: 0, z: 0 };

  private readonly committed: boolean; /** sent for this fight and at rest: he comes again by himself, once that is over and the hero stands. (Woken while he went home or rested, a boss once slept on, and the fight never ended) */ private again = false;
  /** whoever sent him pays for him (haul.ts) */ readonly unpaid: boolean;

  constructor(readonly fight: Fight, readonly id: number, kind: KindId, readonly level: number, at: Vec, o: { /** one of kinds/: it has a mind of its own (mind.ts) */ own?: OwnKind; variant?: VariantId; facing?: number; perch?: boolean; rare?: boolean; den?: string; nav?: Nav; /** The encounter owns retreat and retry. */ committed?: boolean; /** he is somebody: combat/boss.ts */ boss?: boolean; /** beating him pays nothing by itself, no experience, coins or things: whoever sent him pays for it */ unpaid?: boolean } = {}) {
    this.variant = o.variant;
    this.committed = o.committed ?? false; this.unpaid = !!o.unpaid;
    const base = o.own ? o.own as unknown as Kind & { id: KindId } : o.variant ? variantKind(o.variant) : KINDS[kind];
    this.boss = o.boss ? bossPlan(kind, o.den) : null;
    const r = o.rare && !this.boss ? base.rare : undefined;
    this.kind = r ? { ...base, zh: r.zh, tint: r.tint, asks: r.asks, attacks: [r.move, ...base.attacks] } : base;
    this.attacks = this.boss?.parts[0].attacks ?? this.kind.attacks;
    this.speed = this.boss?.parts[0].speed ?? this.kind.speed;
    this.rare = o.variant ? visitor(o.variant) : !!r || (!!o.own && !!o.rare);
    this.name = this.boss?.name ?? r?.name ?? this.kind.name;
    this.maxHp = this.hp = Math.round(foeHp(level) * (r?.hp ?? 1) * (this.boss?.hp ?? 1) * this.kind.hp);
    this.least = this.boss?.parts[1] ? Math.floor(this.maxHp * this.boss.parts[1].at) : this.boss?.decision ? 1 : 0;
    this.dmg = r?.dmg ?? this.boss?.dmg ?? o.own?.dmg ?? 1; this.ends = o.own?.ends ?? RULES.finishTakes;
    this.pos = { ...at };
    this.home = { ...at };
    this.facing = o.facing ?? 0;
    this.perched = !!o.perch;
    this.den = o.den ?? '';
    this.nav = o.nav ?? fight.nav;
    this.talisman = !!this.kind.talisman;
    this.st = this.perched ? 'perch' : 'idle';
    this.strafe = fight.rng.sign();
    this.cap = fight.phys.capsule(at.x, at.y + BODY_C, at.z, M.bodyHalfHeight, M.bodyRadius, G_ENEMY, G_WORLD | G_PLATFORM);
    this.mind = (o.own ? o.own.mind : mindFor(o.variant))?.(this, this.grip()) ?? null;
    this.whole = !!o.own && WHOLE.has(o.own.mind);
  }
  /** what its kind does that no other does (mind.ts); none: a plain foe */
  readonly mind: Mind | null;
  private readonly whole: boolean;
  private grip(): Grip {
    const body = { x: 0, y: 0, z: 0 };
    return {
      go: (to, speed) => !this.grounded || this.follow(to, speed),
      step: (x, z, speed) => this.steer(x, z, speed),
      face: (to, rate) => {
        const dx = to.x - this.pos.x, dz = to.z - this.pos.z, most = rate * DT;
        if (Math.hypot(dx, dz) > 0.05) this.facing += clamp(angDiff(this.facing, Math.atan2(dx, dz)), -most, most);
      },
      ask: (id, o = {}) => {
        const a = this.attacks.find((x) => x.id === id)!, h = this.fight.hero.pos, d = afar(a) || a.ground ? Math.hypot(flat(this.pos, h), h.y - this.pos.y) : flat(this.pos, h);
        if (this.st !== 'fight' || !this.ready(a) || (!o.far && (d < a.from[0] || d > a.from[1])) || (!o.blind && !this.sees())) return false;
        this.fight.director.ask(this, a, this.windOf(a), this.fight.time);
        return true;
      },
      ready: (id) => (this.cds.get(id) ?? 0) <= 0,
      rest: (id, secs) => { this.cds.set(id, secs); },
      shove: (x, z, up) => { this.push(x, z); if (up !== undefined) { this.vel.y = up; this.grounded = false; this.peak = this.pos.y; } },
      enter: (st) => this.enter(st),
      drop: () => this.cancel(this.st === 'attack' ? 'fight' : undefined),
      fly: (x, y, z) => {
        const dx = x * DT, dy = y * DT, dz = z * DT, want = Math.hypot(dx, dy, dz);
        this.vel.x = x; this.vel.y = y; this.vel.z = z; this.grounded = false;
        this.fight.phys.move(this.cap, dx, dy, dz, body, FILTER);
        this.pos.x += body.x; this.pos.y += body.y; this.pos.z += body.z; this.peak = this.pos.y;
        return want < 1e-6 ? 1 : clamp((body.x * dx + body.y * dy + body.z * dz) / (want * want), 0, 1);
      },
      put: (at) => {
        this.vel.x = this.vel.y = this.vel.z = 0; this.grounded = false;
        Object.assign(this.pos, at); this.peak = at.y;
        this.fight.phys.teleport(this.cap, at.x, at.y + BODY_C, at.z);
      },
      move: () => this.move(),
      sweep: (a, tell, at, reach) => this.sweep(a, tell, at, reach),
    };
  }
  readonly boss: BossPlan | null;
  /** which part of him this is, for his bar */
  get phase(): { now: number; of: number } | null { const b = this.fight.boss; return this.boss && b.foe === this ? { now: b.part + 1, of: this.boss.parts.length } : null; }
  readonly den: string;
  /** This opponent already paid out before a story wave was retried. */
  rewarded = false;
  /** which of its den it is; none: a friend who came */
  place = -1;
  /** the ground it knows: its own District's, in the city */
  nav: Nav;

  get alive(): boolean { return this.st !== 'dead'; }
  /** the hero can hurt it, hook it, aim at it */
  get open(): boolean { return !this.yielded && !this.waits && this.st !== 'dead' && this.st !== 'home'; }
  /** Held until somebody speaks to him, as a district's head is: no blow finds him. (A gang fought two steps from Fok, a stray blow woke him where he might not move, and whoever had struck was in a fight for good) */
  get waits(): boolean { return this.heldT > WAITS; }
  get chest(): Vec { return { x: this.pos.x, y: this.pos.y + this.kind.height * 0.65, z: this.pos.z }; }
  get guarding(): boolean { return !!this.kind.guard && !this.gaping && (this.st === 'fight' || this.st === 'idle' || this.st === 'perch'); }

  /** a talisman that can be torn off now: it has just struck, it reels, or it lies there. The paper glows. */
  get loose(): boolean { return this.talisman && (this.st === 'stagger' || this.st === 'broken' || this.st === 'down' || this.st === 'fallen' || (this.st === 'attack' && !!this.act?.tell.struck)); }

  private readonly restless = new Restless(this, () => Math.max(1.5, ...this.attacks.filter((a) => !a.chained && a.strike !== 'call').map((a) => a.from[1])));
  /** nobody can get at him where he is, nor he at them: he may strike from outside the picture (director.ts) */
  get bound(): boolean { return this.restless.bound; }
  private enter(st: FoeState): void { this.st = st; this.stT = 0; }

  /** at blows with one of its own (game/moments.ts): they mean it for nobody else, so no warning on the floor and no harm */
  private spar: { with: Foe; rest: number } | null = null;
  sparWith(o: Foe | null): void { if (this.spar && !o) { this.act = null; this.enter('idle'); } this.spar = o && { with: o, rest: this.fight.rng.range(0.3, 1.2) }; }
  get sparring(): boolean { return !!this.spar; }
  /** something goes over: it looks up, and for so long (s) nothing is further from its mind than a sword. A blow meant is not struck */
  gape(at: Vec, secs: number): void {
    if (!this.awake || !this.alive || !this.grounded || (this.st !== 'fight' && !(this.st === 'attack' && !this.act?.tell.struck))) return;
    this.cancel('fight');
    this.gaping = { at, left: secs };
  }
  /** runs to its place before the hero gets there, and minds nothing else until it is struck, or they are all called to the fight */
  race: { to: Vec; lead: number } | null = null;
  /** it won that */
  first = false;
  private tickRace(r: { to: Vec; lead: number }): void {
    if (!this.grounded) return;
    const h = this.fight.hero.pos, left = flat(this.pos, r.to), R = FOES.race, ahead = flat(h, r.to) - left, v = this.fight.hero.vel;
    if (left < 0.8 && Math.abs(this.pos.y - r.to.y) < 1.5) { this.race = null; this.way = null; this.first = true; return; }
    const most = ahead < R.close ? R.dash : R.most;
    if (!this.follow(r.to, Math.min(most, Math.max(R.least, Math.hypot(v.x, v.z) + (r.lead - ahead) * 1.2)))) this.race = null;
  }
  /** a patrol: he walks there and back for as long as nobody has woken him (m/s), and stands a while at each end */
  round: { to: Vec; back: Vec; pace: number; rest: number } | null = null;
  private tickRound(r: NonNullable<Foe['round']>): void {
    if (r.rest > 0) { r.rest -= DT; return; }
    if (flat(this.pos, r.to) < 0.7 || !this.follow(r.to, r.pace)) { [r.to, r.back] = [r.back, r.to]; r.rest = 3; this.way = this.wayTo = null; } // (and looks anew then: a kept "no way" would hold him for minutes)
    this.home = { ...this.pos };
  }
  /** looks up there, its guard down: the first blow tells */
  gaping: { at: Vec; left: number } | null = null;
  // what reach.ts asks of a man who finds no way to the hero, and does with him
  /** he was sent to fight by hand and foot, and nobody needs him in particular: no boss, nobody with a name */
  get comesAfter(): boolean {
    return this.committed && this.awake && this.open && !this.gone && !this.raid && !this.perched && !this.post &&
      !this.line && this.rank === 'common' && (!this.waitsForGround || this.early >= FOES.early.secs && this.speed > 0);
  }
  /** what he is about: he knows no way to the hero; he has one and is on it; he is at him, or strikes; or he can do nothing just now */
  get seeks(): 'none' | 'goes' | 'there' | 'busy' {
    if (this.waitsForGround) return 'none';
    if (this.beside) return 'busy';
    const { st } = this, h = this.fight.heroGround; if (st !== 'attack' && st !== 'fight') return 'busy'; if (st === 'fight' && this.noWay > 0) return 'none'; if (st === 'fight' && this.way) return 'goes';
    /* (a man on the floor above struck down at him for a minute, three metres over his head: that is not being there) */ return (Math.abs(h.y - this.pos.y) < 1.5 && (st === 'fight' ? /* (he stands off because he means to: another's turn, his own plan) */ true : flat(this.pos, h) < 3 || this.walkable)) || (this.throws(h) && this.sees()) ? 'there' : 'none';
  }
  /** how much of his way there is still before him (m); without one: no end */
  get wayLeft(): number { return this.way ? pathLength(this.pos, this.way) : Infinity; }
  /** A short join to a known path, starting on physical ground outside the ways.
   * Reach has checked the floor all along this step. Walls and gravity still apply. */
  private beside: { to: Vec; until: number; start: number; seam: boolean } | null = null;
  stepBeside(to: Vec, seam = true): void {
    this.cancelRoute();
    this.restless.over();
    this.way = this.wayTo = null;
    this.wayT = this.noWay = this.stuck = this.side = 0;
    const start = this.fight.time;
    this.beside = { to, start, seam, until: start + (seam ? 1.25 : 4.5) };
  }
  private rejoin(): boolean {
    const step = this.beside!;
    const { to } = step, d = flat(this.pos, to);
    if (this.fight.time >= step.until || this.hurtAt > step.start || !this.comesAfter || d < .08) {
      this.beside = null;
      return false;
    }
    this.turn(to, FOES.turn);
    this.want = { x: (to.x - this.pos.x) / d, z: (to.z - this.pos.z) / d, speed: Math.min(this.speed, 2.8, d * 10) };
    return true;
  }
  /** he stands there now, with the health he has */
  stands(at: Vec): void { this.early = -1; this.cancelRoute(); this.cancel('fight'); this.stays(at); this.home = { ...at }; this.wayTo = null; this.wayT = this.noWay = 0; }
  /** he has run off: nobody beat him, and the fight goes on without him */
  runsOff(): void { this.ran = true; this.die('lost', false); this.fight.remove(this); }
  private ran = false;
  /** off to there, out of it */
  leave(to: Vec): void { this.sparWith(null); this.home = { ...to }; this.awake = false; this.way = null; this.enter('home'); }
  private tickSpar(s: { with: Foe; rest: number }): void {
    const f = this.fight, o = s.with, { act } = this, d = flat(this.pos, o.pos) || 1, x = (o.pos.x - this.pos.x) / d, z = (o.pos.z - this.pos.z) / d;
    if (!o.alive || o.gone) return this.sparWith(null);
    this.turn(o.pos, FOES.turn);
    if (act) {
      if (act.tell.struck) { if ((act.t += DT) > act.a.recover * 0.7) { this.act = null; this.enter('idle'); s.rest = f.rng.range(0.4, 1.5); } return; }
      if (f.time < act.tell.strikeAt) return;
      act.tell.struck = true; act.t = 0;
      // (two times in three it lands; the other takes it on the arm and gives ground)
      if (!o.act && d < 2.2 && f.rng.chance(0.67)) { o.enter('stagger'); f.emit({ type: 'spar', at: { x: (this.pos.x + o.pos.x) / 2, y: this.pos.y + 1.2, z: (this.pos.z + o.pos.z) / 2 } }); }
      return;
    }
    if (this.st === 'stagger') { if (this.stT < 0.4) this.steer(-x, -z, 1.6); else this.enter('idle'); return; }
    // round each other, at arm's length
    const off = d - 1.6, w = Math.hypot(off * 1.2, 0.7) || 1;
    this.steer((x * off * 1.2 - z * 0.7) / w, (z * off * 1.2 + x * 0.7) / w, Math.min(2, 0.9 + Math.abs(off)));
    if ((s.rest -= DT) > 0 || o.act || o.st !== 'idle' || Math.abs(off) > 0.5) return;
    const a = this.attacks[0], tell: Tell = { id: f.nextId(), foe: this, attack: a, t0: f.time, strikeAt: f.time + a.wind * 0.75, at: { ...this.pos }, yaw: this.facing, spot: null, to: null, locked: false, struck: false, cancelled: false, done: true, flying: 0 };
    this.act = { a, tell, t: 0, hit: true, shots: 0, dir: { x: 0, y: 0, z: 0 }, dashed: 0, over: true, unseen: 0 };
    this.enter('attack');
  }
  /** done with what it was doing */
  /** the hero could walk straight up to it */
  get walkable(): boolean { const h = this.fight.heroGround; return Math.abs(h.y - this.pos.y) < 1.5 && this.nav.lineClear(this.pos, h); }
  private back(): void { this.enter(this.perched ? 'perch' : this.awake ? 'fight' : 'idle'); }
  private drop(): boolean { return this.perched && this.attacks.some((a) => a.id === 'drop'); }

  wake(): void {
    if (!this.awake && this.committed && this.alive && !this.yielded && (this.st === 'home' || this.rest > 0)) this.again = true;
    if (this.awake || !this.open || this.rest > 0) return;
    this.again = false; this.sparWith(null); this.race = null; this.way = null;
    this.awake = true;
    this.lost = this.noWay = this.leashT = 0;
    if (this.st === 'idle') this.enter('fight');
    if (this.variant === 'pale_sister' && !this.mirrored && !this.fight.dens.mirrorBroken(this.den)) {
      this.mirrored = true;
      for (const [dx, dz] of [[2, -1], [-2, -1], [0, 2], [0, -2]]) {
        const p = this.nav.nearest({ x: this.pos.x + dx, y: this.pos.y, z: this.pos.z + dz }, 0.65);
        if (!p || !this.fight.ready(p) || !this.nav.lineClear(this.pos, p)) continue;
        this.mirror = this.fight.spawn('lookout', this.level, p, { variant: 'drone', den: this.den, nav: this.nav });
        this.mirror.reflected = this;
        this.mirror.wake();
        break;
      }
    } else this.mirror?.wake();
  }
  gone = false;
  /** Move a whole committed attack with the car. Keep headings relative to
   * the aisle and rebuild the route to account for bends between cars. */
  carry(move: (p: Vec) => Vec, yaw: number): void {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const turn = (v: Vec) => { const { x, z } = v; v.x = c * x + s * z; v.z = c * z - s * x; };
    const next = move(this.pos);
    this.peak += next.y - this.pos.y;
    Object.assign(this.pos, next);
    Object.assign(this.mark, move(this.mark));
    this.home = { ...this.pos };
    this.facing += yaw; turn(this.vel);
    if (this.act) {
      const { tell, dir } = this.act;
      turn(dir); tell.yaw += yaw;
      tell.at = move(tell.at);
      if (tell.to) tell.to = move(tell.to);
      if (tell.spot) tell.spot = move(tell.spot);
    }
    this.wayT = 0;
    this.fight.phys.teleport(this.cap, next.x, next.y + BODY_C, next.z);
  }
  overboard(): void { if (this.alive && !this.gone) this.die('fall'); }
  // ---- what a boss's fight asks of him
  /** he stands, and does nothing */
  hold(secs: number): void { this.heldT = secs; if (this.act) this.cancel(this.grounded ? 'fight' : 'air'); }
  get routing(): boolean { return this.routeOrder !== null; }
  /** Follow a short planned flank or recoil route with the ordinary collision and navigation. */
  routeTo(to: Vec, ambush: boolean, seconds = 4): boolean {
    if (!this.open || !this.awake || !this.grounded || this.act || this.routing) return false;
    this.routeOrder = { to: { ...to }, until: this.fight.time + seconds, ambush };
    this.way = null;
    return true;
  }
  cancelRoute(): void { this.routeOrder = null; this.routedUntil = -Infinity; this.way = null; }
  stayAtPost(stay: boolean): void { this.post = stay; }
  /** A saboteur has a target on the ground. Its swings still use the normal attack director. */
  raidTarget(at: Vec, attack: Attack): void { this.raid = { at, attack }; }
  yieldFight(): void {
    this.yielded = true;
    this.awake = false;
    this.cancel('down');
    this.vel.x = this.vel.y = this.vel.z = 0;
  }
  finishYield(): void {
    if (!this.yielded || !this.alive) return;
    this.staged = false;
    this.die('hero', false);
  }
  /** other blows, another pace, and a floor under his health */
  change(attacks: readonly Attack[], speed: number, least: number, post = false): void {
    this.cancelRoute();
    this.attacks = attacks; this.speed = speed; this.least = least; this.post = post; this.cds.clear();
    if (this.st === 'broken' || this.st === 'stagger' || this.st === 'down') this.mend();
  }
  /** down out of the air on to `at` */
  dropIn(at: Vec, high: number): void {
    this.home = { ...at }; Object.assign(this.pos, at, { y: at.y + high });
    this.vel.x = this.vel.z = 0; this.vel.y = -2; this.grounded = false; this.peak = this.pos.y; this.thrown = false; this.perched = false;
    this.fight.phys.teleport(this.cap, this.pos.x, this.pos.y + BODY_C, this.pos.z);
    this.facing = Math.atan2(this.fight.hero.pos.x - at.x, this.fight.hero.pos.z - at.z);
    this.cancel('air');
  }
  /** caught by something worse than a blade: he reels, and takes more for as long */
  crack(secs: number): void { this.soft = this.kind.cracks?.takes ?? 1.3; this.softT = secs; this.reel(secs, true); }
  get canVent(): boolean {
    return this.open && this.variant === 'blue_rupture' && this.act?.a.id === 'freeze' && !this.act.tell.struck;
  }
  /** The return valve starves Blue Rupture's discharge of pressure. */
  vent(): boolean {
    if (!this.canVent) return false;
    this.crack(3.2);
    this.fight.emit({ type: 'sever', foe: this, at: this.chest });
    return true;
  }
  private softT = 0;
  dispose(): void {
    this.gone = true;
    if (this.mirror) this.fight.remove(this.mirror);
    if (this.reflected) this.reflected.mirror = null;
    this.fight.phys.removeCapsule(this.cap);
  }

  // ---------------------------------------------------------------- one tick
  tick(): void {
    if (this.gone) return; // taken away by another foe's tick
    if (this.early >= 0) return this.awaits();
    this.stT += DT;
    if (this.yielded && this.alive) { this.want.speed = 0; this.mind?.out?.(); return; }
    if (this.fight.fighter.paired === this) {
      // Both performers hold the same mark through contact and the release of the clip.
      const h = this.fight.hero.pos;
      this.facing = Math.atan2(h.x - this.pos.x, h.z - this.pos.z);
      this.vel.x = this.vel.z = this.want.speed = 0;
      return this.move();
    }
    if ((this.heldT -= DT) > 0 && this.st !== 'dead') { this.want.speed = 0; if (this.st === 'fight') this.turn(this.fight.hero.pos, FOES.turn); return this.move(); }
    if (this.turned > 0) {
      if (this.st !== 'stagger' && this.st !== 'broken') this.turned = 0;
      else {
        const turn = Math.min(this.turned, 13 * DT);
        this.facing += turn;
        this.turned -= turn;
      }
    }
    for (const [k, v] of this.cds) this.cds.set(k, v - DT);
    this.poise = Math.max(0, this.poise - DT * FOES.poiseBack);
    if (this.softT > 0 && (this.softT -= DT) <= 0) this.soft = 1;
    if (this.again && this.rest <= 0 && this.st === 'idle' && !this.fight.fighter.down && this.fight.fighter.alive) this.wake();
    this.steady -= DT; this.rest -= DT; this.hookRest -= DT; this.slipT -= DT; this.slipRest -= DT;
    this.want.speed = 0;
    this.sound -= DT;
    if ((this.calm += DT) > FOES.calm && this.strain > 0) this.strain = Math.max(0, this.strain - this.most * FOES.calms * DT);

    if (this.st !== 'dead') this.mind?.tick?.();
    if (this.gone || this.yielded) return;
    if (this.slipT > 0) return this.move();
    if (this.gaping && ((this.gaping.left -= DT) <= 0 || this.st !== 'fight')) this.gaping = null;
    if (this.gaping) { this.turn(this.gaping.at, FOES.turn); return this.move(); }
    if (this.spar && !this.awake && this.st !== 'dead') { this.tickSpar(this.spar); return this.move(); }
    switch (this.st) {
      case 'perch': this.tickPerch(); break;
      case 'idle': if (this.race) this.tickRace(this.race); else if (this.round && !this.awake) this.tickRound(this.round); break;
      case 'fight': this.tickFight(); break;
      case 'attack': this.tickAttack(); break;
      case 'stagger': if (this.stT >= this.stunFor) this.back(); break;
      case 'broken': if (this.stT >= this.stunFor) this.mend(); break;
      case 'down': if (this.stT >= FOES.down) this.back(); break;
      case 'air': break;
      case 'home': this.tickHome(); break;
      case 'fallen': if (this.stT >= FOES.risesAfter) this.rise(); break;
      case 'dead': break;
    }
    if (this.gone) return; // it went its own way this very tick: there is no body left to move
    this.move();
  }

  // ---------------------------------------------------------------- the fight
  private tickPerch(): void {
    const f = this.fight, h = f.hero.pos;
    if (!this.awake || f.fighter.down) return;
    this.turn(h, FOES.turn);
    const dy = this.pos.y - h.y, d = flat(this.pos, h);
    // up here with nothing to do: down, if there is a way
    const trap = this.drop() && d <= this.attacks.find((x) => x.id === 'drop')!.from[1] && dy > 2 && dy < 10;
    if (!this.minds() || this.reloads) this.restless.over();
    else if (this.restless.stale()) {
      if (trap) this.restless.bound = true; // (right under him: he comes down on him, seen or not)
      else if (this.mind?.stays || this.restless.leaves()) { this.perched = false; return this.enter('fight'); }
    }
    // (beside the hero but with a wall or a gap between: down there it could only stand and look)
    if (d < 3 && Math.abs(dy) < 1.5 && this.nav.lineClear(this.pos, f.heroGround)) { this.perched = false; return this.enter('fight'); }
    if (this.giveUp()) return;
    if (this.drop()) {
      const a = this.attacks.find((x) => x.id === 'drop')!;
      if (d <= a.from[1] && dy > 2 && dy < 10 && this.landing(a)) f.director.ask(this, a, this.windOf(a), f.time);
      // found out, or nobody coming: down on his own feet
      else if (f.time - this.hurtAt < 1 || this.stT > 14) { this.perched = false; this.enter('fight'); }
      return;
    }
    this.pickAttack(true);
  }

  // Pursuit must continue anywhere a ground strike is still out of reach.
  private onLevel(): boolean { return Math.abs(this.pos.y - this.fight.heroGround.y) < 1.3; }

  private tickFight(): void {
    const f = this.fight, hero = f.hero, g = f.heroGround;
    if (f.fighter.down) { this.again = this.committed; this.awake = false; return this.goHome(); }
    if (this.giveUp()) return;
    if (this.beside && this.rejoin()) return;
    if (this.cutOff()) return this.die('lost', true);
    // A baton directly above Tao looks close in plan. Get down the steps
    // before asking for a swing. Leave scripted positioning and ranged foes alone.
    if (this.whole && this.comesAfter && !this.mind?.stays && this.speed > 0 &&
        (!this.onLevel() || flat(this.pos, g) < 3 && !this.sees()) && this.attacks.every(a => a.strike === 'arc')) {
      this.turn(g, FOES.turn);
      if (this.grounded) this.follow(g, this.speed);
      return;
    }
    if (this.goesOn()) return;
    if (this.mind?.fight?.()) return;
    if (this.st !== 'fight' || this.yielded) return;
    this.turn(hero.pos, this.kind.guard ? FOES.turnGuard : FOES.turn);
    const route = this.routeOrder;
    if (route) {
      const near = flat(this.pos, route.to) < .65 && Math.abs(this.pos.y - route.to.y) < 1.1;
      if (!near && f.time < route.until && this.follow(route.to, this.speed * 1.12)) return;
      this.cancelRoute();
      if (near && route.ambush) this.routedUntil = f.time + 1.45;
    }
    if (this.raid && f.time - this.hurtAt > 1.55) {
      const { at, attack } = this.raid;
      if (this.raidReach(at, attack, .22)) {
        if (this.ready(attack) && this.stT > .25) f.director.ask(this, attack, this.windOf(attack), f.time);
        return;
      }
      if (this.follow(at, this.speed)) return;
    }
    if (this.kind.brain === 'fetch' && !this.fetched && !this.raid) return this.fetch();

    const d = flat(this.pos, g), level = this.onLevel();
    const sees = this.sees();
    const asked = this.pickAttack(false);
    if (this.post) return;

    // where it wants to stand: at its own distance; while two others attack, a step further back
    const ranged = this.kind.brain !== 'brawl';
    const busy = f.director.attackers;
    const duel = !ranged && !this.boss && !f.foes.some(o => o !== this && o.awake && o.alive);
    const keep = this.kind.keep + (asked || ranged ? 0 : busy >= FOES.slots ? 2 : 0.7);
    const inPlace = level || ranged ? sees : false;
    // A circle can lie entirely between two attacks (2.5–3 m for a cleaver).
    // Step into reach of a ready opener. Preserve space while others swing
    // and leave ranged attackers and scripted boss positioning alone.
    const close = duel && this.stT >= .25 && !asked && !busy && d <= keep + .5 &&
      this.attacks.some(a => a.strike === 'arc' && !a.chained && !a.routed && a.from[0] === 0 &&
        d > a.from[1] && this.ready(a));
    if (!inPlace || d > keep + 0.5 || close) {
      const found = this.follow(g, this.speed * (d > keep + 2 || !inPlace ? 1 : 0.7));
      if (!found && sees && this.throws(g)) this.noWay = 0; // it can fight from here
    }
    else {
      this.way = null; this.noWay = 0;
      if (duel) this.wayT = 0;
      if (d < keep - 1 && d > 0.01) this.steer((this.pos.x - g.x) / d, (this.pos.z - g.z) / d, this.speed * 0.6);
      else if (!duel || !asked || !f.inView(this)) this.circle(g, d, duel);
    }
  }

  /** Does standing about bother him? Not one whose mind comes from elsewhere, or was laid over his own (a rank that waits its turn, a duel): that has its reasons */
  private minds(): boolean { return !this.mind || (this.mind.restless ?? this.whole); }
  /** he has stood on one spot long enough, or is on his way to another (idle.ts) */
  private goesOn(): boolean {
    if (this.boss || this.raid || this.routeOrder || !this.minds()) return false;
    const { restless } = this;
    if (this.mind?.stays) { if (restless.stale()) restless.bound = true; return false; }
    let to = restless.going();
    // (there he is, in the picture and with a free line: from here he fights as ever. The hero turns too, and he would walk out on the other side)
    if (to && !restless.halted && this.seen()) { restless.halt(); return false; }
    // (a way he had from somewhere else is no use to him here)
    if (!to && restless.stale() && !this.mind?.winded && (to = restless.leaves())) this.wayTo = null;
    if (!to) return false;
    this.turn(this.fight.hero.pos, FOES.turn);
    if (this.follow(to, this.speed)) return true;
    restless.shut();
    return false;
  }
  private seen(): boolean { const f = this.fight; return f.inView(this) && this.onLevel() && f.clear(this.chest, f.fighter.eye); }
  /** on a perch, between two shots, or while his mark is on the hero */
  get reloads(): boolean { return this.fight.markedBy === this || this.attacks.some((a) => afar(a) && !this.ready(a)); }

  /** A pack spreads around the flanks. A lone fighter comes into view to square up. */
  private circle(g: Vec, d: number, duel: boolean): void {
    const f = this.fight, out = this.kind.brain !== 'support' && !f.inView(this);
    this.strafeT -= DT;
    if (out && !this.wasOut) this.strafeT = 0;
    this.wasOut = out;
    if (this.strafeT <= 0) {
      this.strafeT = f.rng.range(1.2, 2.8);
      const off = angDiff(Math.atan2(-Math.sin(f.look.yaw), -Math.cos(f.look.yaw)), Math.atan2(this.pos.x - g.x, this.pos.z - g.z));
      const flank = off > 0 ? 1 : -1;
      this.strafe = duel && out ? -flank : out || f.rng.chance(0.7) ? flank : f.rng.sign();
    }
    if (d < 0.01) return;
    const x = (g.x - this.pos.x) / d, z = (g.z - this.pos.z) / d;
    if (!this.steer(-z * this.strafe, x * this.strafe, this.speed * (out ? 0.75 : 0.35))) this.strafe = -this.strafe;
  }

  /** off for a friend: to the den's back door, or the far end of wherever this is */
  private fetch(): void {
    const f = this.fight, to = f.dens.callAt(this) ?? this.home;
    this.fleeT += DT;
    const near = flat(this.pos, to) < 1.2 && Math.abs(this.pos.y - to.y) < 1.5;
    if (near || this.fleeT > 7) {
      const a = this.attacks.find((x) => x.strike === 'call')!;
      f.director.ask(this, a, this.windOf(a), f.time);
    } else if (!this.follow(to, this.speed)) this.fleeT = 99;
  }

  private tickHome(): void {
    const f = this.fight;
    // (what was done to them stays done)
    const keeps = this.committed || !f.dens.heals(this.den);
    if (!keeps) this.hp = Math.min(this.maxHp, this.hp + this.maxHp * FOES.homeHeal * DT);
    const there = flat(this.pos, this.home) < 0.8 && Math.abs(this.pos.y - this.home.y) < 1.5;
    const lostWay = !there && !this.follow(this.home, this.speed * FOES.homeSpeed);
    // no way back on foot (it was pulled off a balcony): this is home now
    if (lostWay) this.home = { ...this.pos };
    if (!there && !lostWay && this.stT < 25) return;
    if (!keeps) this.hp = this.maxHp;
    this.poise = 0; this.soft = 1;
    this.rest = 3;
    this.enter('idle');
    f.dens.settle(this);
  }
  private goHome(): void {
    this.awake = false;
    this.cancelRoute();
    this.cancel();
    if (this.perched) { if (this.fight.dens.heals(this.den)) this.hp = this.maxHp; this.rest = 3; return this.enter('perch'); }
    this.enter('home');
  }
  /** the hero is gone: up, off, round the block, or somewhere no foot can follow */
  private giveUp(): boolean {
    const h = this.fight.hero.pos;
    // who was sent for this fight goes after the hero as far as it takes, and waits a while where no foot can follow;
    // nobody else turns round either while there are blows
    if (this.boss || this.raid || this.committed || this.mind?.dogged) return false;
    if (this.fight.dens.quiet?.(h)) { this.fight.emit({ type: 'give_up', foe: this }); this.goHome(); return true; }
    const sent = this.fight.dens.keeps(this.den), fresh = this.fight.time - this.hurtAt < FOES.hot;
    const gone = h.y - this.pos.y > FOES.loseUp || Math.hypot(h.x - this.pos.x, h.y - this.pos.y, h.z - this.pos.z) > FOES.loseFar;
    // up on a perch it cannot come after anybody: out of its sight is gone, and a lookout with nobody left to tell goes quiet.
    // (Else a fight nobody can finish goes on for ever, and while it does nobody can talk or turn a wheel.)
    const idle = this.perched && (!this.sees() || (this.kind.brain === 'support' && !this.fight.foes.some((x) => x !== this && x.alive && x.awake)));
    this.lost = gone || idle ? this.lost + DT : 0;
    if (!this.perched && !sent && !fresh && (this.leashT += DT) > 1) {
      this.leashT = 0;
      // measured along the ground, so one flight of stairs is one flight, not a wall
      const back = this.nav.path(this.home, this.pos);
      if (back && pathLength(this.home, back) > (this.level - this.fight.fighter.level >= FOES.above.levels ? FOES.above.leash : FOES.leash)) this.lost = Infinity;
    }
    if (this.lost < FOES.loseTime * (sent ? 4 : 1) && (this.noWay < FOES.loseNoWay || (sent && fresh))) return false;
    this.fight.emit({ type: 'give_up', foe: this });
    this.goHome();
    return true;
  }

  /** He was sent for this fight and hangs somewhere he gets away from neither to the hero nor to where he came from: he counts as beaten, or the fight never ends.
   *  (Only the hero is out of reach, on a roof: then he waits for him, however long that is) */
  private cutOff(): boolean {
    if (!this.committed || this.boss || this.raid || !this.grounded || this.noWay < FOES.cutOff || this.fight.time - this.hurtAt < FOES.cutOff) return false;
    this.noWay = 0;
    // A missing home floor is not a defeat. He may have dropped straight
    // through an unloaded room. Reach still has time to get him back.
    if (this.comesAfter && this.hurtAt === -Infinity && !this.nav.nearest(this.home, 1.5)) return false;
    return !this.nav.path(this.pos, this.home);
  }

  // ---------------------------------------------------------------- choosing an attack
  private sees(): boolean {
    const a = this.chest, h = this.fight.hero.pos;
    return this.fight.clear(a, { x: h.x, y: h.y + 1.2, z: h.z });
  }
  /** is the hero within a throw or a shot, whatever lies between on foot? */
  private throws(h: Vec, more = 0): boolean {
    const d = Math.hypot(h.x - this.pos.x, h.y - this.pos.y, h.z - this.pos.z);
    return this.attacks.some((a) => a.speed && a.strike !== 'dash' && d <= a.from[1] + more);
  }
  /** Applies the level difference, boss phase and rare damage before the director picks a slot. */
  damageOf(a: Attack): number { return a.mul > 0 ? foeHit(this.level, this.fight.fighter.level, this.harm(a)) : 0; }
  private windOf(a: Attack): number {
    const { warning } = FOES, seen = this.fight.inView(this);
    // A player can turn after a visible wind-up begins. The shortest tell
    // must still carry its full blind-side warning by the time it can hit.
    if (a.row && seen) return a.wind;
    const wind = Math.max(seen ? a.wind : a.wind + FOES.unseen, warning.unseen, !seen && this.bound ? IDLE.warn : 0);
    return this.damageOf(a) > this.fight.fighter.maxHp * warning.share ? Math.max(wind, warning.costly) : wind;
  }
  private ready(a: Attack): boolean { return (this.cds.get(a.id) ?? 0) <= 0; }

  /** asks for the first attack that fits; true when one does */
  private pickAttack(perched: boolean): boolean {
    const f = this.fight, h = f.hero.pos, d = flat(this.pos, h), d3 = Math.hypot(d, h.y - this.pos.y);
    const level = this.onLevel() && Math.abs(h.y - this.pos.y) < 3.5;
    if (this.stT < 0.25) return false;
    for (const a of this.attacks) {
      if (a.chained || a.strike === 'call' || (a.routed && f.time > this.routedUntil) || !this.ready(a)) continue;
      const far = a.ground || a.strike === 'shot' || a.strike === 'pull' || a.strike === 'mark' || a.strike === 'smoke';
      const dist = far ? d3 : d;
      if (dist < a.from[0] || dist > a.from[1]) continue;
      if (perched && !far) continue;
      // (a boss comes out of the air wherever the hero has got to)
      if (!far && !level && !(this.boss && a.strike === 'leap')) continue;
      if (!this.sees()) continue;
      // nothing is dragged or cut across a gap, and nobody leaps at a spot they cannot reach
      if ((a.strike === 'pull' || a.strike === 'dash' || (a.lunge ?? 0) > 1) && !this.nav.lineClear(this.pos, f.heroGround)) continue;
      if (a.strike === 'leap' && !this.landing(a)) continue;
      if (a.ground && !this.nav.nearest(f.heroGround, 2)) continue;
      if (a.strike === 'mark' && f.markedBy) continue;
      if (a.strike === 'smoke' && f.inSmoke(f.heroGround)) continue;
      f.director.ask(this, a, this.windOf(a), f.time);
      return true;
    }
    return false;
  }

  /** the spot a leap comes down on: the ground under the hero, if the way through the air is open */
  private landing(a: Attack): Vec | null {
    const f = this.fight, s = this.nav.nearest(f.heroGround, 1.5);
    if (!s || flat(s, this.pos) > a.from[1] + 1.5) return null;
    const air = flight(this.pos.y - s.y), v = this.lob(s, air), n = 6;
    let p: Vec = { ...this.pos, y: this.pos.y + 1 };
    for (let i = 1; i <= n; i++) {
      const t = (air * i) / n;
      const q = { x: this.pos.x + v.x * t, y: this.pos.y + 1 + v.y * t - 0.5 * FOES.gravity * t * t, z: this.pos.z + v.z * t };
      const l = Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z);
      if (l > 1e-3 && f.phys.sweepBall(0.3, p.x, p.y, p.z, (q.x - p.x) / l, (q.y - p.y) / l, (q.z - p.z) / l, l) < l) return null;
      p = q;
    }
    return s;
  }
  /** the throw that lands on `to` after `t` seconds */
  private lob(to: Vec, t: number): Vec {
    return { x: (to.x - this.pos.x) / t, y: (to.y - this.pos.y) / t + 0.5 * FOES.gravity * t, z: (to.z - this.pos.z) / t };
  }

  // ---------------------------------------------------------------- an attack
  /** the director's go: the telegraph starts now */
  begin(a: Attack, strikeAt: number): void {
    const f = this.fight;
    this.restless.over();
    if (a.routed) this.routedUntil = -Infinity;
    this.perched &&= a.strike !== 'leap';
    const tell: Tell = {
      id: f.nextId(), foe: this, attack: a, t0: f.time, strikeAt, at: { ...this.pos }, yaw: this.facing, spot: null, to: null,
      locked: false, struck: false, cancelled: false, done: false, flying: 0,
    };
    this.act = { a, tell, t: 0, hit: false, shots: 0, dir: { x: 0, y: 0, z: 0 }, dashed: 0, over: false, unseen: 0 };
    this.cds.set(a.id, a.cd * restScale(this.level) * f.rng.range(0.9, 1.25) + a.wind);
    this.way = null;
    this.enter('attack');
    this.aim();
    f.director.tells.push(tell);
    f.emit({ type: 'tell', tell });
  }

  /** point the telegraph at where the blow would go if it fell now */
  private aim(): void {
    if (this.mind?.aim?.(this.act!)) return;
    const { a, tell, dir } = this.act!, f = this.fight, raid = this.raid?.attack === a ? this.raid : null, h = raid?.at ?? f.hero.pos;
    this.turn(h, this.mind?.swivel ?? 12);
    tell.yaw = this.facing;
    tell.at = { ...this.pos };
    if (raid) tell.spot = raid.at;
    const from = this.muzzle(), dx = h.x - from.x, dy = h.y + 1 - from.y, dz = h.z - from.z, l = Math.hypot(dx, dy, dz) || 1;
    if (a.strike === 'shot' || a.strike === 'pull' || a.strike === 'mark') {
      dir.x = dx / l; dir.y = dy / l; dir.z = dz / l;
      const far = a.strike === 'mark' ? l : a.far!, hit = f.phys.cast(from.x, from.y, from.z, dir.x, dir.y, dir.z, far);
      const e = hit ? hit.t : far;
      tell.at = from;
      tell.to = { x: from.x + dir.x * e, y: from.y + dir.y * e, z: from.z + dir.z * e };
    } else if (a.ground || a.strike === 'leap' || a.strike === 'smoke') {
      tell.spot = (a.strike === 'leap' ? this.landing(a) : this.nav.nearest(f.heroGround, 2)) ?? tell.spot;
    } else if (a.strike === 'dash') {
      dir.x = Math.sin(this.facing); dir.z = Math.cos(this.facing);
      tell.to = this.run(dir, a.far!);
    }
  }
  private muzzle(): Vec { return { x: this.pos.x + Math.sin(this.facing) * 0.45, y: this.pos.y + 1.35, z: this.pos.z + Math.cos(this.facing) * 0.45 }; }
  /** as far as the floor goes that way, at most `far` */
  private run(dir: Vec, far: number): Vec {
    let end = { ...this.pos };
    for (let s = 0.5; s <= far; s += 0.5) {
      const p = { x: this.pos.x + dir.x * s, y: end.y, z: this.pos.z + dir.z * s }, n = this.nav.nearest(p, 0.5);
      if (!n || Math.abs(n.y - end.y) > M.stepHeight) break;
      end = { x: p.x, y: n.y, z: p.z };
    }
    return end;
  }

  private tickAttack(): void {
    const act = this.act;
    if (!act) return this.enter('fight');
    const { a, tell } = act, f = this.fight;
    const left = tell.strikeAt - f.time;

    if (!tell.struck) {
      this.mind?.during?.(act, left);
      if (this.act !== act) return;
      const lock = a.lock ?? (a.ground ? 0.75 : a.sever ? 0.55 : a.strike === 'leap' ? flight(this.pos.y - (tell.spot ?? this.pos).y) : a.strike === 'arc' || a.strike === 'ring' ? FOES.lock : a.strike === 'mark' || a.strike === 'call' ? 0 : FOES.lockShot);
      if (afar(a) && f.fighter.level <= FOES.fairShot && left > lock) {
        act.unseen = f.inView(this) ? 0 : act.unseen + DT;
        if (act.unseen > FOES.lowers) return this.cancel('fight');
      }
      if (left > lock) this.aim();
      else if (!tell.locked) {
        tell.locked = true;
        if (a.strike === 'leap') {
          if (!tell.spot || !this.landing(a)) return this.cancel('fight');
          // off it goes: it lands when the telegraph said
          const v = this.lob(tell.spot, Math.max(left, DT));
          Object.assign(this.vel, v);
          this.grounded = false;
          if (this.st === 'attack' && a.chained) this.home = { ...tell.spot }; // down off its perch for good
        }
      }
      if (a.strike === 'mark' && !this.sees()) return this.cancel('fight');
      // the step in, inside what the telegraph drew; with `stops` it ends where their bodies touch
      if (a.lunge && left > 0 && !(a.stops && this.touches())) { const pace = strideIn(a.lunge, left, a.wind); if (pace) this.push(Math.sin(this.facing) * pace, Math.cos(this.facing) * pace); }
      if (left > 1e-6) return;
      tell.struck = true;
      f.emit({ type: 'strike', tell });
      if (this.act !== act) return;
      act.t = -DT;
    }
    act.t += DT;
    if (!act.over) this.strike(act);
    if (!act.over) return;
    // the rest after it, which is the player's turn; with another blow to follow it keeps its attacker's place
    const next = a.then && (a.strike !== 'pull' || act.hit) ? this.attacks.find((x) => x.id === a.then) : undefined;
    if (!next) tell.done = true;
    if (act.t < act.dashed + a.recover) return;
    tell.done = true;
    if (next && this.sees() && f.fighter.alive && !f.director.lethalPair(this, next)) this.begin(next, f.director.clearOf(this, this.windOf(next), f.time, next));
    else { this.act = null; this.back(); }
  }
  private strike(act: NonNullable<Foe['act']>): void {
    const { a, tell, t, dir } = act, f = this.fight;
    if (a.feint) { act.over = true; return; }
    if (this.mind?.strike?.(act)) return;
    switch (a.strike) {
      case 'arc': {
        if (!act.hit) act.hit = this.sweep(a, tell, this.pos, a.reach);
        if (t >= LIVE) {
          const raid = this.raid;
          if (raid?.attack === a && this.act === act && !tell.cancelled && this.raidReach(raid.at, a) &&
              Math.abs(angDiff(tell.yaw, Math.atan2(raid.at.x - this.pos.x, raid.at.z - this.pos.z))) <= rad(a.arc ?? 360) / 2) {
            f.emit({ type: 'raid_strike', tell, at: raid.at });
          }
          act.over = true;
        }
        break;
      }
      case 'ring':
        if (!a.ground || tell.spot) this.sweep(a, tell, tell.spot ?? this.pos, a.reach);
        act.over = true;
        break;
      case 'leap':
        this.sweep(a, tell, tell.spot!, a.reach);
        this.perched = false;
        act.over = true;
        break;
      case 'shot': case 'pull': {
        // (no further than the line that was drawn, and a step: one that sweeps past the corner it ended at harms nobody)
        const n = a.shots ?? 1, far = tell.to ? Math.min(a.far!, Math.hypot(tell.to.x - tell.at.x, tell.to.y - tell.at.y, tell.to.z - tell.at.z) + 1) : a.far!;
        while (act.shots < n && t >= act.shots * (a.every ?? 0) - 1e-6) {
          const turn = rad(a.sweep ?? 0) * (n > 1 ? act.shots / (n - 1) - 0.5 : 0) * this.strafe, c = Math.cos(turn), s = Math.sin(turn);
          const d = { x: dir.x * c + dir.z * s, y: dir.y, z: dir.z * c - dir.x * s };
          act.shots++;
          tell.flying++;
          f.shots.fire({
            by: this, tell, p: this.muzzle(), d, speed: a.speed!, far, r: a.reach,
            onHero: () => { if (f.fighter.hurt(tell, this.harm(a), d, a.knock ?? 0, !!a.heavy) && a.strike === 'pull' && this.act === act) { act.hit = true; f.fighter.drag(this); } },
          });
        }
        if (act.shots >= n && (a.strike !== 'pull' || tell.flying === 0)) act.over = true;
        break;
      }
      case 'dash': {
        if (a.phantom) {
          const distance = flat(tell.at, tell.to!), s = Math.min(distance, t * a.speed!);
          const at = { x: tell.at.x + dir.x * s, y: tell.at.y, z: tell.at.z + dir.z * s };
          if (!act.hit) act.hit = this.sweep(a, tell, at, a.reach);
          act.dashed = t;
          act.over = s >= distance;
          break;
        }
        // along the line, not to its end: one bumped aside on the way must not run on past it
        const left = (tell.to!.x - this.pos.x) * dir.x + (tell.to!.z - this.pos.z) * dir.z, step = a.speed! * DT;
        if (left > step && t < a.far! / a.speed! + 0.1) {
          this.push(dir.x * a.speed!, dir.z * a.speed!);
          if (!act.hit) act.hit = this.sweep({ ...a, arc: 360 }, tell, this.pos, a.reach);
          act.dashed = t;
        } else { this.vel.x *= 0.3; this.vel.z *= 0.3; act.over = true; }
        break;
      }
      case 'smoke': if (tell.spot) f.smoke(tell.spot, a.reach); act.over = true; break;
      case 'mark': f.mark(this); act.over = true; break;
      case 'call': this.fetched = true; f.call(this); act.over = true; break;
    }
  }
  private harm(a: Attack): number { return a.mul * this.dmg; }
  /** what that blow of its own is worth, in plain ones: for a mind that throws it by itself */
  damageMul(a: Attack): number { return this.harm(a); }
  private raidReach(at: Vec, attack: Attack, slack = 0): boolean {
    return flat(this.pos, at) <= attack.reach - slack && Math.abs(this.pos.y - at.y) < 1.25 &&
      this.fight.clear(this.chest, { ...at, y: at.y + 1.2 });
  }

  /** does the blow find the hero? true once it has, hurt or slipped */
  private sweep(a: Attack, tell: Tell, at: Vec, reach: number): boolean {
    const f = this.fight, h = f.hero.pos, dx = h.x - at.x, dz = h.z - at.z, d = Math.hypot(dx, dz), dy = h.y - at.y;
    if (d > reach + M.bodyRadius || d < (a.inside ?? 0) - M.bodyRadius) return false;
    // shoved aside by a friend since its aim was fixed, a blow still only lands inside what was drawn
    if (!a.ground && (a.strike === 'arc' || a.strike === 'ring')) {
      const ox = h.x - tell.at.x, oz = h.z - tell.at.z, o = Math.hypot(ox, oz);
      if (o > a.reach + (a.lunge ?? 0) + M.bodyRadius) return false;
      if (a.arc && o > 0.5 && Math.abs(angDiff(tell.yaw, Math.atan2(ox, oz))) > rad(a.arc) / 2) return false;
    }
    if (a.strike === 'dash') {
      const lx = tell.to!.x - tell.at.x, lz = tell.to!.z - tell.at.z, l = Math.hypot(lx, lz) || 1, ox = h.x - tell.at.x, oz = h.z - tell.at.z;
      const s = Math.max(0, Math.min(l, (ox * lx + oz * lz) / l));
      if (Math.hypot(ox - (lx / l) * s, oz - (lz / l) * s) > a.reach + M.bodyRadius) return false;
    }
    if (a.low && (dy > 0.45 || !f.hero.grounded)) return false;
    if (dy > 2 || dy < -1.6) return false;
    if (a.arc && d > 0.5 && Math.abs(angDiff(tell.yaw, Math.atan2(dx, dz))) > rad(a.arc) / 2) return false;
    if (!f.clear({ x: at.x, y: at.y + 1.2, z: at.z }, { x: h.x, y: h.y + 1.2, z: h.z })) return false;
    const l = d || 1;
    f.fighter.hurt(tell, this.harm(a), d > 0.2 ? { x: dx / l, y: 0, z: dz / l } : { x: Math.sin(this.facing), y: 0, z: Math.cos(this.facing) }, a.knock ?? 0, !!a.heavy);
    return true;
  }

  /** whatever it was doing, it is not doing it now */
  private cancel(to?: FoeState): void {
    const act = this.act;
    this.act = null;
    if (act && !act.tell.done) {
      act.tell.done = true;
      if (!act.tell.struck) { act.tell.cancelled = true; this.fight.emit({ type: 'tell_off', tell: act.tell }); }
    }
    if (to) this.enter(to);
  }

  // ---------------------------------------------------------------- taking a beating
  /** a light cut is on its way: does it step out of it? */
  slips(): boolean {
    if (this.slipT > 0) return true;
    const own = this.mind?.slips?.();
    if (own !== undefined) return own;
    if (!this.kind.evade || this.slipRest > 0 || this.st !== 'fight' || !this.grounded) return false;
    this.slipRest = this.kind.evade;
    this.slipT = FOES.slip;
    const h = this.fight.hero.pos, d = flat(this.pos, h) || 1, x = (this.pos.x - h.x) / d, z = (this.pos.z - h.z) / d, s = this.strafe;
    this.push((x * 0.6 - z * s) * FOES.slipSpeed, (z * 0.6 + x * s) * FOES.slipSpeed);
    this.fight.emit({ type: 'slipped', foe: this });
    return true;
  }
  /** the hero's blow; says what got through */
  hit(b: Blow): { amount: number; blocked: boolean; killed: boolean; weak?: Weak } {
    this.weak = null; const r = this.takes(b), weak = this.weak as Weak | null;
    if (!r.killed && this.alive && !this.yielded) this.mind?.struck?.(b, r.blocked);
    return weak && !r.killed ? { ...r, weak } : r;
  }
  private weak: Weak | null = null;
  /** the head of a district: his plate says so (src/zone/heads.ts) */ warden = false;
  private takes(b: Blow): { amount: number; blocked: boolean; killed: boolean } {
    if (this.yielded || this.waits) return { amount: 0, blocked: true, killed: false };
    const own = b.finish ? null : this.mind?.blow?.(b);
    if (own) { b = { ...b, ...own }; this.weak = own.weak ?? null; }
    const f = this.fight;
    this.hurtAt = f.time;
    this.rest = 0;
    f.dens.alarm(this);
    // (read before he looks round again: his guard is not up while he looks away)
    const looking = !!this.gaping, guards = this.guarding;
    this.gaping = null;
    if (this.st === 'fallen') {
      if (!b.heavy && !b.drop) return { amount: 0, blocked: true, killed: false };
      this.talisman = false;
      this.die('talisman');
      return { amount: b.amount, blocked: false, killed: true };
    }
    // a post on the hero's own floor with nothing between them is no perch: shot at, it comes
    if (this.perched && this.walkable) { this.perched = false; if (this.st === 'perch') this.enter('fight'); }
    // nobody is picked off from where they cannot answer: up there they duck, down here they give it up
    if (b.bolt && this.perched && !this.drop() && !this.throws(f.hero.pos, FOES.duck)) return { amount: 0, blocked: true, killed: false };
    if (b.bolt && this.noWay > FOES.loseSure) this.noWay += FOES.loseShot;
    let amount = b.amount * this.soft * (this.st === 'broken' ? FOES.brokenTakes : 1), blocked = !!own?.blocked, broke = false;
    if (this.mirror?.open && !b.finish) amount *= 0.62;
    const g = this.kind.guard;
    if (g && guards && !b.drop && Math.abs(angDiff(this.facing, Math.atan2(-b.dx, -b.dz))) < rad(g.arc) / 2) {
      if (b.heavy) broke = true;
      else { amount *= g.through; blocked = true; }
    }
    // A blow too weak to cut deeply is also less able to stagger an over-level guard.
    const poise = b.poise * overLevelTakes(this.level, f.fighter.level);
    // (whoever says himself that it did nothing to him loses nothing: the picture then says "Blocked" and no number)
    amount = own?.blocked && b.amount <= 0 && !b.poise && !b.knock ? 0 : Math.max(1, Math.round(amount));
    this.hp = Math.max(this.least, this.hp - amount);
    if (!blocked) this.struck = { at: f.time, x: b.dx, z: b.dz, hard: b.heavy || broke };
    if (this.hp <= 0) {
      if (this.talisman && !this.risen) { this.hp = 1; this.cancel('fallen'); return { amount, blocked, killed: false }; }
      if (this.mind?.last?.(b)) { this.hp = 1; return { amount, blocked, killed: true }; }
      this.die('hero');
      // off its feet with the last of them
      const k = this.kind.elite ? 0.5 : 1;
      if (b.knock) { this.push(b.dx * b.knock * k, b.dz * b.knock * k); this.vel.y = (b.heavy ? FOES.thrown : 2.2) * k; this.grounded = false; }
      return { amount, blocked, killed: true };
    }
    if (blocked) { this.strained(poise * 0.5); return { amount, blocked, killed: false }; }
    if (b.finish) { this.mend(); this.reel(FOES.parried[this.rank][1], true); return { amount, blocked, killed: false }; }
    if (this.st === 'broken' || this.strained(poise * (broke ? 2 : 1))) return { amount, blocked, killed: false };
    // a drop strike cracks what nothing else does
    if (b.drop && this.kind.cracks && this.soft === 1) { this.soft = this.kind.cracks.takes; this.reel(this.kind.cracks.stun, true); }
    else if (broke || (looking && !this.kind.elite)) this.reel(FOES.guardBreak, true);
    // an elite in its swing is not to be traded with: light cuts count, but only a heavy stops the blow
    else if (this.kind.elite && !b.heavy && this.st === 'attack' && !this.act?.tell.struck) this.poise = Math.min(this.kind.poise - 0.5, this.poise + poise);
    else if (b.heavy && !b.bolt && b.knock && !this.kind.elite && this.steady <= 0 && this.st !== 'air' && !this.perched) { this.hurl(b.dx * b.knock, b.dz * b.knock, FOES.thrown); return { amount, blocked, killed: false }; }
    else if (this.steady <= 0 && this.st !== 'air' && (this.poise += poise) >= this.kind.poise) this.reel(FOES.stagger, false);
    if (b.knock && this.st !== 'air' && !this.kind.elite) this.push(b.dx * b.knock, b.dz * b.knock);
    return { amount, blocked, killed: false };
  }
  /** off its feet, and on its back where it comes down */
  hurl(x: number, z: number, lift: number, wall = false): void {
    if (!this.alive || this.st === 'fallen' || this.boss || this.kind.elite) return;
    const fresh = this.st !== 'air';
    this.poise = 0; this.steady = FOES.down + FOES.steady;
    this.cancel('air');
    this.thrown = true;
    this.hurled = wall;
    this.push(x, z); this.vel.y = lift;
    this.grounded = false; this.peak = fresh ? this.pos.y : Math.max(this.peak, this.pos.y);
    if (fresh) this.fight.emit({ type: 'thrown', foe: this });
  }
  reel(secs: number, guard: boolean): void {
    if (!this.alive || this.st === 'fallen') return;
    this.poise = 0;
    this.steady = secs + FOES.steady;
    this.stunFor = secs;
    this.perched &&= this.kind.brain !== 'brawl';
    this.cancel('stagger');
    this.fight.emit({ type: 'stagger', foe: this, guard });
  }

  /** the hook has it: it flies to `to`; a fall on the way is its own trouble */
  yank(to: Vec): void {
    this.hookRest = RULES.yankRest;
    this.hurtAt = this.fight.time;
    this.fight.dens.alarm(this);
    if (this.loose) {
      this.talisman = false;
      if (!this.rare && this.level - this.fight.fighter.level < 3) return this.die('talisman'); // one far above you only reels
      this.hp = Math.max(1, Math.round(this.hp / 2));
    }
    this.perched = false; this.thrown = false;
    this.cancel('air');
    this.stunFor = RULES.yankStun;
    Object.assign(this.vel, this.lob({ ...to, y: Math.max(to.y, this.pos.y - 1) }, RULES.yankTime));
    this.grounded = false;
    this.peak = this.pos.y;
  }
  private rise(): void {
    this.risen = true;
    this.hp = Math.round(this.maxHp * FOES.risesWith);
    this.enter('fight');
    this.fight.emit({ type: 'rise', foe: this });
  }
  /** s that he waits at his place for a floor and a way on foot; -1: he is there */ private early = -1; /** he has looked for ways of his own */ private laid = false; /** put beside the hero in the end, where no way on foot was ever found */ private footless = false;
  /** he is not there yet: his ground isn't */ get waitsForGround(): boolean { return this.early >= 0; }
  /** A mission's man (sent for this fight, of no gang) whom the ground let fall before anybody struck him: a page opened straight in his fight puts him in before the floor or the ways are there.
   *  He counted as lost, and the fight had no end: Brother Shek, 24 December 2026. A side story's men have a gang and their own rule (zone/stories/band.ts) */
  private get tooEarly(): boolean { return !this.ran && this.committed && !this.den && !this.boss && !this.raid && !this.thrown && this.hurtAt === -Infinity; }
  private stays(at: Vec): void {
    Object.assign(this.pos, at); this.vel.x = this.vel.y = this.vel.z = 0; this.want.speed = 0; this.grounded = false; this.peak = at.y; this.way = null; this.fight.phys.teleport(this.cap, at.x, at.y + BODY_C, at.z);
  }
  private awaits(): void {
    const { fight: f, home, nav } = this, { below } = FOES.early; this.early += DT; const there = !!f.phys.below(home.x, home.y + 0.5, home.z, below);
    if (there && nav.nearest(home, FOES.early.ways)) { this.early = -1; return this.stays(home); }
    // (a floor and no way on it: somebody asked for the ways of a room before it was there, and he knows only the city's. He gets the floor round him)
    if (there && !this.laid && this.early > FOES.early.lays) { this.laid = true; const { x, y, z } = home, r = FOES.early.round, own = new GridNav(f.phys, { min: { x: x - r, y: y - 1.5, z: z - r }, max: { x: x + r, y: y + 2.4, z: z + r } }); if (own.nearest(home, FOES.early.ways)) { this.nav = own; this.early = -1; return this.stays(home); } }
    if (this.early < FOES.early.secs) return this.stays(home);
    // Reach finds a real path from a loaded floor outside the picture.
    if (this.comesAfter) return;
    // (a fight without an end is worse than a man who only fights where he stands: he comes to the hero)
    const h = f.hero.pos, d = this.kind.radius + 1.2, yaw = f.hero.facing, by = [0, 1.6, -1.6, 3.1].map((a): Vec => ({ x: h.x + Math.sin(yaw + a) * d, y: h.y + M.bodySkin, z: h.z + Math.cos(yaw + a) * d })).find((p) => f.phys.below(p.x, p.y + 0.5, p.z, 1.5) && f.clear(this.up(h), this.up(p)));
    if (!by || !f.hero.grounded) return this.stays(home);
    this.early = -1; this.footless = true; const at = this.speed > 0 ? by : there ? home : by; this.home = { ...at }; this.stays(at); console.warn(`${this.name} has no way on foot at his place: he stands beside the hero`);
  }
  private up(p: Vec): Vec { return { x: p.x, y: p.y + 1.2, z: p.z }; }

  private die(cause: Cause, /* (lost is lost: the ground was missing under him, and nobody beat him) */ credited = cause === 'hero' || cause === 'talisman' || (cause !== 'lost' && this.fight.time - this.hurtAt < 8)): void {
    if (cause === 'lost' && !credited && this.tooEarly) { this.early = 0; return this.stays(this.home); }
    if (this.boss?.routed && !this.yielded && (cause === 'fall' || cause === 'lost')) {
      this.hp = Math.max(this.hp, this.least + 1);
      this.cancelRoute();
      this.dropIn(this.home, .2);
      return;
    }
    this.cancel('dead');
    this.hp = 0;
    if (this.mirror) this.fight.remove(this.mirror);
    if (this.reflected?.open) {
      this.reflected.mirror = null;
      this.reflected.crack(2.7);
      this.fight.emit({ type: 'sever', foe: this.reflected, at: this.chest });
      this.reflected = null;
    }
    this.fight.died(this, cause, credited);
  }

  // ---------------------------------------------------------------- getting about
  private turn(to: Vec, rate: number): void {
    const dx = to.x - this.pos.x, dz = to.z - this.pos.z;
    if (Math.hypot(dx, dz) > 0.05) this.facing += angDiff(this.facing, Math.atan2(dx, dz)) * (1 - Math.exp(-rate * DT));
  }
  private push(x: number, z: number): void { this.vel.x = x; this.vel.z = z; }
  /** is there floor that way? A foe never walks, lunges or is shoved off an edge it did not choose. */
  private floor(x: number, z: number): boolean {
    const n = this.nav.nearest({ x: this.pos.x + x, y: this.pos.y, z: this.pos.z + z }, 0.6);
    return !!n && Math.abs(n.y - this.pos.y) <= M.stepHeight + 0.1;
  }
  private steer(x: number, z: number, speed: number): boolean {
    // Ranged fighters backpedal without a path. At a wall they need the
    // same sidestep as a pursuing fighter, including a check for ledges.
    if (this.side) {
      const s=this.side;
      if (this.floor(-z*s*.56,x*s*.56)) [x,z]=[-z*s,x*s];
      else if (this.floor(z*s*.56,-x*s*.56)) [x,z]=[z*s,-x*s];
    }
    if (!this.floor(x * 0.4, z * 0.4)) return false;
    this.want = { x, z, speed };
    return true;
  }

  /** on along the way to `to`; false when there is none */
  private follow(to: Vec, speed: number): boolean {
    const { nav } = this;
    this.wayT -= DT;
    if (this.grounded && (this.wayT <= 0 || !this.wayTo || flat(to, this.wayTo) > 2)) {
      this.wayT = 0.5 + (this.id % 5) * 0.05;
      this.wayTo = { ...to };
      this.way = nav.lineClear(this.pos, to) ? [{ ...to }] : nav.path(this.pos, to);
      // (a small roof is no floor of the grid: its way ends on the street below, and there he would stand and be shot at. So it is none)
      const last = this.way?.at(-1); if (last && Math.abs(last.y - to.y) > FOES.under) this.way = null;
    }
    if (!this.way) { this.noWay += DT; return false; }
    this.noWay = 0;
    while (this.way.length > 1 && flat(this.pos, this.way[0]) < 0.35 && Math.abs(this.way[0].y - this.pos.y) < 1) this.way.shift();
    const w = this.way[0], next = this.way[1];
    // The centre of the first lower tread can still leave a shoulder
    // resting on the lip above it. Finish that drop along the surveyed path.
    if (w.drop && next && !next.drop && this.comesAfter && this.pos.y > w.y + M.stepHeight &&
        flat(this.pos, w) < M.bodyRadius && Math.abs(next.y - w.y) < M.stepHeight) {
      const l = flat(w, next), ahead = Math.min(M.bodyRadius, l);
      if (l > .05) {
        const x = (next.x - w.x) / l, z = (next.z - w.z) / l;
        const ground = this.fight.phys.below(w.x + x * ahead, w.y + .5, w.z + z * ahead, 1);
        if (ground && ground.ny > .5 && Math.abs(ground.t - .5) < M.stepHeight) {
          this.want = { x, z, speed: Math.min(speed, 2) };
          return true;
        }
      }
    }
    const dx = w.x - this.pos.x, dz = w.z - this.pos.z, d = Math.hypot(dx, dz);
    if (d < 0.05) return true;
    let x = dx / d, z = dz / d;
    if (this.side) { const s = this.side; [x, z] = [x * 0.4 - z * s, z * 0.4 + x * s]; } // round whatever it was
    if (w.drop || this.way[1]?.drop || this.floor(x * 0.4, z * 0.4)) this.want = { x, z, speed: Math.min(speed, Math.max(1, d / DT / 4)) };
    if (this.st === 'home' || this.race || (this.round && this.st === 'idle' && this.round.rest <= 0)) this.facing += angDiff(this.facing, Math.atan2(x, z)) * (1 - Math.exp(-FOES.turn * DT));
    return true;
  }

  private move(): void {
    if (this.mind?.move?.()) return;
    const v = this.vel, f = this.fight, w = this.want, o = this.out;
    const lunging = this.st === 'attack' && this.act && (this.act.a.strike === 'dash' || this.act.a.lunge);
    const flying = this.st === 'air' || (this.st === 'attack' && this.act?.a.strike === 'leap' && this.act.tell.locked);
    if (this.grounded && !flying) {
      if (this.kind.hops && w.speed > 0) this.hop(w);
      else if (!this.kind.hops || !w.speed) {
        const k = 1 - Math.exp(-(this.slipT > 0 ? 3 : w.speed ? FOES.accel : lunging ? 4 : 10) * DT);
        v.x += (w.x * w.speed - v.x) * k; v.z += (w.z * w.speed - v.z) * k;
      }
      if (f.fighter.paired !== this) this.crowd();
      // the edge guard: along the edge if that has floor, else not at all
      const drops = !!(this.way?.[0]?.drop || this.way?.[1]?.drop || this.beside?.seam && this.st === 'fight') && w.speed > 0;
      const l = Math.hypot(v.x, v.z);
      if (l > 0.05 && !drops && this.grounded) {
        const s = Math.max(0.25, l * 0.06) / l;
        if (!this.floor(v.x * s, v.z * s)) {
          if (this.floor(v.x * s, 0)) v.z = 0; else if (this.floor(0, v.z * s)) v.x = 0; else v.x = v.z = 0;
        }
      }
    }
    if (!this.grounded) v.y = Math.max(v.y - FOES.gravity * DT, -M.freefallCap);

    const was = this.grounded, dy = was && v.y <= 0 ? 0 : v.y * DT, k = was ? this.wade * DT : DT, dx = v.x * k, dz = v.z * k, want = Math.hypot(dx, dz);
    const touch = f.phys.move(this.cap, dx, dy, dz, o, FILTER);
    if (was && dy === 0 && want > 1e-4 && Math.hypot(o.x, o.z) < want * 0.5) f.phys.stepUp(this.cap, dx / want, dz / want, o);
    this.pos.x += o.x; this.pos.y += o.y; this.pos.z += o.z;
    // Use actual capsule travel. A blocked throw ends here even if the player
    // turns away or an intervening wall was out of view at the time of release.
    if (this.hurled && this.st === 'air' && want > 0.08 && dx * o.x + dz * o.z < want * want * 0.45) {
      this.hurled = false;
      v.x *= -0.15; v.z *= -0.15; v.y = Math.min(0, v.y);
      f.fighter.wallImpact(this, dx / want, dz / want);
    }
    if (v.y > 0 && o.y < dy * 0.5 - 1e-4) v.y = 0;
    this.grounded = touch && v.y <= 0.5;
    if (this.grounded) { if (!was) this.land(); v.y = -2; } else this.peak = Math.max(was ? this.pos.y : this.peak, this.pos.y);
    if (this.line && this.alive) {
      const had = this.line.held, now = this.line.tick(this.pos, v, this.grounded);
      if (now !== 'free') {
        if (!had) this.cancel('air');
        this.grounded = false; this.hurled = false; this.peak = this.pos.y;
        f.phys.teleport(this.cap, this.pos.x, this.pos.y + BODY_C, this.pos.z);
        if (now === 'up') { this.thrown = false; this.enter('stagger'); }
      }
    }
    if (this.alive && this.home.y - this.pos.y > FOES.early.below && this.tooEarly && !f.phys.below(this.pos.x, this.pos.y + 0.5, this.pos.z, FOES.early.below)) return this.die('lost');
    if (this.pos.y < KILL_Y && this.alive) this.die(this.thrown && this.fight.time - this.hurtAt < 8 ? 'fall' : 'lost'); // (thrown over the edge by the hero is a fall like any other)
    this.watch(w);
  }

  private hop(w: Foe['want']): void {
    const v = this.vel, f = this.fight;
    if (f.beatNow && !this.hopped) {
      this.hopped = true;
      // no further than the corner it is making for, and only onto floor
      const air = FOES.beat / 2, next = this.way?.[0];
      let s = Math.min(w.speed * 1.7, next ? (flat(this.pos, next) + 0.2) / air : Infinity);
      if (!this.way?.some((p) => p.drop)) { let n = 0; while (s > 0.5 && !this.floor(w.x * s * air, w.z * s * air) && ++n <= 200) s *= 0.6; if (n > 200) { endless('how far a foe hops', 200); s = 0; } }
      v.y = (FOES.gravity * air) / 2;
      this.push(w.x * s, w.z * s);
      this.grounded = false;
      this.peak = this.pos.y;
    } else { if (!f.beatNow) this.hopped = false; v.x *= 0.75; v.z *= 0.75; }
  }

  /** he stands right before this one, no further than their two bodies are wide */
  private touches(): boolean {
    const { pos } = this.fight.hero, dx = pos.x - this.pos.x, dz = pos.z - this.pos.z;
    return Math.hypot(dx, dz) < this.kind.radius + M.bodyRadius + 0.12 && Math.abs(pos.y - this.pos.y) < 1.8 && dx * Math.sin(this.facing) + dz * Math.cos(this.facing) > 0;
  }
  /** elbow room from the others and from the hero */
  private crowd(): void {
    const apart = (p: Vec, r: number, k: number) => {
      const dx = this.pos.x - p.x, dz = this.pos.z - p.z, d = Math.hypot(dx, dz), m = this.kind.radius + r;
      if (d < m && d > 1e-3 && Math.abs(p.y - this.pos.y) < 1.8) { this.vel.x += (dx / d) * (m - d) * k; this.vel.z += (dz / d) * (m - d) * k; }
    };
    // A reserve changing ends gives way to the man defending the lane.
    // Share the same separation impulse equally between two active fighters.
    for (const o of this.fight.foes) if (o !== this && o.alive && o.st !== 'air') {
      const held = this.line && o.line && this.waits !== o.waits;
      apart(o.pos, o.kind.radius + 0.25, held ? (this.waits ? 8 : 2) : 5);
    }
    const { hero, fighter } = this.fight;
    if (fighter.act) {
      // Only a man on his feet can plant one and turn away. A hit
      // reaction already has its own impulse, as does a body going down.
      if (this.st !== 'fight' && this.st !== 'attack') return;
      // A reserve walking along the roof has no target plate yet, but
      // still occupies the lane while the active pair change places.
      const reserve = this.waits && this.line && !this.line.held && this.st === 'fight';
      if ((!this.open && !reserve) || Math.abs(this.pos.y - hero.pos.y) >= 1.6) return;
      const pair = fighter.paired;
      // A dash, dodge or cut meant to pass through still does. A guard
      // rushing a planted sword arm has to stop short or pass to one side.
      // The shared mark outlasts the actual blow. Once the victim is
      // down the next guard can step over him during the follow-through.
      if (pair?.alive && pair !== this) this.passBy(hero.pos, pair.pos);
      else if (!fighter.act.move.through && this.act?.a.strike !== 'dash' && hero.st === 'move' && hero.grounded) {
        // Teachers and duellists place their own feet. Pushing one back
        // during the windup spoils a lesson or moves a timed strike.
        // Street fighters and the guards on safety lines can give way.
        if (!this.mind || this.whole || this.line) this.passBy(hero.pos);
      }
    } else if (this.act?.a.strike !== 'dash' && hero.st === 'move') {
      apart(hero.pos, M.bodyRadius + 0.1, 3);
      // A baton step can carry a guard right through a stationary target.
      // Plant short even when the player hasn't thrown a cut of his own.
      if (this.line && this.st === 'attack' && hero.grounded && Math.abs(this.pos.y - hero.pos.y) < 1.6) this.passBy(hero.pos);
    }
  }

  /** Two people locked together occupy the space between them. Carry
   *  the third man's step along that line, shedding only the inward part
   *  of his momentum. The ordinary edge and wall tests still follow. */
  private passBy(h: Vec, other = h): void {
    const x = other.x - h.x, z = other.z - h.z, span = x * x + z * z;
    const dx = this.pos.x - h.x, dz = this.pos.z - h.z;
    const t = span > .001 ? clamp((dx * x + dz * z) / span, 0, 1) : 0;
    const rx = dx - t * x, rz = dz - t * z, d = Math.hypot(rx, rz);
    // Two opponents can close by a hand's width. Someone still coming
    // up behind them leaves the same room he'd give a pair.
    const duelling = h === other && !this.waits;
    const room = this.kind.radius + M.bodyRadius - (duelling ? .12 : 0);
    if (d > room + .2) return;
    const nx = d > .001 ? rx / d : Math.cos(this.facing), nz = d > .001 ? rz / d : -Math.sin(this.facing);
    // A collision with a lone fighter stops only the step that would
    // go through him. A locked pair has time to be seen in advance.
    const v = this.vel, out = duelling && d > room ? (room - d) / DT : Math.min(2.8, (room - d) * 15);
    const push = Math.max(0, out - v.x * nx - v.z * nz);
    v.x += nx * push;
    v.z += nz * push;
  }

  private land(): void {
    const f = this.fight, fall = this.peak - this.pos.y;
    this.hurled = false;
    this.mind?.land?.(fall);
    if (!this.alive || this.yielded || this.gone) return;
    if (this.st === 'air') {
      this.vel.x *= 0.3; this.vel.z *= 0.3;
      if (this.boss && !this.thrown) { this.way = null; this.peak = this.pos.y; return this.enter('fight'); } // (he meant to)
      if (this.falls === 'his') {
        const what = landing(fall);
        if (what === 'dead') return this.die('fall');
        if (what === 'hurt') this.hp = Math.max(Math.min(this.hp, 1), this.hp - this.maxHp * hurtBy(fall));
        this.enter(what === 'hurt' || this.thrown ? 'down' : 'stagger');
      } else if (fall > RULES.fallKill) return this.die('fall');
      else
      if (fall > RULES.fallFrom) {
        this.hp -= this.maxHp * RULES.fallPerMetre * fall;
        if (this.hp <= 0) return this.die('fall');
        this.enter('down');
      } else if (this.thrown) this.enter('down');
      else {
        this.enter('stagger');
        f.emit({ type: 'stagger', foe: this, guard: false });
      }
      this.poise = 0; this.steady = FOES.steady + (this.thrown ? FOES.down : 0); this.thrown = false;
    }
    this.way = null;
    this.peak = this.pos.y;
    // come down somewhere no foot goes: back onto the floor beside it, or it is gone
    if (this.alive && !this.footless && !this.nav.nearest(this.pos, 0.9)) {
      const back = this.nav.nearest(this.pos, 4);
      if (!back) return this.die('lost');
      Object.assign(this.vel, this.lob(back, 0.4));
      this.grounded = false;
      // (sliding off an edge touches it for a few ticks: one hop, not one a tick)
      if (f.time - this.hoppedOff > 0.5) this.hops++;
      this.hoppedOff = f.time;
    }
  }

  /** wanting to walk and going nowhere: sidestep, look for another way, and in the end be put back */
  private watch(w: Foe['want']): void {
    const m = this.mark;
    if (!w.speed || !this.alive) { m.t = 0; this.side = 0; this.stuck = 0; Object.assign(m, this.pos); return; }
    m.t += DT;
    if (m.t < 0.8) return;
    const went = Math.hypot(this.pos.x - m.x, this.pos.y - m.y, this.pos.z - m.z);
    if (went > 0.25 * this.wade) { this.side = 0; this.stuck = 0; }
    else { this.stuck += m.t; this.side = this.side ? -this.side : this.fight.rng.sign(); this.wayT = 0; }
    Object.assign(m, this.pos);
    m.t = 0;
    // Committed pursuers try a physical step through Reach. Snapping one to the
    // nearest grid point can put him through the very wall that stopped him.
    if (this.stuck < 4 || this.comesAfter) return;
    const n = this.nav.nearest(this.pos, 4);
    if (n) { Object.assign(this.pos, n); this.fight.phys.teleport(this.cap, n.x, n.y + BODY_C, n.z); this.rescued++; this.stuck = 0; }
  }
}

/**
 * A foe's step in to his blow, m/s with `left` seconds to go: a long one takes longer, none is a leap. It swells and falls off
 * into the blow, so that he strides and his feet can follow. A short one is as quick as it ever was: while he steps in he can do
 * nothing else, and a spearman who goes back before you has to do so until the last moment. The ticks of it add up to `far`.
 * (Every one was the whole way in 0.14 s, up to 24 m/s from a standstill: he slid in on one leg.)
 */
export function strideIn(far: number, left: number, wind: number): number {
  const n = Math.round(clamp(far / 8 + 0.1, 0.14, Math.min(0.4, wind - 0.1)) / DT), at = Math.round(left / DT); // (`at`: ticks to go, the last is 1)
  if (at < 1 || at > n) return 0;
  const x = (n + 1 - at) / (n + 1), share = (u: number) => Math.sin(Math.PI * u ** 0.8);
  let sum = 0;
  for (let i = 1; i <= n; i++) sum += share(i / (n + 1));
  return (far * share(x)) / (sum * DT);
}
/** how far into its telegraph a blow is, 0 to 1 */
export const tellProgress = (t: Tell, now: number): number => clamp((now - t.t0) / Math.max(1e-3, t.strikeAt - t.t0), 0, 1);

// A ride on the roof of the 6:10 (row K28), without a renderer: the page, the bot and the tests all run this one. What
// line it is and who is on the roof are asked for apart (RunOptions): with no power only the brake's sparks show who is there.
import type { Look } from '../actors/mover';
import { Bot, type Skill } from '../combat/bot';
import { Fight } from '../combat/fight';
import type { FightControls } from '../combat/fighter';
import type { Vec } from '../core/hook';
import { Physics } from '../core/physics';
import { Place } from '../core/place';
import { Rides, type Ride } from '../core/rides';
import { angDiff, clamp } from '../core/rng';
import type { Foe } from '../foes/foe';
import { M } from '../metrics';
import { CarHooks } from '../move/cars';
import { Climber } from '../move/climber';
import { Moves } from '../moves/moves';
import { King, kingKind, kingOf, type Ground } from './king';
import { about, LINE, lineFor, type Asked, type Course, type Stretch } from './line';
import { Passing } from './passing';
import { alongAt, CAR, carAt, CARS, Frame, IRONS, NINE, RoofFight, Roofs, trainSpec } from './train';

/** Mrs Fong's ten, group by group (no runner among them: he would fetch more, out of nowhere) */
const WAVES = [2, 2, 3, 3];
export const BRAKE = {
  /** the squeal comes first (s); then sparks for so long, and then dark again at least so long */
  squeal: 0.5, sparks: 2, dark: 2.4,
  /** what it takes off the train (m/s2): the line's own fall gives it back */
  slows: 0.62,
  /** for so long after the sparks nobody strikes at what he cannot see any more */
  after: 0.5,
} as const;
const DT = M.tick, G = 9.81;

/** The Rail King's hand on the brake of a train with no power: the only light there is */
export class Brake {
  on = false; t = 0; pulls = 0;
  /** 0 to 1: how bright the sparks are */
  get glow(): number { return this.on && this.t > BRAKE.squeal ? clamp((this.t - BRAKE.squeal) / 0.12, 0, 1) * clamp((BRAKE.squeal + BRAKE.sparks - this.t) / 0.3, 0, 1) : 0; }
  pull(): void { if (this.on || this.t < BRAKE.dark) return; this.on = true; this.t = 0; this.pulls++; }
  /** half of it, at the end of the line: it stays on */
  tick(): void { this.t += DT; if (this.on && this.t > BRAKE.squeal + BRAKE.sparks) { this.on = false; this.t = 0; } }
}

export type RunEvent = { type: 'stretch'; to: Stretch } | { type: 'squeal' } | { type: 'fell' } | { type: 'up' } | { type: 'arrived' } | { type: 'men'; n: number };
export interface RunOptions { line?: Asked; /** who fights him: one man with a blade as long as the roof is wide, or ten who drop on to it out of the dark */ against?: 'blade' | 'gang' | null; level?: number; seed?: number | string; /** begin so far along the line (m) */ from?: number }

/** back on his feet, he has at least so long until the next beam (s) */
const SEES = 1.8;
export class Run {
  readonly rides: Rides; readonly ride: Ride; readonly roofs: Roofs; readonly fight: Fight; readonly moves: Moves; readonly passing: Passing;
  readonly hooks = new CarHooks(); readonly frame: Frame; readonly brake = new Brake();
  king: Foe | null = null;
  time = 0;
  /** 0 clear to 1 black, for who draws */
  black = 0;
  falls = 0; arrived = false;
  /** how far the ride turned him in this tick (rad): the lens and the bot turn with it */
  onTurn: ((by: number) => void) | null = null;
  private readonly all: RoofFight;
  private ears: ((e: RunEvent) => void)[] = [];
  private free = 0; private here: Stretch; private back = 0; private lit = -9; private stood = { car: NINE, z: -3 };
  private waves = 0;

  private constructor(readonly place: Place, readonly course: Course, readonly o: RunOptions) {
    const { phys } = place, level = o.level ?? 4;
    this.free = course.begins;
    this.rides = new Rides(phys, [trainSpec(course, () => this.pace())]); this.ride = this.rides.rides[0];
    const { ride } = this, from = Math.max(course.start, o.from ?? 0);
    ride.shut.delete('start');
    if (course.begins || o.from) { this.free = course.begins ? course.limit(from) : 12; if (!ride.bring(1, course.end - from, { x: 0, y: -9e3, z: 0 })) throw new Error(`the train cannot begin at ${from}`); }
    this.roofs = new Roofs(ride); this.frame = new Frame(ride); this.frame.goes(NINE);
    const at = this.roofs.point(NINE, 0, -3), hero = new Climber(place, { ...at, y: at.y + 0.05 }, ride.cars[NINE].pose.yaw); hero.umbrella = false;
    ride.aboard = NINE; // (or the train would go one tick without him)
    let all: RoofFight | null = null;
    this.fight = new Fight({ place, hero, level, seed: o.seed ?? 'six-ten', nav: this.roofs, aboard: () => all!.aboard, moved: () => this.moved() });
    all = this.all = new RoofFight(this.fight, this.roofs);
    hero.vital = { hp: 0, max: 0 };
    const f = this.fight.fighter; Object.defineProperties(hero.vital, { hp: { get: () => f.hp, set: (v: number) => { f.hp = v; } }, max: { get: () => f.maxHp } });
    this.moves = new Moves(this.fight, { does: (id) => id === 'slide' || id === 'duck' || id === 'brace' }); this.fight.moves = this.moves;
    this.passing = new Passing(this.fight, this.moves, ride, course);
    this.hooks.add(ride, IRONS); this.hooks.give(hero);
    this.here = about(course, this.at).stretch;
    if (o.against === 'blade') {
      const p = this.roofs.point(NINE, 0, 4); this.king = this.fight.spawn('red_pole', level, p, { nav: this.roofs, facing: ride.cars[NINE].pose.yaw + Math.PI, own: kingKind(level, this.passing, () => this.ground, () => this.falls) }); this.king.wake();
    }
  }
  static async open(o: RunOptions = {}): Promise<Run> {
    const course = lineFor(o.line ?? { crossings: 3, power: true }), phys = await Physics.create();
    // (the valley's floor, and nothing else: what the train goes by is worked out, not solid)
    const place = new Place(phys, { solids: [{ tone: 'floor', x: 0, y: -0.5, z: 0, hx: 900, hy: 0.5, hz: 700 }], anchors: [], updrafts: [], labels: [], spawn: { x: 0, y: 0, z: 0 } });
    return new Run(place, course, o);
  }
  on(f: (e: RunEvent) => void): void { this.ears.push(f); }
  private tell(e: RunEvent): void { for (const f of this.ears) f(e); }
  get hero(): Climber { return this.fight.hero as Climber; }
  /** so far along the line he is (m) */
  get at(): number { const { i, l } = carAt(this.ride, this.hero.pos); return alongAt(this.ride, i, clamp(l.z, -CAR.hz, CAR.hz)); }
  get stretch(): Stretch { return this.here; }
  /** down there with no light but the brake's: 0 (day, or lamps) to 1 */
  get dark(): number { return !this.course.power && (this.here.sort === 'rock' && this.here.id !== 'the shed') ? 1 : 0; }

  /** what the train asks of the King just now */
  get ground(): Ground {
    const s = this.at, turned = this.course.stretches.findIndex((x) => x === this.here), last = this.course.stretches.findIndex((x) => x.crossing === this.course.crossings), part = turned >= last ? 'third' : turned >= 3 ? 'second' : 'first', lean = this.course.bank(s);
    return { part, withBeams: this.here.crossing === 2, twice: turned >= 5, high: Math.abs(lean) < 0.03 ? 0 : lean > 0 ? 1 : -1 };
  }
  /** how fast it may go now */
  private pace(): number { return this.course.power ? this.course.limit(this.ride.s) : this.free; }

  tick(c: FightControls, look: Look): void {
    this.time += DT;
    if (!this.course.power) this.rolls();
    const { fight, ride, hero } = this;
    fight.tick(c, look);
    const now = about(this.course, this.at).stretch;
    if (now !== this.here) { this.here = now; this.tell({ type: 'stretch', to: now }); }
    if (ride.aboard !== null && hero.grounded) { this.frame.goes(ride.aboard); this.stood = { car: ride.aboard, z: carAt(ride, hero.pos).l.z }; }
    if (this.o.against === 'gang') this.men();
    if (!this.arrived && ride.at !== null && ride.s > this.course.start + 5) { this.arrived = true; ride.dwell({ least: 1e9 }); this.tell({ type: 'arrived' }); }
    // (he has no home to go back to, and what has been cut stays cut)
    const k = this.king;
    if (k?.alive && !k.yielded) { if (fight.fighter.alive && k.awake) this.kingHp = k.hp; else if (fight.fighter.alive) { k.wake(); k.hp = Math.min(k.hp, this.kingHp); } }
    this.rises();
  }
  private kingHp = Infinity;
  /** what is left of the King (0 to 1), as it stays when he himself falls */
  get kingLeft(): number { const k = this.king; return k ? clamp(Math.min(k.hp, this.kingHp) / k.maxHp, 0, 1) : 1; }
  /** The page was closed in the middle of it: the train is as far along as it was, the two of them stand on its last roof, and he keeps his wounds. Both, because
   *  the ride says how far he can be cut in each part of it. False: it could not be done, and it begins at the start */
  resumes({ at, share }: { at: number; share: number }): boolean {
    const { king, ride, roofs, course, hero } = this, { aboard, to } = ride; if (!king || king.yielded) return false; ride.aboard = null; ride.to = null;
    if (!ride.bring(1, course.end - clamp(at, course.start, course.end - 60), { x: 0, y: -9e3, z: 0 })) { ride.aboard = aboard; ride.to = to; return false; }
    const his = roofs.point(NINE, 0, 4), mine = roofs.point(NINE, 0, -3), { yaw } = ride.cars[NINE].pose; hero.teleport({ ...mine, y: mine.y + 0.05 }, yaw); king.carry(() => his, 0); king.facing = yaw + Math.PI; ride.aboard = NINE; this.frame.goes(NINE); this.stood = { car: NINE, z: -3 };
    this.here = about(course, this.at).stretch; this.kingHp = king.hp = Math.max(1, Math.round(king.maxHp * share)); return true;
  }
  private moved(): void {
    const { hero } = this, by = this.rides.tick(hero);
    if (by) this.onTurn?.(by);
    this.all.moved(); this.hooks.moved(); this.passing?.tick();
  }

  // ---------------------------------------------------------------- with no power
  /** with no power: what the hill gives it, less what the wheels and the brake take */
  private rolls(): void {
    const { brake, ride } = this;
    if (this.time < 1.5) return;
    if (ride.at !== null && ride.to === null && !this.arrived) ride.send('end');
    const was = brake.on && brake.t > BRAKE.squeal;
    brake.tick();
    this.free = clamp(this.free + (G * this.course.fall(ride.s) - 0.03 - (was && this.free > 8 ? BRAKE.slows : 0)) * DT, 0, LINE.rock + 1);
    if (this.dark && !this.arrived) {
      // for the corners first; then for Tao, whenever it has been dark long enough and there is somebody to see
      const alive = this.fight.foes.some((f) => f.alive && !f.yielded), wait = this.waves < 2 ? BRAKE.dark + 1.2 : BRAKE.dark;
      if (!brake.on && brake.t > wait && (alive || brake.t > 6)) { brake.pull(); if (brake.on) this.tell({ type: 'squeal' }); }
    }
    if (brake.glow > 0.15 || !this.dark) this.lit = this.time;
    this.fight.shield = this.time - this.lit > BRAKE.after;
  }
  /** Mrs Fong's, off the ribs of the tunnel and on to the roof: two, two, three and three of them, all the way down the bend */
  private men(): void {
    const alive = this.fight.foes.filter((f) => f.alive && !f.yielded);
    for (const f of alive) if (!f.awake && !this.fight.fighter.down) f.wake();
    if (!this.dark || this.waves >= WAVES.length || alive.length > 0 || this.ride.s < this.course.stretches.find((x) => x.low === -1 && x.sort === 'rock')!.from + 150 + this.waves * 175 || this.fight.fighter.down || this.course.end - this.ride.s < 260) return;
    const n = WAVES[this.waves++], h = carAt(this.ride, this.hero.pos);
    for (let i = 0; i < n; i++) {
      const z = clamp(h.l.z + (i % 2 ? -1 : 1) * (3.6 + i * 0.9), -CAR.hz + 0.8, CAR.hz - 0.8), p = this.roofs.point(h.i, (i % 3 - 1) * 0.7, z);
      const f = this.fight.spawn('cleaver_boy', this.fight.fighter.level, { ...p, y: p.y + 1.9 }, { nav: this.roofs }); f.falls = 'his'; f.wake();
    }
    this.tell({ type: 'men', n });
  }

  // ---------------------------------------------------------------- when he falls
  private rises(): void {
    const { hero, fight } = this;
    if (!hero.dead && fight.fighter.alive) { this.black = Math.max(0, this.black - DT * 2.5); this.back = 0; return; }
    if (this.back === 0) { this.falls++; this.tell({ type: 'fell' }); }
    this.back += DT; this.black = clamp((this.back - (hero.dead ? 0.15 : 0.9)) * 4, 0, 1);
    if (this.back < 1.6) return;
    const p = this.roofs.point(this.stood.car, 0, clamp(this.stood.z, -CAR.hz + 2, CAR.hz - 3));
    // (not with a beam just before him: he has to see it come. It goes by while it is still dark)
    if ((this.passing.due(p)?.t ?? Infinity) < SEES && this.back < 1.6 + SEES + 0.5) return;
    fight.fighter.revive(); hero.revive({ ...p, y: p.y + 0.05 }, this.ride.cars[this.stood.car].pose.yaw, fight.fighter.maxHp); fight.shield = false; this.ride.aboard = this.stood.car;
    this.back = 0; this.tell({ type: 'up' });
  }
}

/** Somebody who has ridden it before: an ordinary player (combat/bot.ts) who goes under what is over the roof, and gets back on when he is thrown off. */
export class Rider {
  readonly bot: Bot;
  private react: number; private heeds = true; private seen: object | null = null; private slid = new WeakSet<object>();
  constructor(readonly run: Run, skill?: Skill, seed: number | string = 'rider') { this.bot = new Bot(run.fight, skill, seed, { ranged: false, hook: false, heavy: true }); this.react = 0.45; this.bot.look.yaw = run.ride.cars[NINE].pose.yaw + Math.PI; }
  get hand() { return this.bot.hand; }
  get look() { return this.bot.look; }
  /** how often it forgets a beam */
  forgets = 0.06;
  private n = 0;
  private stick(x: number, z: number): void { const s = Math.sin(this.look.yaw), c = Math.cos(this.look.yaw), m = this.hand.move; m.x = c * x - s * z; m.y = -s * x - c * z; }
  think(): void {
    const { run, hand } = this, { fight, passing, ride } = run, { hero } = fight, foe = run.king && !run.king.yielded ? run.king : null, yaw = ride.cars[CARS - 1].pose.yaw;
    const { l, i } = carAt(ride, hero.pos), ahead = { x: Math.sin(yaw), z: Math.cos(yaw) };
    if (hero.st === 'hang' || hero.st === 'zip') { hand.now += DT; this.stick(Math.sin(hero.facing), Math.cos(hero.facing)); return; }
    if (passing.slip && !hero.grounded) {
      // off it: he looks for the nearest iron and throws
      hand.now += DT; hand.move.x = hand.move.y = 0;
      const irons = run.hooks.near(hero.eye, 40), e = hero.eye, best = irons.sort((a, b) => Math.hypot(a.x - e.x, a.y - e.y, a.z - e.z) - Math.hypot(b.x - e.x, b.y - e.y, b.z - e.z))[0];
      if (best) { this.look.yaw += angDiff(this.look.yaw, Math.atan2(-(best.x - e.x), -(best.z - e.z))) * 0.3; this.look.pitch += (Math.atan2(best.y - e.y, Math.hypot(best.x - e.x, best.z - e.z)) - this.look.pitch) * 0.3; if (hero.hook && passing.slip.t > 0.3) hand.tap('grapple'); }
      return;
    }
    const due = passing.due(hero.pos);
    if (due && due.beam !== this.seen) { this.seen = due.beam; this.n++; this.react = 0.32 + 0.3 * Math.abs(Math.sin(this.n * 12.9898) * 43758.5453 % 1); this.heeds = Math.abs(Math.sin(this.n * 78.233) * 12543.123 % 1) >= this.forgets; }
    this.bot.think();
    if (!foe) this.edge(l, i, yaw);
    // under the rail: at the last moment, towards him and to one side
    const tell = fight.director.tells.find((t) => t.foe === foe && !t.struck && t.attack.mul > 0), left = tell ? tell.strikeAt - fight.time : Infinity;
    if (tell && foe && left < 0.42 && hero.grounded && hero.st === 'move' && !this.slid.has(tell)) {
      const x = foe.pos.x - hero.pos.x, z = foe.pos.z - hero.pos.z, d = Math.hypot(x, z) || 1; this.stick(x / d, z / d); hand.tap('dodge'); this.slid.add(tell); return;
    }
    if (due && this.heeds && due.t < this.react && !passing.low && hero.grounded) { this.stick(ahead.x, ahead.z); hand.release('attack'); hand.tap('dodge'); }
  }
  /** he does not walk off it */
  private edge(l: Vec, i: number, yaw: number): void {
    const { hand } = this, s = Math.sin(this.look.yaw), c = Math.cos(this.look.yaw), m = hand.move, wx = -s * m.y + c * m.x, wz = -c * m.y - s * m.x, k = Math.cos(yaw), q = Math.sin(yaw);
    let x = wx * k - wz * q, z = wx * q + wz * k;
    if (Math.abs(l.x) > CAR.hx - 0.5 && x * l.x > 0) x = -Math.sign(l.x) * 0.3;
    if ((i === CARS - 1 && l.z < 1 - CAR.hz && z < 0) || (i === 0 && l.z > CAR.hz - 1 && z > 0)) z = 0;
    this.stick(x * k + z * q, z * k - x * q);
  }
}
export { King, kingOf };

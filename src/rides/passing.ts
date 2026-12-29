// What goes by a train (row K28), and what it does to whoever is in its way: beams at the height of a head, rock a hand's breadth
// from the low side, the ceiling. None of it is solid while he rides: a solid beam at 21 m/s would stop the ride, or drag him
// through it. Everything is worked out in the frame of his car, tick by tick, so nothing can be jumped over however fast it goes.
//
//   Duck     the dodge, with a beam on its way: he goes down and stays down until it is over him
//   Brace    a parry against a blow no parry stops: the blade holds, and he is driven back three metres
//   Slip     thrown off, he keeps the train's speed for a while: time for the hook, or for his hands
import RAPIER from '@dimforge/rapier3d-compat';
import type { Tell } from '../combat/events';
import type { Fight } from '../combat/fight';
import type { Vec } from '../core/hook';
import { G_SHELL, groups } from '../core/physics';
import { fromCar, type Ride } from '../core/rides';
import type { Foe } from '../foes/foe';
import { M } from '../metrics';
import type { Climber } from '../move/climber';
import type { Slide } from '../moves/arts/slide';
import { DT, type Art, type Moves, type Press } from '../moves/moves';
import { about, BEAM, type Beam, type Course } from './line';
import { alongAt, CAR, carAt, CARS } from './train';

export const HITS = {
  /** a beam: a third of him, and on his back */
  beam: 0.34,
  /** the rock along his shoulder, or his head */
  scrape: 0.07,
  /** how long before a beam the dodge is a duck, and the longest he stays down (s) */
  duckFrom: 0.95, duckMost: 1.2,
  /** ... and how fast that carries him, at first (m/s) */
  duckSpeed: 8,
  /** driven back so far by a blow he held (m), in so long (s), and what it takes of his breath */
  back: 3, backTime: 0.36, breath: 22,
  /** off the train, its speed leaves him by this much a second (1/s); at the end of a line it does not leave him at all */
  drag: 0.32,
  /** this near the side or the end, a blow that puts him down puts him over it (m) */
  over: 1.7,
  /** on his own feet he comes no nearer to the side than this (m): a dodge runs on into a sprint, and the roof is two dodges wide */
  foot: 0.34,
} as const;

export type PassEvent =
  /** something goes by overhead, or close beside him: for the ears and the lens */
  | { type: 'beam'; beam: Beam } | { type: 'struck'; what: 'beam' | 'rock' } | { type: 'ducked'; beam: Beam }
  | { type: 'thrown' } | { type: 'back'; how: 'hook' | 'hands' | 'feet' } | { type: 'lost' };

export class Duck implements Art {
  readonly id = 'duck'; readonly button = 'dodge';
  run: { x: number; z: number; t: number; beam: Beam } | null = null;
  constructor(private readonly m: Moves, private readonly passing: Passing) {}
  get busy(): boolean { return this.run !== null; }
  /** how far down he is, 0 to 1 */
  low = 0;
  hands(p: Press): void {
    const { fight } = this.m, { hero: h, fighter } = fight, { run } = this;
    this.low = Math.max(0, Math.min(1, this.low + (run ? DT / 0.1 : -DT / 0.16)));
    if (run) {
      if (!fighter.alive || h.st !== 'move' || !h.grounded || run.t > HITS.duckMost || this.passing.gone(run.beam)) { this.run = null; return; }
      const k = HITS.duckSpeed * Math.max(0, 1 - run.t / 0.75);
      h.drive(run.x * k, run.z * k); run.t += DT;
      return;
    }
    const a = fighter.act, due = this.passing.due(h.pos);
    if (!due || due.t > HITS.duckFrom || !fighter.alive || h.st !== 'move' || !h.grounded || fighter.floored || fighter.plunge || fighter.paired || h.stamina < h.dodgeCost) return;
    if (a?.move.commit && a.t >= a.move.commit[0] && a.t < a.move.commit[1]) return;
    if (!this.m.pressed(p.c, 'dodge')) return;
    h.stamina -= h.dodgeCost; fighter.act = null; fighter.parrying = 0; fighter.counter = 0;
    // (the way he points; let alone, he drops where he is)
    this.run = { x: p.stick === null ? 0 : Math.sin(p.stick), z: p.stick === null ? 0 : Math.cos(p.stick), t: 0, beam: due.beam };
    if (p.stick !== null) h.facing = p.stick;
    this.m.did('duck');
  }
  meets(tell: Tell): boolean { if (!this.run || tell.attack.low) return false; this.m.fight.emit({ type: 'evade', tell, slip: false }); return true; }
}

export class Brace implements Art {
  readonly id = 'brace'; readonly button = 'parry';
  private run: { x: number; z: number; t: number } | null = null;
  constructor(private readonly m: Moves) {}
  get busy(): boolean { return this.run !== null; }
  hands(): void {
    const r = this.run, { hero: h } = this.m.fight;
    if (!r) return;
    if (r.t >= HITS.backTime || !h.grounded || h.st !== 'move') { this.run = null; return; }
    const n = HITS.backTime, k = (1.6 - 1.2 * (r.t / n)) * (HITS.back / n);
    h.drive(r.x * k, r.z * k); r.t += DT;
  }
  meets(tell: Tell, _mul: number, d: Vec): boolean {
    const { fight } = this.m, { fighter, hero } = fight;
    if (this.run) return true;
    if (fighter.parrying <= 0 || !tell.attack.heavy || !hero.grounded) return false;
    const l = Math.hypot(d.x, d.z) || 1;
    this.run = { x: d.x / l, z: d.z / l, t: 0 }; fighter.parrying = 0; hero.stamina = Math.max(0, hero.stamina - HITS.breath);
    hero.facing = Math.atan2(-d.x, -d.z);
    fight.emit({ type: 'clang' }); fight.freeze(4, tell.foe); this.m.did('brace', tell.foe);
    return true;
  }
}

/** a hand over the stick: what he does by himself */
export class Climbs implements Art {
  readonly id = 'climbs'; readonly button = 'jump';
  constructor(private readonly m: Moves, private readonly passing: Passing) {}
  /** hanging from the side with the rock closing in, he pulls himself up */
  hands(p: Press): void {
    const h = this.m.fight.hero;
    if (h.st !== 'hang' || !this.passing.closing) return;
    const yaw = h.facing, s = Math.sin(p.look.yaw), c = Math.cos(p.look.yaw), x = Math.sin(yaw), z = Math.cos(yaw), move = { x: c * x - s * z, y: -s * x - c * z }, own = p.c;
    p.c = { move, isHeld: (a) => own.isHeld(a), heldFor: (a) => own.heldFor(a), consume: (a, b) => a !== 'jump' && a !== 'dodge' && own.consume(a, b) };
  }
}

export class Passing {
  readonly duck: Duck;
  readonly slide: Slide;
  /** thrown off or jumped off: the train's speed that he still has (m/s, the world's axes), and how long he has been gone */
  slip: { x: number; y: number; z: number; t: number; aside: number } | null = null;
  private ears: ((e: PassEvent) => void)[] = [];
  private was = new Map<object, number>();
  private aboard = false;
  private carV = { x: 0, y: 0, z: 0 };
  private hurtT = 0;
  private readonly shell: Shell;
  /** the way it goes along its line: 1 with the first car ahead, -1 with the last. All that comes is told from there */ way: 1 | -1 = 1; private over = false;
  /** it goes the other way now */
  turns(way: 1 | -1): void { this.way = way; this.was.clear(); }
  /** how close the rock will be, where he hangs, in a moment */
  closing = false;
  private readonly deaf: () => void;

  constructor(readonly fight: Fight, readonly m: Moves, readonly ride: Ride, readonly course: Course) {
    this.duck = new Duck(m, this); this.slide = m.arts.find((a) => a.id === 'slide') as Slide;
    // (after the Slide, which is the answer when a blow and a beam come together)
    (m.arts as Art[]).push(this.duck, new Brace(m), new Climbs(m, this));
    this.shell = new Shell(fight);
    this.deaf = fight.on((e) => {
      if (this.over || e.type !== 'hurt' || !e.tell.attack.heavy || (e.how !== 'down' && fight.fighter.hp > 0)) return;
      this.throws(e.dx, e.dz);
    });
  }
  on(f: (e: PassEvent) => void): void { this.ears.push(f); }
  private tell(e: PassEvent): void { for (const f of this.ears) f(e); }
  private get hero(): Climber { return this.fight.hero as Climber; }

  /** nothing goes by any more */
  end(): void { this.over = true; this.deaf(); this.shell.end(); }

  // ---------------------------------------------------------------- where things are
  /** so far along the line somebody there is (m) */
  along(p: Vec): number { const { i, l } = carAt(this.ride, p); return this.way * alongAt(this.ride, i, l.z); }
  /** the next beam for somebody there, and in how many seconds */
  due(p: Vec): { beam: Beam; t: number } | null {
    const s = this.along(p), beam = this.course.beams.find((b) => b.s > s);
    return beam && this.ride.v > 1 ? { beam, t: (beam.s - s) / this.ride.v } : null;
  }
  gone(b: Beam): boolean { return this.along(this.fight.hero.pos) > b.s + 0.5; }
  /** he is under it now, whatever comes */
  get low(): boolean {
    const { hero: h, fighter: f } = this.fight;
    return !!this.duck.run || this.slide.busy || h.dodging >= 0 || f.down || (!!f.floored && f.floored.t < 0.85) || h.st === 'hang' || h.st === 'mantle';
  }

  // ---------------------------------------------------------------- one tick, after the rides and all they take along
  tick(): void {
    const { hero: h, ride, course } = this;
    if (this.hurtT > 0) this.hurtT -= DT;
    this.slips();
    this.keeps();
    const at = carAt(ride, h.pos), s = this.way * alongAt(ride, at.i, at.l.z), up = at.l.y - CAR.roof, here = about(course, s);
    this.shell.goes(ride, at.i, here, !this.slip && !h.dead);
    if (h.dead) { this.was.delete(this); return; }
    // the beams that have gone over him since the last tick
    const was = this.was.get(this) ?? s;
    this.was.set(this, s);
    if (s - was > 0 && s - was < 5) for (const b of course.beams) if (b.s > was && b.s <= s) this.beam(b, up, at.l.x);
    for (const f of this.fight.foes) this.passes(f);
    this.rock(at, s, up, here);
  }
  /** what a beam costs whoever stands under it, as a share of his health (the city's signals cost less: city-king.ts) */
  takes: number = HITS.beam;
  private beam(b: Beam, up: number, x: number): void {
    this.tell({ type: 'beam', beam: b });
    const tall = this.low ? 0.8 : 1.72;
    if (up + tall < BEAM.low || up > BEAM.high || Math.abs(x) > BEAM.half + M.bodyRadius) { if (this.low && up > -0.5 && up < 0.5) this.tell({ type: 'ducked', beam: b }); return; }
    const c = this.ride.cars[0].pose, back = { x: -this.way * Math.sin(c.yaw), y: 0, z: -this.way * Math.cos(c.yaw) };
    if (!this.fight.fighter.scathe('beam', this.takes, back, 9, 'down')) return;
    this.tell({ type: 'struck', what: 'beam' });
    if (!this.hero.grounded) { this.hero.vel.x += back.x * 5; this.hero.vel.z += back.z * 5; }
  }
  /** they know the line and bow to every beam. One who reels does not */
  private passes(f: Foe): void {
    const s = this.along(f.pos), was = this.was.get(f) ?? s;
    this.was.set(f, s);
    if (!f.alive || f.kind.elite || f.yielded || (f.st !== 'stagger' && f.st !== 'broken') || s - was <= 0 || s - was > 5 || !this.course.beams.some((b) => b.s > was && b.s <= s)) return;
    const yaw = this.ride.cars[0].pose.yaw;
    f.hit({ amount: Math.round(f.maxHp * 0.6), poise: 9, knock: 9, heavy: true, dx: -this.way * Math.sin(yaw), dz: -this.way * Math.cos(yaw) });
  }
  /** the rock beside him, or the wall of a kitchen, and what is over his head */
  private rock(at: ReturnType<typeof carAt>, s: number, up: number, here: ReturnType<typeof about>): void {
    const { hero: h, ride } = this, side = Math.sign(at.l.x) || 1, gap = side > 0 ? here.left : here.right, most = CAR.hx + gap - M.bodyRadius;
    if (h.st === 'hang' || h.st === 'mantle') { const soon = about(this.course, s + ride.v * 1.4); this.closing = Math.min(gap, side > 0 ? soon.left : soon.right) < 0.85; } else this.closing = false;
    if (here.stretch.sort === 'open') return;
    const l = { ...at.l }, off = ride.aboard === null;
    let met = false;
    if (Math.abs(l.x) > most && h.st !== 'zip') {
      met = true; l.x = side * Math.max(0, most);
      if (l.y > CAR.roof - 2.1 && Math.abs(l.x) < CAR.hx + M.bodyRadius && l.y < CAR.roof) { l.x = side * (CAR.hx - 0.6); l.y = CAR.roof + 0.04; } // (no room there: up on to the roof with him)
    }
    if (up + 1.75 > here.over) { l.y = CAR.roof + here.over - 1.75; h.vel.y = Math.min(0, h.vel.y); met ||= up > here.over; }
    if (l.x !== at.l.x || l.y !== at.l.y) {
      const p = fromCar(at.pose, l);
      if (h.st === 'hang' || h.st === 'mantle') h.teleport(p, h.facing); else h.carry(p, 0);
      const yaw = at.pose.yaw, across = h.vel.x * Math.cos(yaw) - h.vel.z * Math.sin(yaw);
      if (met && across * side > 0) { h.vel.x -= across * Math.cos(yaw); h.vel.z += across * Math.sin(yaw); }
      if (met && this.hurtT <= 0 && this.fight.fighter.scathe('rock', HITS.scrape, { x: -side * Math.cos(yaw), y: 0, z: side * Math.sin(yaw) }, 4, 'stagger')) { this.hurtT = 0.7; this.tell({ type: 'struck', what: 'rock' }); }
    }
    // off it, in there: under the wheels
    if (off && l.y < -0.4) { this.tell({ type: 'lost' }); h.die(); }
  }

  // ---------------------------------------------------------------- over the side
  /** Only a jump or a blow takes him off the roof, never his own feet. */
  private keeps(): void {
    const { hero: h, ride } = this;
    if (ride.aboard === null || !h.grounded || h.dead) return;
    const { i, l, pose } = carAt(ride, h.pos), x = Math.max(-CAR.hx + HITS.foot, Math.min(CAR.hx - HITS.foot, l.x)), z = i === CARS - 1 ? Math.max(l.z, -CAR.hz + HITS.foot) : i === 0 ? Math.min(l.z, CAR.hz - HITS.foot) : l.z;
    if ((x === l.x && z === l.z) || Math.abs(l.y - CAR.roof) > 0.4) return;
    h.carry(fromCar(pose, { x, y: l.y, z }), 0);
    const c = Math.cos(pose.yaw), s = Math.sin(pose.yaw); let a = h.vel.x * c - h.vel.z * s, b = h.vel.x * s + h.vel.z * c;
    if (a * (l.x - x) > 0) a = 0; if (b * (l.z - z) > 0) b = 0;
    h.vel.x = a * c + b * s; h.vel.z = -a * s + b * c;
  }
  /** a blow that puts him down, near an edge and towards it, puts him over it */
  private throws(dx: number, dz: number): void {
    const { hero: h, ride, fight } = this;
    if (ride.aboard === null || !h.grounded) return;
    const { i, l, pose } = carAt(ride, h.pos), c = Math.cos(pose.yaw), s = Math.sin(pose.yaw), x = dx * c - dz * s, z = dx * s + dz * c;
    const sideways = Math.abs(x) > 0.3 && CAR.hx - l.x * Math.sign(x) < HITS.over, behind = i === CARS - 1 && z < -0.5 && CAR.hz + l.z < HITS.over;
    if ((!sideways && !behind) || about(this.course, alongAt(ride, i, l.z)).stretch.sort !== 'open' || fight.fighter.hp <= 0) return;
    fight.fighter.floored = null; h.grounded = false;
    const a = sideways ? Math.sign(x) * 6.5 : 0, b = sideways ? 0 : -6;
    h.vel.x = a * c + b * s; h.vel.y = 4.6; h.vel.z = -a * s + b * c;
    this.tell({ type: 'thrown' });
  }
  private slips(): void {
    const { hero: h, ride } = this, on = ride.aboard !== null;
    if (this.aboard && !on && !h.dead) {
      // what the ride gave him as he left it is taken out again: it is carried here, or the air would eat it within a step
      const { x, y, z } = this.carV;
      if (h.st !== 'zip' && h.st !== 'vault') { h.vel.x -= x; h.vel.z -= z; if (!h.grounded) h.vel.y -= y; }
      this.slip = { x, y: 0, z, t: 0, aside: 0 };
    }
    if (on || h.dead || h.grounded) { if (this.slip && !h.dead && on) this.tell({ type: 'back', how: this.slip.aside ? 'hook' : h.st === 'hang' || h.st === 'mantle' ? 'hands' : 'feet' }); this.slip = null; }
    this.aboard = on;
    if (on) { const c = ride.cars[ride.aboard!]; this.carV = { x: (c.pose.x - c.prev.x) / DT, y: (c.pose.y - c.prev.y) / DT, z: (c.pose.z - c.prev.z) / DT }; }
    const s = this.slip;
    if (!s) return;
    s.t += DT;
    // (on a line that hangs from the train he goes with the train, bend and all)
    if (h.st === 'zip') { s.aside = 1; const c = ride.cars[carAt(ride, h.pos).i]; s.x = (c.pose.x - c.prev.x) / DT; s.z = (c.pose.z - c.prev.z) / DT; } else { const k = Math.exp(-(h.st === 'glide' ? 4 : 1) * HITS.drag * DT); s.x *= k; s.z *= k; }
    const l = Math.hypot(s.x, s.z) * DT; if (l < 1e-5) return;
    const free = h.place.phys.sweepBall(M.bodyRadius, h.pos.x, h.pos.y + 0.9, h.pos.z, (s.x * DT) / l, 0, (s.z * DT) / l, l) / l;
    h.carry({ x: h.pos.x + s.x * DT * free, y: h.pos.y, z: h.pos.z + s.z * DT * free }, 0);
  }
}

/** Rock for the lens alone: two sides and a ceiling that go along with his car, as near as the real ones are there. */
class Shell {
  private readonly walls: RAPIER.RigidBody[]; private readonly world: RAPIER.World;
  constructor(fight: Fight) {
    const { world } = fight.phys; this.world = world;
    this.walls = [[0.5, 5, 16], [0.5, 5, 16], [6, 0.5, 16]].map(([x, y, z]) => {
      const body = world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(0, -900, 0));
      world.createCollider(RAPIER.ColliderDesc.cuboid(x, y, z).setCollisionGroups(groups(G_SHELL, 0xffff)), body);
      return body;
    });
  }
  end(): void { for (const w of this.walls) this.world.removeRigidBody(w); }
  /** over the valley there are two as well while he is `on` it: the lens keeps inside the masts, or they would go by between it and him */
  goes(ride: Ride, car: number, here: ReturnType<typeof about>, on: boolean): void {
    const { pose } = ride.cars[car], put = (b: RAPIER.RigidBody, l: Vec | null): void => { const p = l ? fromCar(pose, l) : { x: 0, y: -900, z: 0 }; b.setTranslation(p, false); b.setRotation(pose.rot, false); };
    const rock = here.stretch.sort !== 'open', y = CAR.roof + 2, left = rock ? here.left : 3.3, right = rock ? here.right : 3.3, sides = rock || on;
    put(this.walls[0], sides ? { x: CAR.hx + left + 0.5, y, z: 0 } : null);
    put(this.walls[1], sides ? { x: -(CAR.hx + right + 0.5), y, z: 0 } : null);
    put(this.walls[2], rock ? { x: 0, y: CAR.roof + here.over + 0.5, z: 0 } : null);
  }
}

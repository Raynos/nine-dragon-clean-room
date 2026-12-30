// Mission 1, steps 3 and 4: two cable cars on one loop of cable. When one brakes, both stop, side by side; he hooks over to the
// other, beats the man at the brake, pulls the handle, and has about six seconds to hook back before they have run apart.
// If he misses, the hook bites the end platform of his own car: he hits it hard, and climbs up hurt.
//
// His own car stands still and the gorge goes by it (Drift); only the other one is moved. twoCars(game) gives the one pair of a game,
// whoever asks first; `tick()` once a tick after the fight's; `use()` when he presses the action key and `prompt` is not null.
import type RAPIER from '@dimforge/rapier3d-compat';
import type { Fight } from '../combat/fight';
import type { Vec } from '../core/hook';
import { fromCar, toCar, type Ride, type Rides, type RideSpec } from '../core/rides';
import { clamp } from '../core/rng';
import type { Foe } from '../foes/foe';
import { send } from '../foes/kinds';
import type { Nav, Way } from '../foes/nav';
import { M } from '../metrics';
import { cableLine, CABLE_CAR, CarHooks, openingCar, PLATFORM, ROOF_RAIL } from './cars';
import type { Climber } from './climber';
import { clip, Deck, DeckFight } from './deck';
import { findLip } from './feel-walls';
import { N } from './numbers';

const { hx, hz, roof } = CABLE_CAR;
/** from middle to middle of the two lines (m): 12 from edge to edge. The other one runs on the left, +x, the opposite way */
export const APART = 12 + 2 * hx;
/** in a car's own frame: the posts whose lamps he hooks on to, on the side of the other car; the handle; and the plank's middle line */
export const LAMPS = { own: [0, -6], far: [0], x: hx - 0.2, up: roof + 1.9 } as const;
export const HANDLE = { x: 1, z: 5.5, high: 1.3 } as const;
export const PLANK = { z: 3, half: 0.45, thick: 0.05 } as const;
/** where the other car waits in the haze until the line stops, and how much line there is each way (m) */
const HAZE = 360, LINE = 420;
/** the ring under the platform's edge that catches him, and from how far (m) */
const END = { x: 0, y: 0.05, z: PLATFORM.z1 - 0.1 }, FAR = 60;
/** they never run further apart than this while he is on the wrong one (m) */
const WAITS = 28;
/** how hard each pulls away while he has to get back (m/s2): that is what makes it six seconds. And how fast the line runs again */
const CREEP = 0.18, RUNS = 4;
/** the other one comes out of the haze: at this speed (m/s), from so far (m), and brakes to a stop beside him (m/s2) */
const COMES = 22, LEAD = 62, BRAKE = 7;

export type GapState = 'runs' | 'brakes' | 'stands' | 'apart' | 'home';
export type GapEvent =
  /** the cars jerk and hang still */ | 'stopped' /** the plank lies, the plank is gone */ | 'plank' | 'pulled'
  /** he has landed hard on the other roof */ | 'over' /** the handle goes over */ | 'handle'
  /** the hook has the platform; he hits it */ | 'missed' | 'slammed' /** he stands on his own car's roof again */ | 'home';

/** how the gorge goes by his car (pages/one/types.ts): whoever stops the line sets `to` (m/s) */
export interface Drifts { speed: number; to: number }
/** the other car, for the page's rides: 17.2 m to the left of his, the other way round. TwoCars says how fast it goes */
export const farCar = (): RideSpec => ({
  ...cableLine('far', [{ x: APART, y: 0, z: LINE }, { x: APART, y: 0, z: -LINE }], [{ id: 'far-from', at: { x: APART, y: 0, z: HAZE } }, { id: 'far-to', at: { x: APART, y: 0, z: -HAZE } }]), car: openingCar(), speed: 0,
});

/** the ground of whoever comes over: both roofs, and the plank as long as it lies */
export class Bridge implements Nav {
  constructor(private readonly own: Deck, private readonly far: Deck, private readonly lies: () => boolean) {}
  private side(p: Vec): Deck | null { return this.own.on(p) ? this.own : this.far.on(p) ? this.far : null; }
  private end(d: Deck, in_: number): Vec { return d.point(hx - in_, d === this.own ? PLANK.z : -PLANK.z); }
  private onPlank(p: Vec): Vec | null {
    if (!this.lies()) return null;
    const a = this.end(this.own, 0), b = this.end(this.far, 0), dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, t = clamp(((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz), 0, 1);
    return { x: a.x + dx * t, y: a.y + dy * t, z: a.z + dz * t };
  }
  nearest(p: Vec, r = Infinity): Vec | null {
    const all = [this.own.nearest(p, r), this.far.nearest(p, r), this.onPlank(p)], far = (q: Vec) => Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z);
    return all.filter((q): q is Vec => q !== null && far(q) <= r).sort((q, s) => far(q) - far(s))[0] ?? null;
  }
  path(from: Vec, to: Vec): Way[] | null {
    const goal = this.nearest(to, 1.6), there = goal && this.side(goal);
    if (!goal || !there) return null;
    if (this.side(from) === there) return [goal];
    if (!this.lies()) return null;
    const other = there === this.own ? this.far : this.own;
    return [...(this.side(from) ? [this.end(other, 0.8)] : []), this.end(there, 0.8), goal];
  }
  lineClear(from: Vec, to: Vec): boolean { const a = this.side(from); return a !== null && a === this.side(to); }
}

export class TwoCars {
  state: GapState = 'runs';
  readonly own: Deck;
  readonly far: Deck;
  readonly bridge: Bridge;
  /** the man at the brake */
  guard: Foe | null = null;
  /** the plank's two ends, or null when it isn't there */
  plank: { a: Vec; b: Vec } | null = null;
  /** how far the handle has gone over, 0 to 1 */
  pulled = 0;
  /** seconds since the cars began to run apart */
  since = 0;
  on: ((e: GapEvent) => void) | null = null;
  /** who stands at the brake, when it is not a plain guard: set it before the line stops. His line is put on him here */
  sends: ((at: Vec, facing: number) => Foe) | null = null;
  /** Are his five down? The plank goes then, or as soon as he is over there himself */
  fiveDown: () => boolean = () => true;
  private readonly farFight: DeckFight;
  private wood: RAPIER.RigidBody | null = null;
  private goes = 0;
  private left = 0;
  private wasOver = false;
  private missing = false;
  private flew = false;

  private v = 0;
  /** s that it has been within a hand's breadth of its place */ private rolls = 0;
  readonly hooks = new CarHooks();

  constructor(readonly o: { fight: Fight; hero: Climber; own: Ride; far: Ride; drift: Drifts; level: number; /** his kind */ kind?: string; /** m: the other car comes from so far; left out: out of the haze */ lead?: number }) {
    const { own, far, fight } = o, { hooks } = this;
    this.own = new Deck(own, 0, roof); this.far = new Deck(far, 0, roof); this.farFight = new DeckFight(fight, this.far);
    this.bridge = new Bridge(this.own, this.far, () => this.plank !== null);
    const lamp = (id: string, z: number, on: () => boolean) => ({ id, car: 0, rail: ROOF_RAIL, at: { x: LAMPS.x, y: LAMPS.up, z }, land: { x: hx - 1.3, y: roof, z }, on });
    const back = () => this.state === 'apart' && !this.missing;
    hooks.add(far, LAMPS.far.map((z, i) => lamp(`far-lamp-${i}`, z, () => this.state === 'stands' && !this.plank && !this.over)));
    hooks.add(own, [...LAMPS.own.map((z, i) => lamp(`own-lamp-${i}`, z, () => back() || (this.state === 'stands' && this.over))),
      { id: 'own-end', car: 0, at: END, land: { x: 0, y: 0, z: PLATFORM.z1 + 0.6 }, reach: FAR, on: () => back() && this.late }]);
    far.spec.speed = () => this.v;
  }
  /** A return to Dragon Gate can interrupt the boarding fight. The plank
   *  has its own solid floor, separate from either car's colliders. */
  stop(): void {
    this.on = null;
    if (this.plank) this.lay(false);
    if (this.guard && !this.guard.gone) this.o.fight.remove(this.guard);
    this.guard = null;
  }
  /** is he on the other car? */
  get over(): boolean { return this.farFight.aboard; }
  /** for the fight: is he on either? */
  get aboard(): boolean { return this.over || this.o.own.aboard === 0; }
  /** the roof he came from is out of his hook's reach, and only its end is left */
  get late(): boolean { const e = this.o.hero.eye; return this.state === 'apart' && LAMPS.own.every((_, i) => { const a = this.hooks.get(`own-lamp-${i}`)!; return Math.hypot(a.x - e.x, a.y - e.y, a.z - e.z) > M.grappleRange; }); }
  /** where he can pull the handle now, or null */
  get prompt(): Vec | null {
    if (this.state !== 'stands' || this.pulled > 0 || !this.over || !this.guardDown) return null;
    const p = this.far.point(HANDLE.x, HANDLE.z), h = this.o.hero.pos;
    return Math.hypot(p.x - h.x, p.z - h.z) < 1.8 && Math.abs(p.y - h.y) < 1 ? p : null;
  }
  /** beaten: down for good, or over the side on his line */
  get guardDown(): boolean { const g = this.guard; return !!g && (!g.alive || g.gone || !!g.line?.held); }

  /** The line stops: the other car comes out of the haze, and both hang still side by side */
  brake(): void {
    if (this.state !== 'runs') return;
    const { far } = this.o;
    this.state = 'brakes'; this.rolls = 0; this.v = COMES; far.place(LINE - (this.o.lead ?? LEAD), 1); far.v = COMES; this.own.ride.lidKept = far.lidKept = true; this.man();
  }
  /** For the beat with the five: the line stops now, or, `fresh`, has already stopped and the plank lies. They come as soon as `plank` is not null, and it goes when `down` says so */
  five(fresh: boolean, down: () => boolean): void {
    this.fiveDown = down;
    if (fresh) { this.set(); this.lay(true); } else this.brake();
  }
  /** Put there at once, for who comes in here: side by side, the five beaten, the man at the brake fresh. `pulled`: he has been beaten too, and the handle has just gone over */
  set(pulled = false): void {
    const { far, drift, fight } = this.o;
    if (this.guard && !this.guard.gone) fight.remove(this.guard);
    this.guard = null; if (this.plank) this.lay(false);
    this.v = 0; drift.speed = drift.to = 0; far.place(LINE, 1); this.own.ride.lidKept = far.lidKept = true;
    this.missing = this.flew = this.wasOver = false; this.since = this.left = 0; this.pulled = pulled ? 1 : 0; this.state = pulled ? 'apart' : 'stands';
    if (!pulled) this.man();
  }
  /** he stands with his back to the handle */
  private man(): void {
    const { fight, level, kind = 'baton' } = this.o, p = this.far.point(HANDLE.x, HANDLE.z - 0.9), facing = this.far.pose.yaw + Math.PI, g = this.guard = this.sends?.(p, facing) ?? send(fight, kind, level, p, { nav: this.far, facing });
    g.falls = 'his'; g.line = clip(this.far, p); g.line.climbs = false;
  }
  /** he pulls the handle */
  use(): boolean { if (!this.prompt) return false; this.pulled = 1e-6; const h = this.o.hero, q = this.own.pose; h.facing = Math.atan2(q.x - h.pos.x, 0); this.on?.('handle'); return true; }

  /** once a tick, after the fight's own */
  tick(): void {
    const { hero } = this.o;
    this.hooks.moved(); this.farFight.moved();
    this.pace();
    const { over } = this;
    if (this.guard) {
      if (this.guard.line) this.guard.line.climbs = false;
      // (on his line he is out of it: else the fight would go on, and the view with it, for a man who only hangs there)
      if (this.guard.line?.held) { this.guard.yielded = true; this.guard.awake = false; }
      if (over && this.guard.alive && !this.guard.awake && !this.guard.yielded) this.guard.wake();
    }
    // (they came over the plank: from now on this roof is their ground, and carries them)
    for (const f of this.o.fight.foes) if (f.nav === this.bridge && this.own.on(f.pos)) { (f as { nav: Nav }).nav = this.own; f.line ??= clip(this.own, f.pos); }
    if (this.state === 'stands') {
      if (this.plank && (over || this.fiveDown())) this.lay(false);
      if (this.pulled > 0) { this.pulled = Math.min(1, this.pulled + M.tick / 0.5); if (this.pulled === 1) { this.state = 'apart'; this.since = 0; } }
    }
    // hard, on both legs
    if (hero.st === 'zip' || hero.st === 'vault') this.flew = true;
    else if (this.flew && hero.grounded) { this.flew = false; if (over && !this.wasOver) { hero.stumble(); this.on?.('over'); } }
    this.wasOver = over;
    if (this.state === 'apart') this.back(hero, this.hooks);
  }

  private pace(): void {
    const { far, drift } = this.o, z = far.cars[0].pose.z;
    if (this.state === 'brakes') {
      const d = z - this.own.pose.z; far.v = this.v = Math.min(COMES, Math.sqrt(2 * BRAKE * Math.max(0, d)));
      // (they share one cable: his own begins to brake with it)
      if (d < (COMES * COMES) / (2 * BRAKE)) drift.to = 0;
      // (and it stands there after so long, however slowly it still creeps: its brake can take away just what this gives it, tick after tick, and then no plank would ever fall)
      if (d < 0.03) { this.v = 0; this.rolls += M.tick; if (far.v < 0.02 || this.rolls > 0.5) { far.v = 0; this.state = 'stands'; this.on?.('stopped'); this.lay(true); } }
    } else if (this.state === 'apart') {
      // (no further than this as long as he is on the wrong one)
      const gone = this.own.pose.z - z, each = Math.min(CREEP * (this.since += M.tick), Math.max(0, (WAITS - gone) * 0.25)); this.v = 2 * each; drift.to = each;
    } else if (this.state === 'home') { this.v = Math.min(2 * RUNS, this.v + 2 * M.tick); drift.to = RUNS; }
  }
  private back(hero: Climber, hooks: CarHooks): void {
    if (this.own.on(hero.pos) && hero.grounded) { this.state = 'home'; this.missing = false; this.on?.('home'); return; }
    if (hero.dead) { this.missing = false; return; }
    const ring = hooks.get('own-end')!, flies = hero.st === 'zip' || hero.st === 'vault', l = toCar(this.own.pose, hero.pos), low = l.y;
    // (over the end platform he jumps for the roof: that is no fall)
    const home = Math.abs(l.x) < hx + 0.5 && l.z > PLATFORM.z1 - 0.6 && l.z < hz + 0.5 && low > -0.4;
    this.left -= M.tick;
    if (!flies) {
      this.missing = false;
      // he has let the lamps go by and falls: his hook takes the end of the car by itself, as soon as it sees it
      if (!hero.grounded && hero.holdsOn === null && !home && low < roof - 2 && this.left <= 0) { this.left = 0.1; if (this.sees(hero.eye, ring)) hero.hookTo(ring); }
      return;
    }
    if (!this.missing && hero.ropeTo === ring) { this.missing = true; this.on?.('missed'); }
    if (!this.missing) return;
    const p = hero.eye, d = Math.hypot(ring.x - p.x, ring.y - p.y, ring.z - p.z);
    if (d > 2.2) return;
    const { pose } = this.own, at = fromCar(pose, { x: clamp(toCar(pose, hero.pos).x, -0.9, 0.9), y: -1.6, z: PLATFORM.z1 - 0.5 }), to = fromCar(pose, { x: 0, y: 0, z: 1 }), lip = findLip(hero.place.phys, at, to.x - pose.x, to.z - pose.z, 1, 2.2, N.handOut);
    if (!lip) return;
    this.missing = false; hero.slam(lip, 0.15); this.on?.('slammed');
  }
  private sees(e: Vec, a: Vec): boolean { const x = a.x - e.x, y = a.y - e.y, z = a.z - e.z, d = Math.hypot(x, y, z); return !this.o.hero.place.phys.cast(e.x, e.y, e.z, x / d, y / d, z / d, d - 0.5); }

  private lay(there: boolean): void {
    const { phys } = this.o.hero.place;
    if (this.wood) { phys.world.removeRigidBody(this.wood); this.wood = null; }
    if (!there) { this.plank = null; this.on?.('pulled'); return; }
    const a = this.own.point(hx - 0.5, PLANK.z), b = this.far.point(hx - 0.5, -PLANK.z), x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, l = Math.hypot(x, y, z), flat = Math.hypot(x, z), yaw = Math.atan2(x, z) / 2, tip = -Math.atan2(y, flat) / 2;
    const rot = { x: Math.cos(yaw) * Math.sin(tip), y: Math.sin(yaw) * Math.cos(tip), z: -Math.sin(yaw) * Math.sin(tip), w: Math.cos(yaw) * Math.cos(tip) };
    this.wood = phys.addStatic([{ x: a.x + x / 2, y: a.y + y / 2 + PLANK.thick, z: a.z + z / 2, hx: PLANK.half, hy: PLANK.thick, hz: l / 2, rot }]);
    this.plank = { a, b }; this.on?.('plank');
  }
}

/** what of a game the two cars need: `pages/one`'s has it all */
export interface CarGame { fight: Fight; hero: Climber; rides: Rides; drift: Drifts; level?: number; /** TwoCars.o.lead */ lead?: number }
// One city fight can outlast several complete sets of cars.
const pairs = new WeakMap<Rides, TwoCars>();
/** The city draws both cars before boarding and lends him the hooks only
 *  while he is aboard. Standalone rides install theirs immediately. */
export function twoCars(g: CarGame, hooks: 'install' | 'manual' = 'install'): TwoCars {
  let two = pairs.get(g.rides);
  if (!two) {
    two = new TwoCars({ fight: g.fight, hero: g.hero, own: g.rides.get('roof'), far: g.rides.get('far'), drift: g.drift, level: Math.max(1, (g.level ?? 4) - 1), lead: g.lead });
    pairs.set(g.rides, two);
    if (hooks === 'install') two.hooks.give(g.hero);
  }
  return two;
}

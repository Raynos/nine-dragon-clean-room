// The lane of five homes with guards round its corners, for the tests: he is a point that walks in, takes something and runs.
import type { Vec } from '../../src/core/hook';
import { Physics } from '../../src/core/physics';
import { into, out, route } from '../../src/enter/folk';
import type { Flat } from '../../src/enter/homes';
import { House, type Happened, type Him } from '../../src/enter/house';
import { GridNav } from '../../src/foes/nav';
import { Chase, type Told } from '../../src/guards/chase';
import { giveBack, homeOf, watchOf } from '../../src/guards/door';
import type { Runner } from '../../src/guards/guard';
import { Street } from '../../src/guards/street';
import { M } from '../../src/metrics';
import { Days } from '../../src/residents/day';
import { Ways } from '../../src/residents/ways';
import { Clock } from '../../src/zone/clock';
import guards from '../../src/zone/parts/guards';
import type { Neighbours } from '../../src/zone/parts/neighbours';
import { NET, PLACES, plotOf, PLOTS, WIDE } from '../enter/lane';
import { GUARD_BOX, GUARD_POSTS, laneWalls } from '../enter/lane-ends';

const days = new Days(new Ways(NET), PLACES), T = M.tick, far = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.z - b.z);
let phys: Physics, nav: GridNav;
const ready = async (): Promise<void> => { if (phys) return; phys = await Physics.create(); phys.addStatic(laneWalls().map((b) => ({ ...b }))); phys.refreshQueries(); nav = new GridNav(phys, GUARD_BOX); };
export class Lane {
  static async open(hour?: number): Promise<Lane> { await ready(); return new Lane(hour); }
  readonly clock: Clock; readonly houses: House[]; readonly chase: Chase; readonly kept: Neighbours = {}; readonly purse = { coins: 200 }; readonly save = guards.fresh(); readonly told: (Told & { t: number })[] = []; readonly heard: (Happened & { t: number; home: string })[] = []; t = 0; popped = 0;
  readonly him: Him; readonly runner: Runner; private had = new Map<string, Vec>();
  private constructor(hour = 20.7) {
    const time = { t: 0, seed: 7 }; this.clock = new Clock(time); time.t = this.clock.until(hour); const houses: House[] = [];
    this.chase = new Chase(new Street(phys, nav, { posts: GUARD_POSTS, home: homeOf(houses) }), { save: this.save, clock: this.clock, purse: this.purse });
    const watch = watchOf(() => this.chase); houses.push(...PLOTS.map((p) => new House(p.id, { days, clock: this.clock, neighbours: this.kept, purse: this.purse, frame: p.frame, sheet: p.small.sheet, watch }))); this.houses = houses; giveBack(this.chase, houses);
    for (const h of houses) h.on((e) => this.heard.push({ ...e, t: this.t, home: h.id })); this.chase.on((h) => this.told.push({ ...h, t: this.t }));
    this.him = { pos: { x: 0, y: 0, z: WIDE / 2 }, speed: 0, moves: false, hands: { held: () => false, hit: () => false } }; this.runner = { pos: this.him.pos, vel: { x: 0, y: 0, z: 0 }, grounded: true, yaw: 0 };
  }
  tick(): void {
    this.clock.tick(T); for (const h of this.houses) h.tick(T, this.him); this.runner.pos = this.him.pos; this.chase.tick(T, this.runner); this.t += T;
    // everybody in uniform, whoever moves them: nobody is there all at once, and nobody jumps
    const now = [...this.chase.guards.map((g) => g.pos), ...this.houses.flatMap((h) => h.guards.map((g) => g.pos))]; const was = [...this.had.values()];
    for (const p of now) if (!was.some((q) => far(p, q) < 0.35) && this.chase.street.shows(p, this.him)) this.popped++; this.had = new Map(now.map((p, i) => [String(i), { ...p }]));
  }
  wait(secs: number): this { this.runner.vel.x = this.runner.vel.z = this.him.speed = 0; for (let i = 0; i < secs / T; i++) this.tick(); return this; }
  until(is: () => boolean, most: number): this { const from = this.t; while (!is()) { if (this.t - from > most) throw new Error(`not within ${most} s: ${this.chase.phase} ${this.houses.map((h) => h.mood)} ${JSON.stringify(this.chase.guards.map((g) => [g.does, g.pos, g.goal]))}`); this.wait(T); } return this; }
  walk(to: Vec, pace: number = M.walkSpeed): this { for (let i = 0; i < 4000; i++) { const p = this.him.pos, d = far(p, to); if (d < 0.03) break; const s = Math.min(d, pace * T); this.runner.vel = { x: (to.x - p.x) / d * pace, y: 0, z: (to.z - p.z) / d * pace }; this.him.speed = pace; this.him.pos = { x: p.x + (to.x - p.x) / d * s, y: 0, z: p.z + (to.z - p.z) / d * s }; this.tick(); } return this; }
  house(id: string): House { return this.houses.find((h) => h.id === id)!; }
  enter(id: string, to: Flat, pace?: number): this { const h = this.house(id), p = plotOf(id); this.walk({ x: p.door.x, y: 0, z: WIDE / 2 }, pace).walk(h.door, pace); for (const q of route(h.home.way, h.home.way[0], to)) this.walk(out(p.frame, q[0], q[1]), pace); return this; }
  leave(id: string, pace?: number): this { const h = this.house(id), p = plotOf(id); for (const q of route(h.home.way, into(p.frame, this.him.pos), h.home.way[0])) this.walk(out(p.frame, q[0], q[1]), pace); this.walk(h.door, pace); return this.walk({ x: p.door.x, y: 0, z: WIDE / 2 }, pace); }
  /** as the button does it */
  steal(id: string, thing: string): this { const h = this.house(id), x = h.home.owned.find((o) => o.id === thing)!; (h as unknown as { take(o: unknown): void }).take(x); return this; }
  told_(type: Told['type'], more: Record<string, unknown> = {}): (Told & { t: number }) | undefined { return this.told.find((h) => h.type === type && Object.entries(more).every(([k, v]) => (h as unknown as Record<string, unknown>)[k] === v)); }
}

// A piece of ground with guards on it and somebody who runs from them, for the tests: the ten stacked streets of the engine study, 8 m
// apart, with their routes in tiles as the page has them. He goes by the same routes at his own pace; he is a point that walks.
import type { Vec } from '../../src/core/hook';
import { Physics } from '../../src/core/physics';
import { cellOf, type CellId } from '../../src/core/space';
import { Place } from '../../src/core/place';
import type { Way } from '../../src/foes/nav';
import { Chase, type ChaseOptions, type Told } from '../../src/guards/chase';
import type { Runner } from '../../src/guards/guard';
import { Street, type StreetOptions } from '../../src/guards/street';
import { M } from '../../src/metrics';
import { grounds } from '../../src/page/grounds/levels';
import { bakeWays, type Baked } from '../../src/ways/bake';
import { TileNav } from '../../src/ways/nav';
import guards from '../../src/zone/parts/guards';

export const level = (n: number): number => 60 + n * 8, v = (x: number, y: number, z: number): Vec => ({ x, y, z });
/** behind the houses of every street */
export const POSTS: readonly Vec[] = Array.from({ length: 10 }, (_, i) => [[-14, -29], [14, -29], [-14, 29], [14, 29]].map(([x, z]) => v(x, level(i), z))).flat();
let made: Promise<{ phys: Physics; baked: Baked }> | null = null;
export const town = (): Promise<{ phys: Physics; baked: Baked }> => (made ??= (async () => {
  const phys = await Physics.create(), built = await grounds[0].make(); new Place(phys, built.geo);
  const ids = new Set<CellId>(); for (const x of [-20, 20]) for (const z of [-20, 20]) for (let y = 50; y < 150; y += 20) ids.add(cellOf(x, y, z));
  return { phys, baked: bakeWays(phys, [...ids]) };
})());

export class Run {
  readonly nav = new TileNav(); readonly street: Street; readonly chase: Chase; readonly heard: (Told & { t: number })[] = []; readonly save = guards.fresh(); readonly purse = { coins: 100 }; readonly clock = { now: 1000 };
  him: Runner; t = 0; way: Way[] = []; pace: number = M.runSpeed; /** farthest any guard has been from a floor (m); half a foot over an edge counts as half a metre, and whoever hops down is not on one */ off = 0;
  constructor(town: { phys: Physics; baked: Baked }, at: Vec, o: Partial<StreetOptions & ChaseOptions> = {}, Kind: typeof Chase = Chase) {
    for (const [id, t] of town.baked.tiles) this.nav.put(id, t); for (const [id, g] of town.baked.gates) this.nav.gates(id, g);
    this.street = new Street(town.phys, this.nav, { posts: POSTS, ...o }); this.chase = new Kind(this.street, { save: this.save, clock: this.clock, purse: this.purse, ...o }); this.chase.on((h) => this.heard.push({ ...h, t: this.t }));
    this.him = { pos: { ...at }, vel: v(0, 0, 0), grounded: true, yaw: 0 };
  }
  /** he goes there, by the stairs */
  go(to: Vec, pace: number = M.runSpeed): this { const w = this.nav.path(this.him.pos, to, Infinity); if (!w) throw new Error('no way for him'); this.way = [...w]; this.pace = pace; return this; }
  tick(): void {
    const T = M.tick, { pos, vel } = this.him; let step = this.pace * T; vel.x = vel.y = vel.z = 0;
    while (this.way.length && step > 0) { const p = this.way[0], d = Math.hypot(p.x - pos.x, p.z - pos.z); if (d <= step) { Object.assign(pos, { x: p.x, y: p.y, z: p.z }); this.way.shift(); step -= d; } else { const k = step / d; vel.x = (p.x - pos.x) / d * this.pace; vel.z = (p.z - pos.z) / d * this.pace; pos.x += (p.x - pos.x) * k; pos.z += (p.z - pos.z) * k; step = 0; } }
    if (this.way.length) { const y = this.street.floor(pos); if (y !== null) pos.y = y; this.him.yaw = Math.atan2(-vel.x, -vel.z); }
    this.nav.work(); this.chase.tick(T, this.him); this.t += T; this.clock.now += T;
    for (const g of this.chase.guards) if (!g.falls) { const y = this.street.floor(g.pos); this.off = Math.max(this.off, y !== null ? Math.abs(y - g.pos.y) : this.nav.nearest(g.pos, 0.5) ? 0.5 : 9); }
  }
  wait(secs: number): this { for (let i = 0; i < secs / M.tick; i++) this.tick(); return this; }
  until(is: () => boolean, most: number): number { const from = this.t; while (!is()) { if (this.t - from > most) throw new Error(`not within ${most} s: ${this.chase.phase}, ${JSON.stringify(this.chase.guards.map((g) => [g.does, g.pos.x.toFixed(1), g.pos.y.toFixed(1), g.pos.z.toFixed(1), g.way.length]))}`); this.tick(); } return this.t - from; }
  has<K extends Told['type']>(type: K, more: Record<string, unknown> = {}): (Extract<Told, { type: K }> & { t: number }) | undefined { return this.heard.find((h) => h.type === type && Object.entries(more).every(([k, x]) => (h as unknown as Record<string, unknown>)[k] === x)) as (Extract<Told, { type: K }> & { t: number }) | undefined; }
  get end(): string | undefined { return this.has('over')?.how; }
}

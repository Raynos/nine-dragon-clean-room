// The whole city with real colliders, and a hero to send through it.
import { PLAN, STORY } from '../../src/city/plan';
import type { Vec3 } from '../../src/city/types';
import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import { Rides } from '../../src/core/rides';
import { M } from '../../src/metrics';
import { City } from '../../src/world/generate';
import { Ground } from '../../src/world/graph';
import type { LiveCell } from '../../src/world/generate';
import { cellMid, cellsNear, type CellId } from '../../src/core/space';
import { rideSpecs, shutRides } from '../../src/world/rides';
import { Bot } from '../bot';

export const CITY = new City(PLAN);
export const GROUND = new Ground(CITY, City.ids());
export type Story = keyof typeof STORY;
export const at = (p: { x: number; y: number; z: number }): string => `(${p.x.toFixed(1)}, ${p.y.toFixed(1)}, ${p.z.toFixed(1)})`;
export const vec = (p: Vec3): { x: number; y: number; z: number } => ({ x: p[0], y: p[1], z: p[2] });

const made = new Map<string, LiveCell>();
const cell = (id: CellId, story: Story): LiveCell => {
  const key = `${story} ${id}`;
  let c = made.get(key);
  if (!c) made.set(key, (c = CITY.live(id, STORY[story])));
  return c;
};
export interface Town { place: Place; rides: Rides; /** Bring in the cells round a spot, and let the far ones go. */ near(p: { x: number; y: number; z: number }): void }
/** The city with the cells round the hero in it, as the game has them, but never late. */
export async function town(story: Story, rides = false): Promise<Town> {
  const phys = await Physics.create(), place = new Place(phys), r = new Rides(phys, rides ? rideSpecs(PLAN) : []);
  if (rides) for (const id of shutRides(PLAN, STORY[story])) r.get(id).setShut(true);
  const near = (p: { x: number; y: number; z: number }): void => {
    let fresh = false;
    for (const id of cellsNear(p.x, p.y, p.z, 24)) if (!phys.hasCell(id)) { place.addCell(id, cell(id, story)); fresh = true; }
    for (const id of phys.loadedCells()) { const c = cellMid(id as CellId); if (Math.max(Math.abs(c.x - p.x), Math.abs(c.y - p.y), Math.abs(c.z - p.z)) > 80) place.removeCell(id as CellId); }
    if (fresh && !rides) phys.refreshQueries();
  };
  return { place, rides: r, near };
}

/** A hero in the city who can find their own way along a path. */
export class Walker extends Bot {
  /** (Bot warms up in its constructor, before there is a town) */
  private town?: Town;
  constructor(town: Town, p: Vec3) {
    town.near(vec(p));
    super(town.place, vec(p));
    this.town = town;
  }
  override tick(): void {
    if (this.town && this.n % 8 === 0) this.town.near(this.hero.pos);
    this.hero.tick(this.pad, this.look);
    this.town?.rides.tick(this.hero);
    this.place.phys.step();
    this.pad.now += M.tick;
    this.n++;
  }
  put(p: Vec3, up = 0.1): void { this.town!.near(vec(p)); this.hero.teleport({ x: p[0], y: p[1] + up, z: p[2] }); this.pad.push(0, 0); for (const a of ['jump', 'grapple', 'dodge'] as const) this.pad.release(a); this.run(0.35); }
  /** Run to a spot. The stall watch jumps when the way is blocked; null when there, else where they stuck. */
  to(p: Vec3, near = 1.2, secs = 20): Vec3 | null {
    let best = Infinity, still = 0, hops = 0;
    for (let n = Math.round(secs / M.tick); n > 0; n--) {
      const h = this.hero.pos, dx = p[0] - h.x, dz = p[2] - h.z, d = Math.hypot(dx, dz);
      if (d < near && Math.abs(h.y - p[1]) < 2.4) return null;
      if (d < best - 0.05) { best = d; still = 0; } else still++;
      if (still > 40) { if (hops++ > 3) break; this.pad.press('jump'); still = 0; best = Infinity; } else if (still === 14) this.pad.release('jump');
      this.stick(dx / Math.max(d, 1e-3), dz / Math.max(d, 1e-3));
      this.tick();
    }
    return [this.hero.pos.x, this.hero.pos.y, this.hero.pos.z];
  }
  /** Stand still until on the ground; false when that never comes. */
  land(secs = 25): boolean { this.pad.push(0, 0); return this.run(secs, () => this.hero.grounded && this.hero.st !== 'stun'); }
}

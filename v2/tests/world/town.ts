// The whole city with real colliders, and a hero to send through it.
import '../old-plan';
import { PLAN, STORY } from '../../src/city/plan';
import type { Vec3 } from '../../src/city/types';
import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import { Rides } from '../../src/core/rides';
import { M } from '../../src/metrics';
import { City } from '../../src/world/generate';
import { Ground } from '../../src/world/graph';
import type { KitAnchor } from '../../src/world/kit';
import { STOREY } from '../../src/world/columns';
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
    const r = this.go(p, near, secs);
    // (held on, it would open the umbrella at the next edge)
    this.pad.release('jump');
    return r;
  }
  private go(p: Vec3, near: number, secs: number): Vec3 | null {
    let best = Infinity, still = 0, hops = 0;
    for (let n = Math.round(secs / M.tick); n > 0; n--) {
      const h = this.hero.pos, dx = p[0] - h.x, dz = p[2] - h.z, d = Math.hypot(dx, dz);
      // (passing by on the way up a jump is not being there)
      if (d < near && (Math.abs(h.y - p[1]) < 0.9 || (this.hero.grounded && Math.abs(h.y - p[1]) < 1.6))) return null;
      if (d < best - 0.05) { best = d; still = 0; } else still++;
      if (still > 40) { if (hops++ > 3) break; this.pad.press('jump'); still = 0; best = Infinity; } else if (still === 14) this.pad.release('jump');
      this.stick(dx / Math.max(d, 1e-3), dz / Math.max(d, 1e-3));
      this.tick();
    }
    return [this.hero.pos.x, this.hero.pos.y, this.hero.pos.z];
  }
  /** Stand still until on the ground; false when that never comes. */
  land(secs = 25): boolean { this.pad.push(0, 0); return this.run(secs, () => this.hero.grounded && this.hero.st !== 'stun'); }
  /** Let go of the stick and come to rest: on the ground and no lower for half a second. (Held against a flat wall the controller calls itself grounded.) */
  settle(secs = 25): boolean {
    this.pad.push(0, 0);
    let low = Infinity, n = 0;
    return this.run(secs, () => {
      const y = this.hero.pos.y;
      if (this.hero.grounded && this.hero.st !== 'stun' && y > low - 0.02) n++; else { n = 0; low = y; }
      low = Math.min(low, y);
      return n * M.tick >= 0.5;
    });
  }

  /** Where they stand by the map. Pipes are not on it, so who stands on one steps off it, one side or the other. */
  where(nets: boolean): number | null {
    for (let k = 0; ; k++) {
      const p = this.hero.pos, node = GROUND.under(p.x, p.y, p.z, nets);
      if (k === 4 || node === null || Math.abs(GROUND.nodes[node].at[1] - p.y) < 1.6 || !GROUND.pipe(p.x, p.y, p.z)) return node;
      this.to([p.x + [3, -3, 0, 0][k], p.y, p.z + [0, 0, 3, -3][k]], 0.5, 1);
      this.settle(8);
    }
  }

  private aim(p: { x: number; y: number; z: number }): void {
    const e = this.hero.eye, dx = p.x - e.x, dy = p.y - e.y, dz = p.z - e.z;
    this.look.yaw = Math.atan2(-dx, -dz);
    this.look.pitch = Math.atan2(dy, Math.hypot(dx, dz));
  }
  /** Look at an anchor, tap the hook, and land where it says. Null when it did, else what went wrong. */
  hook(a: KitAnchor): string | null {
    const h = this.hero, free = (): boolean => { this.aim(a); this.tick(); return h.hook?.id === a.id; };
    this.pad.push(0, 0);
    // a player turns to it, then shuffles a step for a clear line
    const turn = (): void => {
      const dx = a.x - h.pos.x, dz = a.z - h.pos.z, d = Math.hypot(dx, dz);
      for (let n = 0; n < 30 && d > 0.2 && Math.cos(h.facing - Math.atan2(dx, dz)) < 0.94; n++) { this.stick((dx / d) * 0.12, (dz / d) * 0.12); this.tick(); }
      this.pad.push(0, 0);
    };
    const stand = { ...h.pos };
    turn();
    let got = this.run(0.35, free);
    for (let k = 0; !got && k < 8; k++) {
      const t = (k * Math.PI) / 4;
      this.to([stand.x + Math.sin(t) * 0.8, stand.y, stand.z + Math.cos(t) * 0.8], 0.25, 0.4);
      turn();
      got = this.run(0.15, free);
    }
    if (!got) return `never offered from ${at(stand)} (${Math.hypot(a.x - h.eye.x, a.y - h.eye.y, a.z - h.eye.z).toFixed(1)} m; offers ${h.hook?.id ?? 'none'})`;
    this.pad.tap('grapple');
    this.run(0.1);
    this.run(3.5, () => h.grounded && h.st === 'move');
    this.look.pitch = 0;
    const off = Math.hypot(h.pos.x - a.land[0], h.pos.z - a.land[2]);
    return off < 2 && Math.abs(h.pos.y - a.land[1]) < 0.8 ? null : `landed at ${at(h.pos)}, not ${at(vec(a.land))}`;
  }
  /** Up onto a ledge right before us: jump, and jump again when it is over one jump. */
  private leap(p: Vec3): void {
    const h = this.hero;
    this.pad.release('jump');
    this.run(2, () => h.grounded);
    // close to the edge first
    const gx = h.pos.x - p[0], gz = h.pos.z - p[2], far = Math.hypot(gx, gz), ey = h.pos.y;
    if (far > 1.6 && far < 3.2) this.run(0.5, () => { const x = p[0] + (gx / far) * 1.45 - h.pos.x, z = p[2] + (gz / far) * 1.45 - h.pos.z, d = Math.hypot(x, z); this.stick((x / (d || 1)) * 0.5, (z / (d || 1)) * 0.5); return d < 0.15 || h.pos.y < ey - 0.5; });
    this.pad.push(0, 0);
    const up = p[1] - h.pos.y, t0 = this.pad.now;
    let again = up <= M.designLedgeJump;
    this.pad.press('jump');
    this.run(1.6, () => {
      const dx = p[0] - h.pos.x, dz = p[2] - h.pos.z, d = Math.hypot(dx, dz) || 1, t = this.pad.now - t0;
      // (up first, then over: pushing on sooner only gets them under the edge)
      if (h.pos.y > p[1] - 0.3) this.stick(dx / d, dz / d); else this.pad.push(0, 0);
      if (t > 0.2 && t < 0.35 && this.pad.isHeld('jump')) this.pad.release('jump');
      if (!again && t > 0.4) { again = true; this.pad.tap('jump'); }
      return t > 0.3 && h.grounded;
    });
    this.pad.release('jump');
  }
  /** Follow a way through the walk graph by its nodes, with a player's moves only. Null when there, else the step that failed and why. */
  follow(way: readonly number[]): { step: number; why: string } | null {
    const g = GROUND, h = this.hero;
    for (let i = 1; i < way.length; i++) {
      const p = g.nodes[way[i]].at, a = g.hooked(way[i - 1], way[i]), fail = (why: string): { step: number; why: string } => ({ step: i, why });
      if (a) {
        this.to(a.from, 0.5, 3 + Math.hypot(a.from[0] - h.pos.x, a.from[2] - h.pos.z) / 4);
        const bad = this.hook(a);
        if (bad) return fail(`hook ${a.id}: ${bad}`);
        continue;
      }
      if (g.nodes[way[i]].kind === 'net') {
        // off the edge, towards its middle, until it catches us
        this.run(8, () => { const dx = p[0] - h.pos.x, dz = p[2] - h.pos.z, d = Math.hypot(dx, dz) || 1; this.stick(dx / d, dz / d); return h.grounded && Math.abs(h.pos.y - p[1]) < 0.6; });
        this.settle(3);
        if (Math.abs(h.pos.y - p[1]) > 0.6) return fail(`missed the net ${g.nodes[way[i]].id}, at ${at(h.pos)}`);
        continue;
      }
      const up = p[1] - h.pos.y;
      if (up > STOREY + 0.6) { const bad = this.rise(p); if (bad) return fail(bad); continue; }
      if (up > 0.6 && g.nodes[way[i]].kind !== 'street' && g.nodes[way[i]].kind !== 'link') this.leap(p);
      // (no need to touch each tile's middle on the way past)
      for (let tries = 0; ; tries++) {
        const stuck = this.to(p, i + 1 < way.length && !g.hooked(way[i], way[i + 1]) ? 1.4 : 0.7, 4);
        if (!stuck) break;
        if (tries > 2) return fail(`stuck at ${at(h.pos)} from ${at(vec(g.nodes[way[i - 1]].at))} to ${at(vec(p))} (${g.nodes[way[i]].id})`);
        this.leap(p);
      }
    }
    return null;
  }
  /** Up an updraft under the umbrella, and off it onto `p`. */
  private rise(p: Vec3): string | null {
    const h = this.hero, d = CITY.drafts.find((k) => Math.hypot(k.x - h.pos.x, k.z - h.pos.z) < k.r + 5 && p[1] > k.y0 && p[1] < k.y1);
    if (!d) return `no updraft at ${at(h.pos)} for ${at(vec(p))}`;
    this.to([d.x, h.pos.y, d.z], 1, 4);
    // breath first: the umbrella takes 40 s of it
    this.pad.push(0, 0);
    this.run(20, () => h.stamina > M.staminaMax - 1);
    this.pad.press('jump');
    let off = false;
    const there = this.run(60, () => {
      const q = h.pos;
      if (h.st === 'glide') this.pad.release('jump');
      else if (!this.pad.isHeld('jump')) this.pad.press('jump');
      else if (h.grounded && !off) { this.pad.release('jump'); this.tick(); this.pad.press('jump'); }
      // high enough to glide there, or as high as it goes
      off ||= q.y > Math.min(d.y1 - 1.5, p[1] + 5 + Math.hypot(p[0] - q.x, p[2] - q.z) * (M.glideSink / M.glideSpeed) * 1.3);
      const dx = (off ? p[0] : d.x) - q.x, dz = (off ? p[2] : d.z) - q.z, l = Math.hypot(dx, dz) || 1;
      if (off) { this.stick(dx / l, dz / l); if (h.st === 'glide' && l < 2) this.pad.tap('jump'); }
      // steer for the middle, looking a little ahead, and spin on the spot once there
      else if (h.st === 'glide') {
        const ax = dx - h.vel.x * 0.35, az = dz - h.vel.z * 0.35;
        if (Math.hypot(ax, az) > 1.5) { const n = Math.hypot(ax, az); this.stick(ax / n, az / n); } else this.stick(Math.sin(h.facing + 2), Math.cos(h.facing + 2));
      }
      return off && h.grounded;
    });
    this.pad.release('jump'); this.pad.push(0, 0);
    return there && Math.abs(h.pos.y - p[1]) < 3 ? null : `the updraft ${d.id} left us at ${at(h.pos)}, not ${at(vec(p))}`;
  }
}

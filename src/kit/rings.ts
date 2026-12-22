// What is written on the water (row K15): a ring for every step anybody takes in it, and one for every blow, before it lands.
// Plain numbers and no renderer: src/kit/flood-view.ts draws them.
//
//   const rings = new Rings(fight, flood);   rings.tick();     once a tick, after the fight's own and the water's
//
// The rule, for every blow by somebody who stands in the water, near him and in sight or not:
//   - where (M4): its ring starts at his back foot in the same tick in which the blow is first told, never later;
//   - when (M17): it runs out just so fast that it touches the player's feet LEAD seconds before the blow lands. Who presses the
//     parry as it touches him stops the blow; nothing else has to be seen;
//   - which (M20): a fighter with a point in the water on each side says by `from` which of them lifts. The ring starts there.
// And the shadow of the blow lies on the water, from him to as far as it reaches, and fills up until it lands. A blow called off
// takes both away again. His own steps make rings too, small ones: who runs about in there reads nothing.
// Cost: a few sums for each body in a tick, no rays. At most MOST rings live; steps make room for blows, never the other way.
import type { Tell } from '../combat/events';
import type { Fight } from '../combat/fight';
import type { Vec } from '../core/hook';
import { clamp } from '../core/rng';
import type { Attack } from '../foes/data';
import type { Foe } from '../foes/foe';
import { M } from '../metrics';
import type { Flood } from './flood';

export const RING = {
  /** the ring of a blow touches him so long before it lands (s): inside the parry's own window, which is 0.24 */
  lead: 0.17,
  /** it starts so wide, already round the foot (m), and never runs slower or faster than this (m/s) */
  from: 0.35, slowest: 1.1, fastest: 14,
  /** once the blow has landed the ring is gone in so long (s) */
  after: 0.7,
  /** a step: how far apart (m), how fast it runs (m/s), how long it lives (s), and its strength at a walk and at a run */
  stride: 0.8, runs: 1.5, lasts: 1.5, walk: 0.16, run: 0.4,
  /** less water than this carries no ring (m): a wet street does not */
  least: 0.008,
} as const;
/** how many the water shows at once */
export const MOST = 16;

export interface Ring {
  readonly kind: 'step' | 'mine' | 'blow'; readonly x: number; readonly z: number; readonly y: number;
  /** m/s; how strong at its birth, 0 to 1; seconds it lives */
  readonly speed: number; readonly loud: number; readonly lasts: number;
  readonly tell: Tell | null; readonly foe: Foe | null;
  /** how old (s), how wide (m), and what is left of it, 0 to 1 */
  t: number; r: number; left: number;
}
/** the shadow of a blow on the water: from here, this way, so far, so wide at its end; `near` 0 to 1 until it lands */
export interface Shade { readonly tell: Tell; x: number; z: number; yaw: number; long: number; wide: number; near: number }

export class Rings {
  readonly all: Ring[] = [];
  readonly shades: Shade[] = [];
  private readonly told = new WeakSet<Tell>(); private readonly walked = new WeakMap<object, { x: number; z: number; way: number }>(); private readonly heard: ((r: Ring) => void)[] = [];
  /** `from`: where on the water that blow's ring starts, for whoever has points resting in it; left out, at the back foot */
  constructor(readonly fight: Fight, readonly flood: Flood, private readonly from?: (t: Tell) => Vec | null) {}
  onRing(f: (r: Ring) => void): void { this.heard.push(f); }
  private add(r: Omit<Ring, 't' | 'r' | 'left'>, r0: number): void {
    if (this.all.length >= MOST) { let i = this.all.findIndex((o) => o.kind === 'mine'); if (i < 0) i = this.all.findIndex((o) => o.kind === 'step'); if (i < 0) { if (r.kind !== 'blow') return; i = 0; } this.all.splice(i, 1); }
    const ring: Ring = { ...r, t: 0, r: r0, left: 1 }; this.all.push(ring); for (const f of this.heard) f(ring);
  }
  /** is this place in water that carries a ring? Its height, or null */
  private on(pos: Vec): number | null { return this.flood.over({ pos }) >= RING.least ? this.flood.height(pos) : null; }

  private blow(t: Tell): void {
    const f = t.foe, y = this.on(f.pos); if (y === null) return;
    const own = this.from?.(t), at = own ?? { x: f.pos.x - Math.sin(f.facing) * 0.28, y, z: f.pos.z - Math.cos(f.facing) * 0.28 }, h = this.fight.hero.pos, d = Math.hypot(h.x - at.x, h.z - at.z), secs = Math.max(M.tick, t.strikeAt - RING.lead - this.fight.time);
    // (it is out in the world from the first tick; he may walk towards it or away, the ring does not know that)
    const speed = clamp((d - RING.from) / secs, RING.slowest, RING.fastest);
    this.add({ kind: 'blow', x: at.x, z: at.z, y, speed, loud: 1, lasts: t.strikeAt - this.fight.time + RING.after, tell: t, foe: f }, RING.from);
  }
  private steps(who: object, p: Vec, up: boolean, foe: Foe | null): void {
    const w = this.walked.get(who) ?? { x: p.x, z: p.z, way: RING.stride * 0.6 }, go = Math.hypot(p.x - w.x, p.z - w.z); this.walked.set(who, w); w.x = p.x; w.z = p.z;
    if (go > 1.5) return; // (put somewhere else)
    if ((w.way += go) < RING.stride || !up) return; w.way = 0; const y = this.on(p); if (y === null) return;
    const pace = clamp((go / M.tick - 2) / 5, 0, 1); this.add({ kind: foe ? 'step' : 'mine', x: p.x, z: p.z, y, speed: RING.runs, loud: RING.walk + (RING.run - RING.walk) * pace, lasts: RING.lasts, tell: null, foe }, 0.12);
  }

  tick(): void {
    const { fight, all } = this, dt = M.tick;
    for (let i = all.length - 1; i >= 0; i--) {
      const r = all[i]; r.t += dt; r.r += r.speed * dt; r.left = clamp((r.lasts - r.t) / (r.tell ? RING.after : r.lasts), 0, 1);
      if (r.left <= 0) all.splice(i, 1); else if (r.tell?.cancelled) all.splice(i, 1);
    }
    for (const t of fight.director.tells) if (!t.struck && !t.cancelled && t.attack.mul > 0 && !this.told.has(t)) { this.told.add(t); this.blow(t); }
    this.steps(fight.hero, fight.hero.pos, fight.hero.grounded, null); for (const f of fight.foes) if (f.alive) this.steps(f, f.pos, f.grounded, f);
    this.shades.length = 0;
    for (const t of fight.director.tells) if (!t.struck && !t.cancelled && t.attack.mul > 0 && this.on(t.foe.pos) !== null) this.shades.push({ tell: t, ...shape(t), near: clamp((fight.time - t.t0) / Math.max(M.tick, t.strikeAt - t.t0), 0, 1) });
  }
  /** Where his feet are, how strong is the ring of a blow that is passing them now? 0: none. For bots and sounds. */
  touching(p: Vec): Ring | null { return this.all.find((r) => r.kind === 'blow' && !r.tell!.struck && Math.abs(Math.hypot(p.x - r.x, p.z - r.z) - r.r) <= r.speed * M.tick + 0.02) ?? null; }
}
/** where a blow's shadow lies: along a line for a shot or a rush, on its spot for a leap, in front of him for a cut, all round for a sweep */
function shape(t: Tell): { x: number; z: number; yaw: number; long: number; wide: number } {
  const a: Attack = t.attack, long = a.reach + (a.lunge ?? 0);
  if (t.spot) return { x: t.spot.x, z: t.spot.z, yaw: t.yaw, long: 0, wide: a.reach };
  if (t.to) return { x: t.at.x, z: t.at.z, yaw: Math.atan2(t.to.x - t.at.x, t.to.z - t.at.z), long: Math.hypot(t.to.x - t.at.x, t.to.z - t.at.z), wide: Math.max(0.35, a.reach) };
  if ((a.arc ?? 360) >= 300) return { x: t.at.x, z: t.at.z, yaw: t.yaw, long: 0, wide: long };
  return { x: t.at.x, z: t.at.z, yaw: t.yaw, long, wide: Math.max(0.3, Math.sin(Math.min(90, a.arc! / 2) * Math.PI / 180) * long * 0.6) };
}

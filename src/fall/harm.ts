// What a falling building does to people. Two sides of one rule, the city's own for falls (src/move/falls.ts): being hit by a thing at a
// speed hurts as much as falling so deep that one lands at that speed.
//   under it    standing where something comes down (Harm)
//   in it       going down with the floor one stands on (Riders): nobody is left in the air, and everybody gets an ending
import type { Quat } from '../core/physics';
import { hurtBy, landing, type Landing } from '../move/falls';
import { M } from '../metrics';
import { blockIn, turned, type Collapse, type Loose, type Part } from './collapse';

type V = { x: number; y: number; z: number };
/** slower than this it only pushes; a body of `HEAVY` tonnes hits with half of all it could; nothing hits the same person twice within `AGAIN` s; and what lies on somebody takes this much of full health a second */
const SOFT = 2.5, HEAVY = .15, AGAIN = .4, PRESS = .5;
/** how long nothing falling hurts him after he stands again (s) */
const SPARED = 3;
/** the fall that ends at this speed. Buildings fall at the real pull (collapse.ts), so it is counted in real metres */
export const asFall = (speed: number): number => speed * speed / (2 * 9.81);

/** the least it does to be in a room that is crushed (m of fall) */
const FLAT = 12;

/** somebody standing about: where the feet are, how wide and tall. `vel` if he moves */
export interface Person { feet: V; radius: number; tall: number; vel?: V }
/** `hurt`: of full health, 1 kills. `push`: which way out from under it, a metre long at most */
export interface Blow { hurt: number; push: V; by: Loose; /** it lies on him, and did not hit him */ pressed: boolean }

export class Harm {
  private readonly last = new Map<string, number>(); private now = 0;
  constructor(private readonly collapse: Collapse) {}
  private free = -9;
  /** he has just died of it: nothing falling hurts him until so long after he stands again (s), or he would die twice in the same place */
  spare(secs = SPARED): void { this.free = this.now + secs; }
  get spared(): boolean { return this.now < this.free; }
  tick(dt: number): void { this.now += dt; if (this.last.size > 200) for (const [k, t] of this.last) if (this.now - t > AGAIN) this.last.delete(k); }
  /** what hits this person in this tick, the hardest of it. After `tick`, before the physics step */
  on(id: string, who: Person, dt: number): Blow | null {
    let out: Blow | null = null; const mid = { x: who.feet.x, y: who.feet.y + who.tall / 2, z: who.feet.z };
    for (const l of this.collapse.loose) {
      const t = l.body.translation(), far = size(l) + who.tall; if (Math.abs(t.x - mid.x) > far || Math.abs(t.z - mid.z) > far || Math.abs(t.y - mid.y) > far) continue;
      const q = l.body.rotation(), hit = touch(l, t, q, who); if (!hit) continue;
      const v = l.body.linvel(), w = l.body.angvel(), r = { x: hit.x - t.x, y: hit.y - t.y, z: hit.z - t.z }, u = { x: v.x + w.y * r.z - w.z * r.y - (who.vel?.x ?? 0), y: v.y + w.z * r.x - w.x * r.z - (who.vel?.y ?? 0), z: v.z + w.x * r.y - w.y * r.x - (who.vel?.z ?? 0) };
      // only as fast as it comes at him, not as fast as it goes by
      const to = { x: mid.x - hit.x, y: mid.y - hit.y, z: mid.z - hit.z }, d = Math.hypot(to.x, to.y, to.z) || 1, speed = Math.max((u.x * to.x + u.y * to.y + u.z * to.z) / d, hit.y > mid.y ? -u.y : 0), weight = l.mass / (l.mass + HEAVY), side = Math.hypot(mid.x - t.x, mid.z - t.z), push = side > .05 ? { x: (mid.x - t.x) / side, y: 0, z: (mid.z - t.z) / side } : { x: 1, y: 0, z: 0 };
      let hurt = 0, pressed = false; if (speed > SOFT) { if (this.now - (this.last.get(id) ?? -9) >= AGAIN) hurt = blow(speed, weight); } else if (l.mass > .3 && hit.y > mid.y) { hurt = PRESS * weight * dt; pressed = true; }
      if (hurt > (out?.hurt ?? 0)) out = { hurt, push, by: l, pressed };
    }
    if (out && !out.pressed) this.last.set(id, this.now); return out;
  }
}
/** the hero, as far as a fall needs to know him (src/move/climber.ts) */
export interface Him { readonly pos: V; vital: { hp: number; max: number }; readonly st: string; die(): void }
/** what falls takes its toll of him, once a tick after the bodies' own. What killed him, or null */
export function struck(him: Him, harm: Harm, dt: number): Blow | null {
  if (him.st === 'dead') { harm.spare(); return null; } if (harm.spared) return null; const b = harm.on('him', { feet: him.pos, radius: M.bodyRadius, tall: 2 * (M.bodyRadius + M.bodyHalfHeight) }, dt); if (!b) return null;
  him.vital.hp = Math.max(0, him.vital.hp - b.hurt * him.vital.max); if (him.vital.hp > 0) return null; him.die(); return b;
}
/** of full health: what a landing at this speed takes, and all of it where that kills; a light bit does less */
export const blow = (speed: number, weight: number): number => { const drop = asFall(speed), all = landing(drop) === 'dead' ? 1 : landing(drop) === 'hurt' ? hurtBy(drop) : 0; return Math.min(1, Math.max(all, speed / 25) * weight); };

const size = (l: Loose): number => { let r = 0; for (const p of l.parts) r = Math.max(r, Math.hypot(p.x, p.y, p.z) + Math.hypot(p.hx, p.hy, p.hz)); return r; };
/** where a lump touches a standing person, or null */
function touch(l: Loose, t: V, q: Quat, who: Person): V | null {
  const { radius: r, tall, feet } = who; let best: V | null = null, near = r; for (const h of [r, tall / 2, tall - r]) { const c = turned({ x: -q.x, y: -q.y, z: -q.z, w: q.w }, feet.x - t.x, feet.y + h - t.y, feet.z - t.z);
    for (const p of l.parts) { const k = turned({ x: -p.q.x, y: -p.q.y, z: -p.q.z, w: p.q.w }, c.x - p.x, c.y - p.y, c.z - p.z), n = { x: clamp(k.x, p.hx), y: clamp(k.y, p.hy), z: clamp(k.z, p.hz) }, d = Math.hypot(k.x - n.x, k.y - n.y, k.z - n.z); if (d >= near) continue; near = d; const a = turned(p.q, n.x, n.y, n.z), b = turned(q, a.x + p.x, a.y + p.y, a.z + p.z); best = { x: b.x + t.x, y: b.y + t.y, z: b.z + t.z }; } } return best;
}
const clamp = (v: number, h: number): number => Math.max(-h, Math.min(h, v));

/** `how`: what a fall as fast as that would have done. `at`: where they lie or stand, on something */
export interface Ending { id: string; how: Landing; at: V }
interface Rider { id: string; of: string; block: number; /** where in the block, in its own axes */ own: V; on: Loose | null; part: Part | null; at: V; vy: number; /** loose from everything, falling on their own */ off: boolean }

/** People on the floors of a building that may fall. Until then they are nobody's business here */
export class Riders {
  onEnd: (e: Ending) => void = () => {}; private readonly all = new Map<string, Rider>();
  constructor(private readonly collapse: Collapse) {}
  /** somebody stands here, on or in a block of this building. False: there is no block */
  add(id: string, of: string, at: V): boolean { const w = this.collapse.what(of), i = w ? blockIn(w, at) : -1; if (!w || i < 0) return false; const b = w.blocks[i]; this.all.set(id, { id, of, block: i, own: turned({ x: -b.q.x, y: -b.q.y, z: -b.q.z, w: b.q.w }, at.x - b.x, at.y - b.y, at.z - b.z), on: null, part: null, at: { ...at }, vy: 0, off: false }); return true; }
  remove(id: string): void { this.all.delete(id); }
  /** where somebody is now, and whether they are going down */
  where(id: string): { at: V; falling: boolean } | null { const r = this.all.get(id); return r ? { at: r.at, falling: !!r.on || r.off } : null; }
  /** once a tick, after the physics step */
  tick(dt: number): void {
    const { collapse } = this; if (!this.all.size) return; const of = new Map<string, [Loose, Part]>(); let looked = false;
    const find = (r: Rider): [Loose, Part] | undefined => { if (!looked) { looked = true; for (const l of [...collapse.rubble, ...collapse.loose]) for (const p of l.parts) of.set(`${l.of} ${p.of}`, [l, p]); } return of.get(`${r.of} ${r.block}`); };
    for (const r of this.all.values()) {
      if (r.off) { r.vy = Math.max(r.vy - M.gravityDown * dt, -M.freefallCap); const down = -r.vy * dt, hit = collapse.phys.cast(r.at.x, r.at.y + .4, r.at.z, 0, -1, 0, down + .4); if (hit) { r.at.y += .4 - hit.t; this.end(r, asFall(r.vy)); } else r.at.y -= down; if (r.at.y < collapse.low(r.of)) this.end(r, Infinity); continue; }
      if (!collapse.lost(r.of, r.block)) continue; const was = r.on;
      if (!was || !collapse.loose.includes(was) || !r.part) {
        // the floor under them has just gone, or the lump it was in has come apart
        const now = find(r); if (was && !was.still) { const drop = asFall(Math.hypot(was.vx, was.vy, was.vz)), flat = !now || now[0].stage === 'heap'; if (flat || landing(drop) !== 'clean') { this.settle(r); this.end(r, flat ? Math.max(drop, FLAT) : drop); continue; } } // (crushed flat under them: nobody walks out of that unhurt)
        if (!now) { r.off = true; r.vy = 0; continue; } [r.on, r.part] = now;
        if (now[0].still) { this.put(r); this.settle(r); this.end(r, 0); continue; }
      }
      this.put(r); if (r.on!.still) { this.settle(r); this.end(r, 0); }
    }
  }
  private put(r: Rider): void { const l = r.on!, p = r.part!, t = l.body.translation(), q = l.body.rotation(), a = turned(p.q, Math.max(-p.hx, Math.min(p.hx, r.own.x)), Math.max(-p.hy, Math.min(p.hy, r.own.y)), Math.max(-p.hz, Math.min(p.hz, r.own.z))), b = turned(q, a.x + p.x, a.y + p.y, a.z + p.z); r.at = { x: b.x + t.x, y: b.y + t.y, z: b.z + t.z }; }
  /** on to whatever lies there, from above: nobody ends inside the heap or over it */
  private settle(r: Rider): void { const hit = this.collapse.phys.cast(r.at.x, r.at.y + 12, r.at.z, 0, -1, 0, 80); if (hit) r.at = { ...r.at, y: r.at.y + 12 - hit.t }; }
  private end(r: Rider, drop: number): void { this.all.delete(r.id); this.onEnd({ id: r.id, how: landing(drop), at: r.at }); }
}

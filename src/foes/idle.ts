// Nobody who is after the hero stands about. A foe who has done nothing for a moment goes somewhere else: round to where he
// can be seen, with a free line. The fair rules keep him from striking out of the hero's back (director.ts), so he has to
// come into the picture by himself; a player who never turns round would be left alone for ever.
import type { Vec } from '../core/hook';
import { angDiff, clamp } from '../core/rng';
import { M } from '../metrics';
import type { Foe } from './foe';

export const IDLE = {
  /** so long on one spot, in no blow (s), and he goes; less than `room` (m) from it is still that spot */
  after: 1.1, room: 0.5,
  /** he gives a new place so long (s), and it is at least so far off (m) */
  go: 2.4, far: 1.1,
  /** who strikes from outside the picture because nobody can get at him, or he at them, warns at least this long (s) */
  warn: 1.2,
} as const;
const flat = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.z - b.z);

export class Restless {
  /** no way leads from where he is: he may strike from outside the picture */
  bound = false;
  /** he broke off his walk because he could strike from there; if nothing comes of it he goes on, and does not break off again */
  halted = false;
  private t = 0;
  private last = -Infinity;
  private at = { x: 0, z: 0 };
  private to: Vec | null = null;
  private until = 0;
  /** where he was a moment ago, on the way */
  private was = { x: 0, z: 0, t: 0 };
  /** `reach`: how far off he can do anything at all */
  constructor(private readonly foe: Foe, private readonly reach: () => number) {}

  /** he has struck, or was struck: that was something */
  over(): void { this.t = 0; this.to = null; this.bound = this.halted = false; this.at = { x: this.foe.pos.x, z: this.foe.pos.z }; }

  /** Once a tick while he is up and in no blow. True: he has stood here too long */
  stale(): boolean {
    const { fight, pos } = this.foe, now = fight.time;
    // (one who gives up and is woken again a moment later has still done nothing)
    // (and one who broke off his walk has a moment, not a new wait for every step to the side)
    if (now - this.last > 1 || (!this.halted && Math.hypot(pos.x - this.at.x, pos.z - this.at.z) > IDLE.room)) { this.t = 0; this.at = { x: pos.x, z: pos.z }; }
    this.last = now;
    return (this.t += M.tick) >= IDLE.after;
  }
  /** where he is on his way to, if he is */
  going(): Vec | null {
    const { pos, fight } = this.foe;
    if (this.to && (flat(pos, this.to) < 0.5 || fight.time > this.until)) this.over();
    // (somebody or something stands in the way: the hero himself, in a narrow lane)
    else if (this.to && fight.time > this.was.t + 0.35) {
      if (Math.hypot(pos.x - this.was.x, pos.z - this.was.z) < 0.3 * this.foe.wade) this.shut(); else this.was = { x: pos.x, z: pos.z, t: fight.time };
    }
    return this.to;
  }
  halt(): void { this.to = null; this.t = IDLE.after - 0.4; this.halted = true; }
  /** he cannot get on from here after all */
  shut(): void { this.to = null; this.t = 0; this.bound = true; }
  /** a new place; null: there is no way out of here */
  leaves(): Vec | null {
    const { fight, nav } = this.foe;
    this.to = this.place() ?? (nav.path(this.foe.pos, fight.heroGround) ? { ...fight.heroGround } : null);
    this.was = { x: this.foe.pos.x, z: this.foe.pos.z, t: fight.time };
    this.until = fight.time + IDLE.go; this.t = 0; this.bound = !this.to;
    return this.to;
  }

  /** the nearest spot that is in the picture, has a free line to the hero, and lies in reach of what he has */
  private place(): Vec | null {
    const { foe } = this, { fight, nav, pos, kind } = foe, h = fight.heroGround, chest = { x: h.x, y: h.y + 1.2, z: h.z };
    const most = this.reach(), d = clamp(flat(pos, h), Math.min(kind.keep, most * 0.85), most * 0.85);
    const ahead = Math.atan2(-Math.sin(fight.look.yaw), -Math.cos(fight.look.yaw)), mine = angDiff(ahead, Math.atan2(pos.x - h.x, pos.z - h.z)), side = mine < 0 ? -1 : 1, wide = fight.halfView * 0.75;
    const spots: Vec[] = [];
    for (const r of d > 4 ? [d, d * 0.7, d * 0.45] : [d, d * 0.75]) for (const a of [wide * side, wide * 0.4 * side, -wide * 0.4 * side, -wide * side]) {
      const q = nav.nearest({ x: h.x + Math.sin(ahead + a) * r, y: h.y, z: h.z + Math.cos(ahead + a) * r }, 1.2);
      if (q && flat(q, pos) > IDLE.far) spots.push(q);
    }
    spots.sort((a, b) => flat(a, pos) - flat(b, pos));
    let looked = 0;
    for (const q of spots) {
      if (!fight.clear({ x: q.x, y: q.y + kind.height * 0.75, z: q.z }, chest)) continue;
      if (nav.lineClear(pos, q) || nav.path(pos, q)) return q;
      if (++looked >= 4) break;
    }
    return null;
  }
}

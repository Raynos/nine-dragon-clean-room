// A man sent for a fight (`committed`) who finds no way to the hero. He waited without end: in mission 3 the last man stood on the stair, the hero two flights below, and the beat went on
// for 200 s with nobody to fight (26 December 2026). So the man comes another way. The hero himself is never moved.
import type { Vec } from '../core/hook';
import type { Fight } from '../combat/fight';
import type { Foe } from './foe';
import { FOES } from './data';
import { pathLength } from './nav';

export const REACH = {
  /** s without a way, or without getting this far on it (m): he steps on to the nearest floor that has one, no further off than this in a straight line (m) */ steps: 6, gets: 0.5, beside: 1.5, /** or this far from where he was (m): he runs after a hero who runs. Who goes to and fro in one spot gets nowhere */ runs: 4,
  /** s without a way: he comes from somewhere else; and when no place is found, he looks again after so long */ comes: 20, again: 5,
  /** s without a way: he has run off, and the fight goes on without him; but not while he is still getting nearer, or was so long ago (s) */ off: 60, still: 10,
  /** how long the way from there may be (m), and how near to the hero he may never stand (m) */ way: [8, 25], never: 6,
  /** at most so many at once, that is within so many s, and never two of them closer together than that (s) */ most: 2, once: 10, apart: 1.5,
  /** the lens hangs so far behind him (m): what lies further back than this is behind it */ lens: 7,
  /** the way he came: a point every so many m, so many of them */ every: 1, trail: 60,
  /** places looked at for a way at one time (each is a search through the ways), and corners looked at in a search */ looks: 8, corners: 6000,
} as const;
/** what the walks count */
export type Told = 'steps beside' | 'comes another way' | 'has run off';

const DT = 1 / 60, gap = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
interface Cut {
  /** s since he was last at him, and since he last got nearer */
  secs: number; still: number;
  stepped: boolean; came: boolean; next: number;
  /** a visible detour is reported on arrival */
  walkingFrom?: Vec;
  soughtCover?: boolean;
  /** places looked at already, for the hero standing there: next time the others */
  seen: Set<string>; of: Vec;
  /** where he was when the count began */
  at: Vec;
  /** the shortest his way has been since, and where the hero stood then */
  least: number; to: Vec;
}

export class Reach {
  private readonly cuts = new Map<Foe, Cut>();
  private readonly trail: Vec[] = [];
  private readonly came: number[] = [];
  constructor(private readonly fight: Fight, /** where it is written down */ private readonly says: (what: Told, foe: Foe, from: Vec, to: Vec | null) => void = (what, foe, p, to) => { console.info(`OUT OF REACH: ${foe.name} ${what}, at ${[p.x, p.y, p.z].map((v) => v.toFixed(1)).join(' ')}${to ? ` to ${[to.x, to.y, to.z].map((v) => v.toFixed(1)).join(' ')}` : ''}, the hero at ${[fight.heroGround.x, fight.heroGround.y, fight.heroGround.z].map((v) => v.toFixed(1)).join(' ')}`); }) {}

  tick(): void {
    const { fight, cuts } = this, { hero } = fight, stands = hero.grounded && hero.st !== 'hang';
    if (stands) { const last = this.trail.at(-1); if (!last || gap(last, hero.pos) >= REACH.every) { this.trail.push({ ...hero.pos }); if (this.trail.length > REACH.trail) this.trail.shift(); } }
    for (const f of cuts.keys()) if (!f.alive || f.gone) cuts.delete(f);
    for (const f of [...fight.foes]) {
      if (!f.comesAfter) { cuts.delete(f); continue; }
      let c = cuts.get(f); const goes = f.seeks;
      if (c?.walkingFrom && goes !== 'busy') {
        if (gap(f.pos, c.at) < .35) this.says('comes another way', f, c.walkingFrom, { ...f.pos });
        else c.next = c.secs + REACH.again;
        c.walkingFrom = undefined;
      }
      // (he strikes or throws, has got on, or is where he wants to be: the count is over. While he reels or lies it only stops)
      if (goes === 'there' || (c && !c.came && gap(c.at, f.pos) > REACH.runs)) { cuts.delete(f); continue; } if (goes === 'busy') continue;
      if (c && goes === 'goes') { const left = f.wayLeft, h = fight.heroGround; if (gap(h, c.to) > 2) { c.to = { ...h }; c.least = left; } else if (left < c.least - REACH.gets && /* (his way changes between two places he wants to: standing still he gets nearer to neither) */ gap(c.at, f.pos) > REACH.gets * 0.6) { /* (once he has come another way only being there ends the count: on a roof over the hero's head he got nearer, stood, and came again without end) */ if (!c.came) { cuts.delete(f); continue; } c.least = left; c.still = 0; c.at = { ...f.pos }; } }
      // (a way is no use to him if he stands beside the floor it lies on, 1.2 m up on the stair's edge: then he had one and never set a foot on it. But who waits behind another on a narrow stair, waits)
      if (goes === 'goes' && this.queues(f)) { cuts.delete(f); continue; }
      if (!c) {
        const waited = f.waitsForGround ? FOES.early.secs : 0;
        cuts.set(f, c = { secs: waited, still: waited, came: false, stepped: f.waitsForGround,
          next: waited || REACH.comes, seen: new Set(), of: { ...fight.heroGround }, at: { ...f.pos },
          least: f.wayLeft, to: { ...fight.heroGround } });
      }
      c.secs += DT; c.still += DT;
      if (!stands || fight.shield || fight.boss.holds) continue;
      if (!c.stepped && c.secs >= REACH.steps && f.st === 'fight' && f.grounded) { c.stepped = true; this.steps(f); }
      else if (c.secs >= REACH.off && c.still >= REACH.still) { this.says('has run off', f, { ...f.pos }, null); cuts.delete(f); f.runsOff(); }
      else if (c.secs >= c.next && (f.waitsForGround || f.st === 'fight' && f.grounded) && this.free) { c.next = c.secs + REACH.again; this.comes(f, c); }
    }
  }
  /** somebody of his own stands close before him */
  private queues(f: Foe): boolean { const h = this.fight.heroGround; return this.fight.foes.some((o) => o !== f && o.awake && o.open && !o.gone && gap(o.pos, f.pos) < 1.8 && gap(o.pos, h) < gap(f.pos, h)); }
  /** may another one come now? */
  private get free(): boolean { const { came, fight: { time } } = this; while (came.length && time - came[0]! > REACH.once) came.shift(); return came.length < REACH.most && !(came.length && time - came.at(-1)! < REACH.apart); }
  /** a way from there to the hero, and how long it is (m); null: none */
  private way(f: Foe, from: Vec): number | null { const to = this.fight.heroGround, w = f.nav.path(from, to, REACH.corners), last = w?.at(-1); return w && last && Math.abs(last.y - to.y) <= 1.6 ? pathLength(from, w) : null; }

  /** Across a seam in the ways, only where the real floor continues. A chest ray
   * alone passes through a railing or over an open shaft. */
  private across(p: Vec, q: Vec): boolean {
    const { fight } = this, dx = q.x - p.x, dz = q.z - p.z;
    const n = Math.ceil(Math.hypot(dx, dz) / .25);
    if (!n || !fight.clear({ ...p, y: p.y + 1.2 }, { ...q, y: q.y + 1.2 })) return false;
    const top = p.y + .65, depth = top - Math.min(p.y, q.y) + .3;
    for (let i = 1; i <= n; i++) {
      const hit = fight.phys.below(p.x + dx * i / n, top, p.z + dz * i / n, depth);
      if (!hit || hit.ny < .5 || hit.t < .05) return false;
    }
    return true;
  }
  /** he stands beside the floor the ways know: on to it */
  private steps(f: Foe): void {
    const { pos: p, nav } = f, r = REACH.beside, on = nav.nearest(p, .6), h = this.fight.heroGround;
    const away = on && Math.abs(on.y - p.y) < .4 ? .5 : .05;
    const at: Vec[] = [];
    const consider = (q: Vec | null) => {
      if (q && gap(q, p) <= r && q.y - p.y < .6 && Math.hypot(q.x - p.x, q.z - p.z) > away &&
          !at.some(o => gap(o, q) < .05)) at.push(q);
    };
    for (const dy of [0, -.7, -1.3]) {
      const y = p.y + dy;
      consider(nav.nearest({ ...p, y }, r));
      for (const d of [r / 2, r]) for (let i = 0; i < 8; i++) {
        const angle = i * Math.PI / 4;
        consider(nav.nearest({ x: p.x + Math.sin(angle) * d, y, z: p.z + Math.cos(angle) * d }, .4));
      }
    }
    // Prefer the near side of the join. Otherwise he can step away from Tao,
    // turn back into the same hole in the ways and get stuck there a second time.
    const via = (q: Vec) => gap(p, q) + gap(q, h);
    at.sort((a, b) => via(a) - via(b));
    let n = 0;
    for (const q of at) {
      if (!this.across(p, q)) continue;
      if (n++ >= REACH.looks) return;
      if (this.way(f, q) === null) continue;
      this.says('steps beside', f, { ...p }, q);
      f.stepBeside(q);
      return;
    }
  }
  /** When the player can see him, let him run out to a clear flank. Both the
   * physical floor across the join and the path back to Tao must be there. */
  private flank(f: Foe, c: Cut): boolean {
    const { fight } = this, p = f.pos, h = fight.heroGround;
    const a = Math.sin(fight.look.yaw), b = Math.cos(fight.look.yaw);
    const side = Math.sign((p.x - h.x) * b - (p.z - h.z) * a) || -1;
    for (const [x, z] of [[9 * side, 4], [-9 * side, 4], [4 * side, -2], [-4 * side, -2]]) {
      const q = f.nav.nearest({ x: p.x + x * b + z * a, y: p.y, z: p.z - x * a + z * b }, .65);
      if (!q || !fight.ready(q) || gap(q, h) < REACH.never || !this.across(p, q)) continue;
      const length = this.way(f, q);
      if (length === null || length < REACH.way[0] || length > REACH.way[1]) continue;
      this.came.push(fight.time);
      c.walkingFrom = { ...p }; c.came = true; c.next = c.secs + REACH.comes;
      c.still = 0; c.at = q; c.least = length; c.to = { ...h };
      f.stepBeside(q, false);
      return true;
    }
    return false;
  }
  /** He can come from another street only after he has left this one in view.
   * Look once for cover on his own floor, and check both sightlines again when there. */
  private cover(f: Foe, c: Cut): void {
    c.soughtCover = true;
    const { fight } = this, p = f.pos;
    for (const r of [2, 4, 6]) for (let i = 0; i < 8; i++) {
      const a = fight.look.yaw + i * Math.PI / 4;
      const q = f.nav.nearest({ x: p.x + r * Math.sin(a), y: p.y, z: p.z + r * Math.cos(a) }, .6);
      if (!q || !fight.ready(q) || !this.unseen(q) || !this.across(p, q)) continue;
      c.came = true; c.next = c.secs;
      f.stepBeside(q, false);
      return;
    }
  }
  /** from a floor out of the picture with a way to him, best the way he came himself */
  private comes(f: Foe, c: Cut): void {
    const visible = f.waitsForGround ? this.fight.seesAt(f.pos) : !this.unseen(f.pos);
    if (visible && f.waitsForGround) return;
    if (visible && (this.flank(f, c) || c.soughtCover)) return;
    const { fight } = this, h = fight.heroGround, [least, most] = REACH.way, around: Vec[] = []; if (gap(c.of, h) > 4) { c.of = { ...h }; c.seen.clear(); } const { seen } = c;
    for (const r of [10, 14, 18, 22]) for (let i = 0; i < 12; i++) for (const dy of [0, 3, -3, 6, -6]) around.push({ x: h.x + Math.sin(i * Math.PI / 6) * r, y: h.y + dy, z: h.z + Math.cos(i * Math.PI / 6) * r });
    let n = 0;
    for (const p of [...[...this.trail].reverse(), ...around]) {
      const d = gap(p, h); if (d < REACH.never || d > most) continue; const q = f.nav.nearest(p, 1.5); if (!q || gap(q, h) < REACH.never || !fight.ready(q)) continue;
      const key = `${Math.round(q.x)} ${Math.round(q.y)} ${Math.round(q.z)}`; if (seen.has(key)) continue; if (!this.unseen(q) || fight.foes.some((o) => o !== f && o.alive && gap(o.pos, q) < 1)) continue;
      if (n++ >= REACH.looks) return; seen.add(key); const long = this.way(f, q); if (long === null || long < least || long > most) continue;
      if (visible) { seen.delete(key); return this.cover(f, c); }
      this.came.push(fight.time);
      this.says('comes another way', f, { ...f.pos }, q);
      c.next = c.secs + REACH.comes; c.soughtCover = false;
      f.stands(q);
      Object.assign(c, { came: true, still: 0, at: { ...q }, least: long, to: { ...h } });
      return;
    }
  }
  /** behind the lens, or with something solid before him from his feet to his head: at the edge of the picture is not enough */
  private unseen(q: Vec): boolean {
    const { fight } = this, { hero: { pos: h }, look } = fight, ax = -Math.sin(look.yaw), az = -Math.cos(look.yaw), behind = -((q.x - h.x) * ax + (q.z - h.z) * az); if (behind > REACH.lens) return true;
    const eyes = [{ x: h.x, y: h.y + 1.5, z: h.z }, { x: h.x - ax * 4, y: h.y + 2.2, z: h.z - az * 4 }]; return eyes.every((e) => [0.3, 1.1, 1.8].every((y) => !fight.clear(e, { x: q.x, y: q.y + y, z: q.z }, 0.3)));
  }
}

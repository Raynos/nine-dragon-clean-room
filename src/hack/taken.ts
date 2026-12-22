// A company drone that fights for him, for ten seconds (row P17). For the other side it is gone at once: nothing of theirs
// waits for it, and whatever it was about to do it does not do. A gun drone shoots at whoever is nearest to him, in bursts
// worth about one plain cut each. A watcher has no gun: it puts its lamp in their eyes, one after another, and a man who
// looks up into it is open. Then it burns out and falls.
import type { Fight } from '../combat/fight';
import type { Vec } from '../core/hook';
import { angDiff, clamp } from '../core/rng';
import { foeHp } from '../combat/balance';
import type { Foe } from '../foes/foe';
import { quits, type Shown } from '../foes/mind';

export const TAKEN = {
  secs: 10, far: 16, fast: 9,
  /** a burst: so many shots, so far apart, then a pause (s); all of it together takes this share of a plain foe of his level */
  shots: 4, every: 0.09, pause: 1.1, share: 1 / 8,
  /** the lamp: this long on a man before he looks up, this long he does, and then the next (s) */
  lamp: 0.8, blind: 1.5, next: 0.9,
} as const;
/** the kinds that can be taken */
export const TAKES: ReadonlySet<string> = new Set(['gundrone', 'watcher']);

export class Taken {
  t = 0;
  target: Foe | null = null;
  readonly gun: boolean;
  private shot = 0; private wait = 0.35; private falls = false;
  constructor(readonly fight: Fight, readonly foe: Foe) {
    this.gun = (foe.kind.id as string) === 'gundrone';
    fight.shots.discard(foe);
    if (fight.markedBy === foe) fight.markedBy = null;
    quits(foe);
    foe.st = 'home'; foe.stT = 0; // (up in the air, and nobody's foe)
    this.show(null, 0);
  }
  /** what is left of its ten seconds, 1 to 0 */
  get left(): number { return clamp(1 - this.t / TAKEN.secs, 0, 1); }
  private show(spot: Vec | null, hot: number): void { const l = this.foe.mind?.look as Shown | undefined; if (l) { l.spot = spot; l.hot = hot; } }
  /** the nearest to him that it can see */
  private pick(): Foe | null {
    const { fight, foe } = this, h = fight.hero.pos;
    let best: Foe | null = null, bs = Infinity;
    for (const f of fight.foes) {
      if (!f.open || !f.awake || f === foe) continue;
      // (the lamp goes to whoever is not looking up yet)
      const d = Math.hypot(f.pos.x - h.x, f.pos.y - h.y, f.pos.z - h.z), s = d - (f === this.target ? 2 : 0) + (!this.gun && f.gaping ? 50 : 0);
      if (d < TAKEN.far && s < bs && fight.clear(foe.chest, f.chest)) { bs = s; best = f; }
    }
    return best;
  }
  private fly(to: Vec, dt: number): void {
    const { foe, fight } = this, v = foe.vel, x = to.x - foe.pos.x, y = to.y - foe.pos.y, z = to.z - foe.pos.z, d = Math.hypot(x, y, z) || 1e-6, s = Math.min(TAKEN.fast, d * 2.6), k = 1 - Math.exp(-4 * dt);
    v.x += ((x / d) * s - v.x) * k; v.y += ((y / d) * s - v.y) * k; v.z += ((z / d) * s - v.z) * k;
    const l = Math.hypot(v.x, v.y, v.z), r = foe.kind.radius;
    // something solid ahead: up over it
    if (l > 0.05 && fight.phys.sweepBall(r * 0.9, foe.pos.x, foe.pos.y + 0.3, foe.pos.z, v.x / l, v.y / l, v.z / l, l * dt + 0.15) < l * dt + 0.15) {
      v.x = v.z = 0; v.y = fight.phys.sweepBall(r * 0.9, foe.pos.x, foe.pos.y + 0.3, foe.pos.z, 0, 1, 0, 0.3) < 0.3 ? 0 : 3;
    }
    foe.carry((p) => ({ x: p.x + v.x * dt, y: p.y + v.y * dt, z: p.z + v.z * dt }), 0);
  }
  private face(p: Vec, dt: number): number { const { foe } = this, off = angDiff(foe.facing, Math.atan2(p.x - foe.pos.x, p.z - foe.pos.z)); foe.facing += clamp(off, -8 * dt, 8 * dt); return Math.abs(off); }

  /** false: it is over */
  tick(dt: number): boolean {
    const { foe, fight } = this, h = fight.hero.pos;
    if (foe.gone || !foe.alive) return false;
    this.t += dt; foe.hurtAt = -9;
    if (this.t >= TAKEN.secs) return this.drop(dt);
    if (!this.target?.open || !this.target.awake || this.wait > 0) this.target = this.pick();
    const t = this.target, x = t ? t.pos.x - h.x : Math.sin(fight.hero.facing), z = t ? t.pos.z - h.z : Math.cos(fight.hero.facing), d = Math.hypot(x, z) || 1, ux = x / d, uz = z / d;
    if (this.gun) {
      // before him and over his head, out of the camera's way, on the side it is on already
      const side = (foe.pos.x - h.x) * uz - (foe.pos.z - h.z) * ux >= 0 ? 1.5 : -1.5;
      this.fly({ x: h.x + ux * 1.6 + uz * side, y: h.y + 3, z: h.z + uz * 1.6 - ux * side }, dt);
    } else this.fly(t ? { x: t.pos.x - ux * 1.6, y: t.pos.y + 3.4, z: t.pos.z - uz * 1.6 } : { x: h.x + ux * 2, y: h.y + 3.2, z: h.z + uz * 2 }, dt);
    this.wait -= dt;
    if (!t) { this.show(null, 0); this.shot = 0; this.face({ x: h.x + ux * 9, y: h.y, z: h.z + uz * 9 }, dt); return true; }
    const off = this.face(t.pos, dt);
    if (this.wait > 0) { this.show(null, 0); return true; }
    if (this.gun) this.fires(t, off); else this.lamps(t, dt);
    return true;
  }
  private fires(t: Foe, off: number): void {
    if (!this.shot && off > 0.2) return;
    const { foe, fight } = this, p = { x: foe.pos.x + Math.sin(foe.facing) * 0.6, y: foe.pos.y + 0.15, z: foe.pos.z + Math.cos(foe.facing) * 0.6 }, c = t.chest, x = c.x - p.x, y = c.y - p.y, z = c.z - p.z, l = Math.hypot(x, y, z) || 1;
    fight.shots.fire({ by: 'hero', p, d: { x: x / l, y: y / l, z: z / l }, speed: 40, far: TAKEN.far + 4, r: 0.12, charged: false, onFoe: (f) => {
      const k = Math.hypot(x, z) || 1;
      f.hit({ amount: Math.max(1, (foeHp(fight.fighter.level) * TAKEN.share) / TAKEN.shots), poise: 0.3, knock: 0.5, heavy: false, dx: x / k, dz: z / k, bolt: true });
    } });
    this.show(null, 1);
    this.wait = ++this.shot < TAKEN.shots ? TAKEN.every : TAKEN.pause;
    if (this.shot >= TAKEN.shots) this.shot = 0;
  }
  private lamps(t: Foe, dt: number): void {
    this.shot += dt;
    this.show({ ...t.pos }, clamp(this.shot / TAKEN.lamp, 0, 1));
    if (this.shot < TAKEN.lamp) return;
    this.shot = 0; this.wait = TAKEN.next;
    t.gape(this.foe.chest, TAKEN.blind);
  }
  private drop(dt: number): boolean {
    const { foe, fight } = this, v = foe.vel;
    if (!this.falls) { this.falls = true; this.show(null, 0); foe.st = 'down'; foe.stT = 0; }
    v.x *= 0.97; v.z *= 0.97; v.y -= 14 * dt;
    const way = -v.y * dt, floor = fight.phys.cast(foe.pos.x, foe.pos.y + 0.3, foe.pos.z, 0, -1, 0, way + 0.32);
    foe.carry((p) => ({ x: p.x, y: floor ? p.y + 0.3 - floor.t : p.y - way, z: p.z }), 3 * dt);
    if (!floor && this.t < TAKEN.secs + 6) return true;
    v.x = v.y = v.z = 0;
    foe.finishYield();
    return false;
  }
}

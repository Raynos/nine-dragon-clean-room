// Puts the hero back on open ground when the geometry holds them (buried, wedged, a crease, a trap), when they
// fall out of the cube, or when a number goes bad. The watches and the cures are safe-ground.ts; this runs
// them every tick and remembers the last safe spot. Ported from V1's unstuck.ts, without its button.
import type { Mover } from '../actors/mover';
import { M } from '../metrics';
import type { Vec } from './hook';
import { StuckWatch, TrapWatch, bodyBuried, isOpenGround, onPlatform, planRescue, type RescueVia, type StuckKind } from './safe-ground';

/** the buried and feet probes run this often */
const PROBE = 0.1;
const SAFE_EVERY = 0.25;
/** a spot is kept as safe only once the hero walked this far off it: a trap is never left, so never kept */
const SAFE_LEAVE = 0.5;
/** a second rescue this soon: the ground the first one found did not hold */
const AGAIN = 2;

export class Rescue {
  readonly watch: StuckWatch;
  readonly trap = new TrapWatch();
  /** the last open, still ground the hero stood on and walked off */
  lastSafe: Vec | null = null;
  last: { kind: StuckKind; via: RescueVia; t: number } | null = null;
  private pending: Vec | null = null;
  private t = 0;
  private probeT = 0;
  private safeT = 0;
  private jumps = 0;

  /** `respawn`: the checkpoint, when nothing better is known */
  constructor(private hero: Mover, private respawn: () => Vec, bottom?: number) {
    this.watch = new StuckWatch(bottom);
    this.placed();
  }

  /** the hero was put somewhere on purpose: what was safe belongs to the old place */
  placed(): void {
    this.lastSafe = this.pending = null;
    this.restart();
  }
  private restart(): void {
    this.watch.reset();
    this.trap.reset(this.hero.pos);
    this.jumps = this.hero.jumps;
  }

  /**
   * One tick, after the hero moved and before the world steps (so no bad number gets there).
   * `held`: something else owns the hero's place now. Returns what it cured, or null.
   */
  tick(held = false): StuckKind | null {
    const h = this.hero, p = h.pos, phys = h.place.phys;
    this.t += M.tick;
    // (the rope and the swing over the lip end by themselves; and by his hands he hangs as still as he likes, and lets go when he wants to. In the water he may push against a bank for ever)
    const free = !held && h.st !== 'zip' && h.st !== 'vault' && h.st !== 'hang' && h.st !== 'climb' && h.st !== 'mantle' && h.st !== 'swim';
    const sane = Number.isFinite(p.x + p.y + p.z);
    this.probeT -= M.tick;
    const probe = free && sane && this.probeT <= 0;
    if (probe) this.probeT = PROBE;
    const { x: pushX, z: pushZ } = h.push;
    let kind = this.watch.update(M.tick, {
      ...p, vx: h.vel.x, vy: h.vel.y, vz: h.vel.z, grounded: h.grounded, exempt: !free,
      pushing: Math.hypot(pushX, pushZ) > 0.3, buried: probe ? bodyBuried(phys, p.x, p.y, p.z) : null,
    });
    const jumped = h.jumps !== this.jumps;
    this.jumps = h.jumps;
    if (!kind && sane) kind = this.trap.step(phys, M.tick, p, free, pushX, pushZ, jumped, !h.grounded && h.vel.y <= 0, probe);
    // (over the edge of the world: a hero who can fall to his death goes on falling. To be somewhere else in the middle of a fall is no help)
    if ((kind === 'bounds' || kind === 'fallen') && h.fallsOn(kind)) return null;
    if (kind) { this.cure(kind); return kind; }

    this.safeT -= M.tick;
    if (this.safeT <= 0 && free && h.grounded) {
      this.safeT = SAFE_EVERY;
      if (this.trap.suspect) this.pending = null;
      else if (isOpenGround(phys, p.x, p.y, p.z) && !onPlatform(phys, p.x, p.y, p.z)) {
        const was = this.pending;
        if (!was) this.pending = { ...p };
        else if (Math.hypot(p.x - was.x, p.y - was.y, p.z - was.z) >= SAFE_LEAVE) { this.lastSafe = was; this.pending = { ...p }; }
      }
    }
    return null;
  }

  private cure(kind: StuckKind): void {
    const h = this.hero, again = this.last !== null && this.t - this.last.t < AGAIN;
    // (from a bad number there is nothing to search from: planRescue sends it to the respawn)
    const plan = planRescue(h.place.phys, kind, h.pos, this.lastSafe, again);
    this.last = { kind, via: plan.via, t: this.t };
    const to = plan.spot ?? this.respawn();
    h.teleport({ x: to.x, y: to.y + M.bodySkin, z: to.z });
    this.pending = null;
    this.restart();
  }
}

// What a building sounds like as it comes down: the blast, concrete that groans before it goes, blocks that land, rubble after them.
// Tell it everything that happens in a tick, then call tick() once: it plays only the heaviest, so forty pieces are one crash and not
// forty. Nothing here knows how things fall.
import type { PlayOpts, SfxId, Vec3 } from './types';

export interface Speaker { play(id: SfxId, o?: PlayOpts): void }
interface Landed { at: Vec3; /** J */ force: number }

/** So many blocks are heard at once when it has been quiet, and one at a time while others still ring, never closer together than this (s): six a second
 * are a building coming down, seventeen are a hiss */
const BLOCKS = 3, APART = 0.16;
/** a louder one covers the smaller ones after it for about so long (s) */
const COVERS = 0.45;
/** the great crash lasts seven seconds: no oftener than this (s); between two, a block is a block */
const CRASH = 1.2;
/** a hundred kilos at 5 m/s is hardly heard; fifty tonnes at 15 m/s is as loud as it gets (J) */
const LEAST = 1.2e3, MOST = 5.6e6;
/** warnings nearer together than this (m, s) are one */
const NEAR = 6, SOON = 0.4;

export class FallSounds {
  private t = 0; private landed: Landed[] = []; private readonly groans: { at: Vec3; t: number }[] = []; private last = -9; private crashed = -9; private rings = 0; private loose = 0; private looseAt: Vec3 | null = null; private trickle = 0;
  constructor(private readonly out: Speaker) {}
  /** `size`: 1 is a charge that takes out a storey */
  blast(at: Vec3, size = 1): void { this.out.play('blast', { pos: { ...at }, volume: Math.min(2, 0.6 + 0.6 * size), pitch: 1.1 - 0.2 * Math.min(1.5, size) }); this.loose += 0.6 * size; this.looseAt = { ...at }; }
  /** something there gives way in `secs` */
  warn(at: Vec3, secs = 0.7): void {
    if (this.groans.some((g) => this.t - g.t < SOON && Math.hypot(g.at.x - at.x, g.at.y - at.y, g.at.z - at.z) < NEAR)) return;
    this.groans.push({ at: { ...at }, t: this.t }); if (this.groans.length > 8) this.groans.shift();
    this.out.play('groan', { pos: { ...at }, pitch: Math.min(1.4, Math.max(0.7, 0.7 / secs)) }); this.out.play('wall_crack', { pos: { ...at }, delay: secs * 0.55, volume: 0.9 });
  }
  /** Steel gives way: every one is heard, however near the last, for they are counted. `size`: 0.45 is one post, 1.5 a storey of walls */
  snap(at: Vec3, size = 1): void { this.out.play('steel_snap', { pos: { ...at }, volume: Math.min(1.4, 0.8 + 0.4 * size), pitch: 1.15 - 0.25 * Math.min(1.5, size) }); }
  /** a piece of so many kg lands at so many m/s */
  land(at: Vec3, kg: number, speed: number): void { const force = 0.5 * kg * speed * speed; if (force > LEAST) this.landed.push({ at, force }); }
  /** once a tick, after all of it */
  tick(dt: number): void {
    this.t += dt; this.rings *= Math.exp(-dt / COVERS);
    if (this.landed.length && this.t - this.last >= APART) {
      const loud = (f: number): number => Math.min(1, Math.log(f / LEAST) / Math.log(MOST / LEAST)), before = this.rings;
      this.landed.sort((a, b) => b.force - a.force).slice(0, before < 0.2 ? BLOCKS : 1).forEach(({ at, force }, i) => {
        const k = loud(force);
        if (k < before * 0.95) return;
        this.rings = Math.max(this.rings, k); this.last = this.t;
        const crash = k > 0.72 && this.t - this.crashed >= CRASH; if (crash) this.crashed = this.t;
        this.out.play(crash ? 'wall_fall' : 'block_fall', { pos: { ...at }, volume: 0.25 + 1.1 * k * k, pitch: 1.35 - 0.6 * k, delay: i * 0.035 });
        this.loose = Math.min(1.5, this.loose + 0.5 * k); if (!i) this.looseAt = { ...at };
      });
      this.landed = [];
    }
    // rubble goes on for some seconds after the last block, less and less
    if (this.looseAt && this.loose > 0.05) {
      this.loose *= Math.exp(-dt / 1.6); this.trickle -= dt;
      if (this.trickle <= 0) { this.trickle = 0.34; this.out.play('rubble', { pos: this.looseAt, volume: Math.min(1, this.loose) }); }
    }
  }
}

import { M } from '../metrics';
import type { Ground, Moves, Out } from './body-sounds';
import type { Vec3 } from './types';

export interface Face { x: number; z: number; nx: number; nz: number }
/** The solved palms while hanging, the balls of the feet on a wall.
 *  During a pull over a lip the lead boot takes the weight from his hands. */
export interface Points { L: Vec3; R: Vec3; lead?: Vec3 }

const distance = (a: Face, b: Vec3): number => (b.x - a.x) * a.nx + (b.z - a.z) * a.nz;
const gap = (a: Face & Vec3, b: Vec3): number => Math.hypot(distance(a, b), a.y - b.y);
function project(a: Face, b: Vec3, y: number): Vec3 {
  const d = distance(a, b);
  return { x: b.x - d * a.nx, y, z: b.z - d * a.nz };
}

export class ClimbSounds {
  private hold: Vec3 | null = null;
  private pulled = false;
  private speed = 0;
  private rise = 0;
  private palms = 0;
  private boots = 0;
  private quiet = 0;
  private height: number | undefined;
  private outside = 0;
  private planted = false;
  constructor(private readonly out: Out, private readonly rains?: (x: number, y: number, z: number) => boolean) {}

  /** The contact belongs to the moving limb. Keep the point where it
   *  happened even as the camera swings and he goes on past it. */
  private touch(pos: Vec3, surface: Ground, volume: number, pitch: number): void {
    this.out.play(`step_${surface}`, { pos, volume, pitch });
    if (surface !== 'wet' && this.rains?.(pos.x, pos.y + .09, pos.z))
      this.out.play('step_wet', { pos, volume: volume * .48, delay: .012, pitch: pitch * 1.1 });
  }

  /** A blocked jump loses its upward speed between pictures. Locate the
   *  underside before playing anything. Ordinary jump apices stay quiet. */
  private overhead(h: Moves, dt: number): void {
    const was = this.rise;
    const jumping = h.st === 'move' && !h.grounded;
    this.rise = jumping ? h.vel.y : 0;
    if (!jumping || was < M.gravityUp * dt + 1 || this.rise > .05 || this.rise < -3) return;
    const { x, y, z } = h.pos;
    const hit = h.place?.phys.cast?.(x, y + 1.35, z, 0, 1, 0, .55);
    if (!hit || hit.t === undefined || (hit.ny ?? 0) > -.3) return;
    const pos = { x, y: y + 1.35 + hit.t, z }, force = Math.min(1, was / M.jumpSpeed);
    const sound = hit.floor === 'metal' ? 'rail_pipe' : hit.floor === 'wood' ? 'table_tap' : 'ledge_grip';
    this.out.play(sound, { pos, volume: .28 + .34 * force, pitch: 1.19 - .13 * force });
    this.out.play('coat', { pos, volume: .45 + .38 * force, pitch: .97, delay: .022 });
  }

  /** Speed of the toe as it comes down inside the rim, relative to the
   * support. Climbing down reverses the arc and never loads this boot. */
  plant(h: Moves, dt: number, cut: boolean, toe?: Vec3): number {
    const lip = h.st === 'mantle' && h.lip;
    if (!lip || !toe || cut) {
      this.height = undefined;
      return 0;
    }
    const last = this.height, before = this.outside;
    const d = this.outside = distance(lip, toe);
    const y = this.height = toe.y - lip.y + Math.min(0, d) * (lip.grade ?? 0);
    if (last === undefined) { this.planted = h.pos.y > lip.y - .12; return 0; }
    if (this.planted || y > .086 || y < -.02 || d > -.04) return 0;
    // The swing can pass its apex between two pictures. Count crossing
    // the edge into support even if the toe didn't appear above it.
    if (last <= .086 && before <= -.04) return 0;
    this.planted = true;
    return Math.min(6, Math.hypot(Math.max(0, last - y), .45 * (before - d)) / Math.max(.008, dt));
  }

  update(h: Moves, dt: number, cut: boolean, points?: Points): void {
    if (cut) {
      this.hold = null;
      this.speed = this.boots = this.quiet = this.rise = this.palms = 0;
      this.pulled = false;
      return;
    }
    this.overhead(h, dt);
    const lip = (h.st === 'hang' || h.st === 'mantle') && h.lip;
    if (lip && points) {
      const left = gap(lip, points.L), right = gap(lip, points.R);
      const mask = (left < (this.palms & 1 ? .083 : .053) ? 1 : 0) | (right < (this.palms & 2 ? .083 : .053) ? 2 : 0);
      const caught = mask & ~this.palms;
      this.palms = mask;
      if (Math.min(left, right) < .115 && !this.pulled) {
        if (!this.hold) {
          const pos = this.hold = project(lip, left < right ? points.L : points.R, lip.y);
          const impact = Math.min(1, this.speed / 11 + (h.heavy ?? 0) * .45);
          const surface = h.place?.phys.below(pos.x - .045 * lip.nx, lip.y + .13, pos.z - .045 * lip.nz, .23)?.floor ?? 'stone';
          this.out.play('ledge_grip', { pos, volume: .71 + .51 * impact, pitch: 1.04 - .15 * impact });
          this.touch(pos, surface, .46 + .3 * impact, 1.2 - .13 * impact);
        } else if (caught && h.st === 'hang' && Math.hypot(h.vel.x, h.vel.z) > .5) {
          const pos = this.hold = project(lip, caught === 1 ? points.L : points.R, lip.y);
          const surface = h.place?.phys.below(pos.x - .045 * lip.nx, lip.y + .13, pos.z - .045 * lip.nz, .23)?.floor ?? 'stone';
          this.out.play('ledge_grip', { pos, volume: .31, pitch: caught === 1 ? 1.16 : 1.08 });
          this.touch(pos, surface, .21, 1.22);
        } else if (Math.hypot(lip.x - this.hold.x, lip.z - this.hold.z) > .35)
          this.hold = project(lip, left < right ? points.L : points.R, lip.y);
      } else if (this.hold && h.st === 'mantle' && Math.min(left, right) > .19) {
        this.release();
        this.pulled = true;
      }
    } else {
      if (this.hold) this.release();
      this.palms = 0;
      this.pulled = false;
      // The controller removes the incoming velocity as he takes hold.
      this.speed = Math.hypot(h.vel.x, h.vel.y, h.vel.z);
    }

    const wall = h.st === 'wallrun' && h.wall;
    if (!wall || !points) { this.boots = this.quiet = 0; return; }
    const l = Math.abs(distance(wall, points.L)), r = Math.abs(distance(wall, points.R));
    const mask = (l < (this.boots & 1 ? .135 : .085) ? 1 : 0) | (r < (this.boots & 2 ? .135 : .085) ? 2 : 0);
    const changed = mask & ~this.boots;
    this.boots = mask;
    this.quiet -= dt;
    if (!changed || this.quiet > 0) return;
    const foot = changed === 1 || (changed === 3 && l < r) ? points.L : points.R;
    const pos = project(wall, foot, foot.y);
    const hit = h.place?.phys.cast?.(pos.x + wall.nx * .18, pos.y, pos.z + wall.nz * .18, -wall.nx, 0, -wall.nz, .27);
    this.touch(pos, hit?.floor ?? 'stone', .57 + .48 * Math.min(1, this.speed / 8), foot === points.L ? 1.06 : .96);
    this.quiet = .09;
  }

  private release(): void {
    this.out.play('ledge_release', { pos: this.hold! });
    this.hold = null;
  }
}

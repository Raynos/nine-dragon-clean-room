// Help for aiming with a thumb, in first person only, and only near a foe the player has already found. Three
// gentle things: a drag over him turns slower; when he moves the view goes part of the way with him; and
// drawing the bow turns to him if he was near the middle of the view. It never picks a target and never pulls
// toward one who stands still. (A bolt that just misses also leans in: fighter.ts, less for a mouse.)
import type { SpringCamera } from '../actors/camera';
import { angDiff, clamp } from '../core/rng';
import type { Foe } from '../foes/foe';
import { RULES } from './data';
import type { Fight } from './fight';

export class AimHelp {
  private foe: Foe | null = null;
  private yaw = 0;
  private pitch = 0;
  private drawing: { foe: Foe; left: number } | null = null;

  constructor(private cam: SpringCamera, private fight: Fight) {
    fight.on((e) => { if (e.type === 'draw' && fight.thumb && fight.fighter.drawn === 'ranged') this.draw(); });
  }
  /** how much of a drag gets through */
  get slow(): number {
    const f = this.fight.fighter;
    return (1 - 0.45 * f.sights) * (this.fight.thumb && f.aimFoe && f.fp > 0.5 ? 1 - RULES.assistSlow : 1);
  }
  private to(foe: Foe): { yaw: number; pitch: number } {
    const e = this.fight.fighter.eye, c = foe.chest, x = c.x - e.x, z = c.z - e.z;
    return { yaw: Math.atan2(-x, -z), pitch: Math.atan2(c.y - e.y, Math.hypot(x, z)) };
  }
  private draw(): void {
    let best: Foe | null = null, bo: number = RULES.assistDraw;
    for (const f of this.fight.foes) {
      if (!f.open || !this.fight.clear(this.fight.fighter.eye, f.chest)) continue;
      const t = this.to(f), off = Math.hypot(angDiff(this.cam.yaw, t.yaw), (this.cam.pitch - t.pitch) * 0.6);
      if (off < bo) { bo = off; best = f; }
    }
    this.drawing = best && { foe: best, left: RULES.drawTime };
  }

  /** once a frame, after the player's own turning */
  update(dt: number): void {
    const { cam, fight } = this, f = fight.fighter;
    if (!fight.thumb || f.drawn !== 'ranged') { this.foe = this.drawing = null; return; }
    if (this.drawing) {
      const d = this.drawing, t = this.to(d.foe), k = clamp(dt / Math.max(d.left, 1e-3), 0, 1);
      cam.ease(angDiff(cam.yaw, t.yaw) * k);
      cam.pitch += (t.pitch - cam.pitch) * k;
      if ((d.left -= dt) <= 0 || !d.foe.open) this.drawing = null;
      this.foe = null;
      return;
    }
    const foe = f.aimFoe;
    if (foe) {
      const t = this.to(foe);
      if (foe === this.foe) {
        const k = RULES.assistFollow, most = 1.2 * dt; // (a foe thrown past the lens drags nobody round)
        cam.ease(clamp(angDiff(this.yaw, t.yaw) * k, -most, most));
        cam.pitch += clamp((t.pitch - this.pitch) * k, -most, most);
      }
      this.yaw = t.yaw; this.pitch = t.pitch;
    }
    this.foe = foe;
  }
}

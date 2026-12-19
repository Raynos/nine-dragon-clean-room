// The camera in a melee. In third person the hero stands between the lens and whoever he fights, on a tall
// phone most of all. So in a fight the camera steps back and up, and eases round until the foe shows past him.
// It tries a handful of shots (a little off to either side, tilted down more or less), asks the camera's own
// arm where the lens would really end up in each, and takes the one that shows the most of the foe for the
// least turning: in a lane too narrow to step aside that is the one over the hero's head. While the player
// turns the camera, and a moment after, it turns nothing.
import type { SpringCamera } from '../actors/camera';
import type { Vec } from '../core/hook';
import { angDiff, clamp, damp } from '../core/rng';
import type { Foe } from '../foes/foe';
import { M } from '../metrics';
import { FRAME } from './data';
import type { Fight } from './fight';

const TOP = 2 * (M.bodyRadius + M.bodyHalfHeight);
/** where on the foe it looks, as shares of height and of radius */
const POINTS = [[0.12, 0], [0.35, -0.7], [0.35, 0.7], [0.6, -0.7], [0.6, 0.7], [0.9, 0]] as const;

export class Framing {
  foe: Foe | null = null;
  /** the second who matters, or null */
  also: Foe | null = null;
  private other: { foe: Foe | null; t: number } = { foe: null, t: 0 };
  private wantYaw = 0;
  private wantTilt: number = FRAME.level;
  private side = 0;
  private turning = false;
  private wait = 0;
  private on = 0;
  private readonly eye: Vec = { x: 0, y: 0, z: 0 };

  constructor(private cam: SpringCamera, private fight: Fight) {}

  /** before cam.update() */
  update(dt: number, feet: Vec, aspect: number): void {
    const { cam, fight } = this, { shot } = cam;
    this.choose(dt);
    const foe = fight.fighter.drawn === 'melee' && fight.hero.st !== 'glide' && fight.hero.st !== 'dive' ? this.foe : null;
    this.on = damp(this.on, foe ? 1 : 0, FRAME.blend, dt);
    shot.boom = 1 + (FRAME.boom - 1) * this.on;
    shot.rise = FRAME.rise * this.on;
    const free = cam.handsOff > FRAME.handsOff;
    if (foe && (this.wait -= dt) <= 0) { this.wait = FRAME.every; this.plan(foe, feet, aspect, free); }
    shot.tilt = damp(shot.tilt, foe ? this.wantTilt : 0, FRAME.ease, dt);
    if (!foe || !free || !this.turning) return;
    const d = angDiff(cam.yaw, this.wantYaw), far = clamp((Math.abs(d) - 0.35) / 1.2, 0, 1), max = (FRAME.turnRate + (FRAME.turnFar - FRAME.turnRate) * far) * dt;
    cam.ease(clamp(d * (1 - Math.exp(-FRAME.ease * dt)), -max, max));
    if (Math.abs(d) < 0.02) this.turning = false;
  }

  /** one foe at a time, and not a new one at every blow */
  private choose(dt: number): void {
    const two = this.fight.focus(FRAME.attacker, FRAME.near);
    if (this.foe && !this.foe.open) this.foe = null;
    // of the two, the one it already frames stays first: the other is shown beside him when that can be done
    const foe = this.foe && two.includes(this.foe) && Math.hypot(this.foe.pos.x - this.fight.hero.pos.x, this.foe.pos.z - this.fight.hero.pos.z) < FRAME.near ? this.foe : two[0] ?? null;
    this.also = two.find((x) => x !== this.foe) ?? null;
    if (foe === this.foe) { this.other.foe = null; return; }
    if (foe !== this.other.foe) { this.other.foe = foe; this.other.t = 0; }
    this.other.t += dt;
    if (this.foe && this.other.t < FRAME.settle) return;
    this.foe = foe;
    this.wait = 0;
  }

  private plan(foe: Foe, feet: Vec, aspect: number, free: boolean): void {
    const { cam, also } = this, to = Math.atan2(feet.x - foe.pos.x, feet.z - foe.pos.z), near = Math.hypot(feet.x - foe.pos.x, feet.z - foe.pos.z);
    let best = -Infinity, yaw = cam.yaw, tilt = this.wantTilt, side = 0;
    const look = (y: number, s: number) => {
      for (const t of FRAME.tilt) {
        const pitch = clamp(cam.pitch + t, -1.35, 1.3), arm = cam.probe(feet, aspect, y, pitch, this.eye);
        const score = this.shows(foe, feet, aspect, y, pitch, arm) + (also ? FRAME.second * this.shows(also, feet, aspect, y, pitch, arm) : 0) - FRAME.turnCost * Math.abs(angDiff(cam.yaw, y)) - FRAME.tiltCost * Math.abs(t - FRAME.level) - FRAME.shortCost * (1 - arm)
          + (s !== 0 && s === this.side ? FRAME.hold : 0) + (t === this.wantTilt ? FRAME.hold / 2 : 0);
        if (score > best) { best = score; yaw = y; tilt = t; side = s; }
      }
    };
    look(cam.yaw, 0);
    // (nose to nose there is no line to step off)
    if (free && near > 0.6) for (const o of FRAME.off) for (const s of o ? [1, -1] : [0]) look(to + o * s, s);
    if (free && also) { const b = Math.atan2(feet.x - also.pos.x, feet.z - also.pos.z); look(to + angDiff(to, b) / 2, 0); look(b, 0); }
    this.wantTilt = tilt;
    this.side = side || this.side;
    // staying put is a choice too: it only turns for a shot that is worth it
    if (free && Math.abs(angDiff(cam.yaw, yaw)) > 0.02) { this.wantYaw = yaw; this.turning = true; } else if (free) this.turning = false;
  }

  /** the share of the foe seen from this.eye */
  private shows(foe: Foe, feet: Vec, aspect: number, yaw: number, pitch: number, arm: number): number {
    const e = this.eye, p = foe.pos, dx = p.x - e.x, dz = p.z - e.z, l = Math.hypot(dx, dz) || 1, hidden = arm * this.cam.boom(aspect) <= 2 * M.bodyRadius + M.lensRadius;
    const sy = Math.sin(yaw), cy = Math.cos(yaw), sp = Math.sin(pitch), cp = Math.cos(pitch), tv = Math.tan((this.cam.fov * Math.PI) / 360) * 0.94, th = tv * aspect;
    let ok = 0;
    for (const [up, off] of POINTS) {
      const r = off * foe.kind.radius, x = dx - (dz / l) * r, y = p.y + up * foe.kind.height - e.y, z = dz + (dx / l) * r;
      const ahead = -sy * cp * x + sp * y - cy * cp * z, right = cy * x - sy * z, above = sy * sp * x + cp * y + cy * sp * z;
      if (ahead < 0.1 || Math.abs(right) > ahead * th || Math.abs(above) > ahead * tv) continue;
      if (!hidden && this.behind(feet, x, y, z)) continue;
      ok++;
    }
    return ok && this.fight.clear(e, foe.chest) ? ok / POINTS.length : 0;
  }
  /** does the line from the eye by (x, y, z) pass through the hero's body? */
  private behind(feet: Vec, x: number, y: number, z: number): boolean {
    const e = this.eye, hx = feet.x - e.x, hz = feet.z - e.z, f = x * x + z * z, t = f > 1e-6 ? (hx * x + hz * z) / f : 0;
    if (t <= 0 || t >= 1 || Math.hypot(hx - x * t, hz - z * t) > M.bodyRadius + 0.04) return false;
    const at = e.y + y * t - feet.y;
    return at > -0.05 && at < TOP + 0.05;
  }
}

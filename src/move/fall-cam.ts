// The camera on a long way down: it leans over until the place he will land on is in the picture, draws back and opens up.
// It only asks things of the spring camera (src/actors/camera.ts), which keeps out of every wall by itself.
// The look stick always wins: whoever turns it keeps what he turned to for N.camYield seconds.
import type { SpringCamera } from '../actors/camera';
import { angDiff, clamp, damp, lerp } from '../core/rng';
import { M } from '../metrics';
import type { Climber } from './climber';
import { N } from './numbers';

const RAD = Math.PI / 180;
/** how far down the picture the landing may lie: 0 the middle, 1 the rim */
const RIM = 0.7;
/** left alone so long (s): this far round from straight behind (rad), looking up so far (rad), turning so fast (1/s) */
const WALL = { idle: 0.8, side: 0.5, up: 0.16, turn: 1.8 } as const;
/** the lens nearer than this (m), for so long (s): it looks round, this far (rad), this fast (rad/s) */
const ROOM = { least: 2.2, after: 0.12, still: 0.6, turns: [0.5, 1, 1.5, 2, 2.6], speed: 3 } as const;

export class FallCam {
  /** 0 as on foot, 1 all the way over */
  k = 0;
  /** how far down it looks now for it (rad, over 0) */
  down = 0;
  private cramped = 0;
  private round = 0;
  constructor(readonly hero: Climber, readonly cam: SpringCamera) {}

  /** the pitch (degrees down) that has a point in the picture, seen from the lens, this many metres in front and below */
  static pitchFor(ahead: number, below: number, fov: number): number {
    return clamp(Math.atan2(below, Math.max(0.01, ahead)) / RAD - (fov / 2) * RIM, N.camLeast, N.camMost);
  }

  /** is there something down there to look at? */
  private get wants(): 'fall' | 'edge' | null {
    const h = this.hero;
    if (h.edge && h.edge.t > 0.12) return 'edge';
    if (h.dead) return this.k > 0.5 ? 'fall' : null;
    if (h.st === 'glide' || h.heldFast || h.st === 'zip' || h.st === 'vault') return null;
    // (a dive has a mind of its own, and is a fall as well)
    // (over a deadly drop at once: looking down, it comes out over the edge above him and is not squeezed against it)
    return h.vel.y < 0 && h.drop > (h.ending?.what === 'dead' ? N.camFromDeadly : N.camFrom) ? 'fall' : null;
  }

  /** With a wall at his back the lens has no room behind him: it goes round to where there is some, the least it has to turn. */
  private makeRoom(dt: number, aspect: number): void {
    const { cam, hero: h } = this, pitch = this.k > 0 ? Math.min(cam.pitch + cam.shot.tilt, -0.6) : cam.pitch;
    this.cramped = cam.arm < ROOM.least ? this.cramped + dt : 0;
    if (this.cramped > ROOM.after && !this.round) {
      const at = { x: 0, y: 0, z: 0 };
      let most = cam.probe(h.pos, aspect, cam.yaw, pitch, at) + 0.15;
      for (const a of ROOM.turns) for (const s of [1, -1]) { const free = cam.probe(h.pos, aspect, cam.yaw + a * s, pitch, at); if (free > most + 0.1) { most = free; this.round = a * s; } }
      this.cramped = 0;
    }
    const turn = Math.sign(this.round) * Math.min(Math.abs(this.round), ROOM.speed * dt);
    this.round -= turn; if (turn) cam.ease(turn);
  }

  /** On holds or a lip, left alone, it settles behind him and to one side, and looks up the way he is going. */
  private onWall(dt: number): void {
    const { hero: h, cam } = this;
    // (not while the stick is held along a lip: turning the picture would turn his way)
    if ((h.st !== 'climb' && h.st !== 'hang') || cam.handsOff < WALL.idle || (h.st === 'hang' && Math.hypot(h.push.x, h.push.z) > 0.1)) return;
    const behind = h.facing + Math.PI, off = angDiff(behind, cam.yaw), to = behind + (off < 0 ? -1 : 1) * WALL.side;
    cam.ease(angDiff(cam.yaw, to) * (1 - Math.exp(-WALL.turn * dt)));
    cam.pitch = damp(cam.pitch, WALL.up, 1.6, dt);
  }

  /** once a drawn frame, before the camera's own update; `dt` on the player's clock */
  update(dt: number, aspect = 1.6): void {
    this.onWall(dt);
    const { hero: h, cam } = this, why = this.wants, held = cam.handsOff < N.camYield;
    const was = this.k;
    this.k = why ? Math.min(1, this.k + dt / N.camTurn) : Math.max(0, this.k - dt / N.camTurn);
    const s = this.k * this.k * (3 - 2 * this.k);
    // on foot too, on a ledge with the wall behind the lens; but never while he walks, for it would turn his way
    const still = h.grounded && h.st === 'move' && Math.hypot(h.push.x, h.push.z) < 0.1 && cam.handsOff > ROOM.still;
    if ((why === 'fall' && !held && !h.dead) || (!why && still)) this.makeRoom(dt, aspect); else this.round = this.cramped = 0;
    if (why && !held) {
      let want: number = N.camLeast;
      if (why === 'edge') want = 48;
      else if (h.ending) {
        const e = cam.eye, at = h.ending.at, fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw);
        want = FallCam.pitchFor((at.x - e.x) * fx + (at.z - e.z) * fz, e.y - at.y, cam.fov);
      }
      this.down = was < 0.05 ? want * RAD : damp(this.down, want * RAD, 5, dt);
      // from where he looks himself to where the fall is
      cam.shot.tilt = Math.min(0, -this.down - cam.pitch) * s;
    } else if (!why && this.k > 0) { if (!held) cam.shot.tilt = damp(cam.shot.tilt, 0, 7, dt); } else if (!why) cam.shot.tilt = damp(cam.shot.tilt, 0, 9, dt);
    const out = why === 'edge' || (!why && this.k < 0.4) ? 0 : s;
    // (its own boom is a good quarter longer already when it looks down)
    cam.shot.boom = damp(cam.shot.boom, lerp(1, N.camBoom / (M.boomWide * 1.25), out), 8, dt);
    cam.shot.rise = damp(cam.shot.rise, why === 'edge' ? 0.5 : 0, 6, dt);
    cam.speedFov = damp(cam.speedFov, N.camWider * out, 6, dt);
  }
}

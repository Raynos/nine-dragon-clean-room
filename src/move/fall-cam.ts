// The camera on a long way down: it leans over until the place he will land on is in the picture, draws back and opens up.
// It only asks things of the spring camera (src/actors/camera.ts), which keeps out of every wall by itself.
// The look stick always wins: whoever turns it keeps what he turned to for N.camYield seconds.
import type { SpringCamera } from '../actors/camera';
import type { Vec } from '../core/hook';
import { angDiff, clamp, damp, lerp, smooth } from '../core/rng';
import { M } from '../metrics';
import { overWater } from './catches';
import type { Climber } from './climber';
import { findLip, freeWay } from './feel-walls';
import { N } from './numbers';

const RAD = Math.PI / 180;
/** how far down the picture the landing may lie: 0 the middle, 1 the rim */
const RIM = 0.7;
/** a long fall, once he has dropped so far (m) and until the landing is so near (m): it looks up so much that the landing lies this low in the picture, and what he falls past runs by at its sides */
const PAST = { after: 24, over: 18, until: 60, from: 85, rim: 0.94 } as const;
/** over the water he is under, it looks down so much more (rad) */
const WET = 0.3;
/** left alone so long (s): this far round from straight behind (rad), looking up so far (rad), turning so fast (1/s) */
const WALL = { idle: 0.8, side: 0.5, up: 0.16, turn: 1.8 } as const;
/** caught out of a fall with the ledge between him and the lens: it looks straight down past the ledge (degrees), from so much higher (m), till he lets the stick go; then it comes round this fast (1/s) */
const SAVED = { down: 76, rise: 3, turn: 5, least: 0.3, low: 0.15 } as const;
/** he hangs where he was caught: the lens goes this much further back, to show what he can do. It looks (rad) down on a lip he can
 *  stand on; up, if there is one more in reach when his leap and the jump after it have lifted him so far (m); or else aside, along the wall and down it, where he must drop */
const HANG = { boom: 1.75, over: -0.24, next: 0.42, down: -0.62, aside: 1.1, leap: [2, 3.6, 5.2], turn: 2.6 } as const;
/** in the air it never goes round. Near a wall it looks further down (rad), as little as gives it this much room (m) where he will be in so long (s), and asks again this often (s) */
const STEEP = { room: 3, ahead: 0.35, more: [0, 0.2, 0.4, 0.6, 0.8, 1], every: 0.1, most: 1.33, haste: 4, rise: 9 } as const;

export class FallCam {
  /** 0 as on foot, 1 all the way over */
  k = 0;
  /** how far down it looks now for it (rad, over 0) */
  down = 0;
  private steep = 0; private steepTo = 0; private steepT = 0;
  private hasty = false;
  private roof: Vec | null = null;
  private roofLook = 0;
  /** his hands caught him, and the lens is still on the wall's side of him */
  private saved = false;
  /** and he still hangs where he was caught */
  private hangs = false;
  /** 0 to 1: how high the lens stands over the water */
  private high = 0;
  /** the lens was held over the water in the last picture */
  private kept = false;
  private nextUp = false; private nextT = 0;
  constructor(readonly hero: Climber, readonly cam: SpringCamera) {}

  /** The stick, as the camera's own update is to hear of it: in a fall it is told he steers, or, with his hands off, it would go
   *  round him to find room, and his next push would go another way than he saw */
  steers(move: { x: number; y: number }): { x: number; y: number } { return this.k > 0 && !move.x && !move.y ? FallCam.held : move; }
  private static readonly held = { x: 0, y: 1 } as const;

  /** the pitch (degrees down) that has a point in the picture, seen from the lens, this many metres in front and below */
  static pitchFor(ahead: number, below: number, fov: number, rim = RIM): number {
    return clamp(Math.atan2(below, Math.max(0.01, ahead)) / RAD - (fov / 2) * rim, N.camLeast, N.camMost);
  }

  /** is there something down there to look at? */
  private get wants(): 'fall' | 'edge' | null {
    const h = this.hero;
    if (h.edge && h.edge.t > 0.12) return 'edge';
    if (h.dead) return this.k > 0.5 ? 'fall' : null;
    if (this.saved) return 'fall';
    if (h.st === 'glide' || h.heldFast || h.st === 'zip' || h.st === 'vault') return null;
    // (a dive has a mind of its own, and is a fall as well)
    // (over a deadly drop at once: looking down, it comes out over the edge above him and is not squeezed against it)
    return h.vel.y < 0 && h.drop > (h.ending?.what === 'dead' ? N.camFromDeadly : N.camFrom) ? 'fall' : null;
  }

  /** how much further down it must look for the lens to come out over him, clear of the wall at its back (rad) */
  private higher(dt: number, aspect: number, falls: boolean): number {
    if (!falls) this.steepTo = 0; else if ((this.steepT -= dt) <= 0) {
      this.steepT = STEEP.every;
      const { cam, hero: h } = this, at = { x: 0, y: 0, z: 0 }, boom = cam.boom(aspect), v = Math.hypot(h.vel.x, h.vel.z); let most = 0; this.steepTo = 0;
      const on = v > 0.1 ? freeWay(h.place.phys, h.pos, h.vel.x / v, 0, h.vel.z / v, v * STEEP.ahead) / v : 0, there = { x: h.pos.x + h.vel.x * on, y: h.pos.y, z: h.pos.z + h.vel.z * on };
      for (const e of STEEP.more) { const room = cam.probe(there, aspect, cam.yaw, -Math.min(STEEP.most, this.down + e), at) * boom; if (room > most + 0.05) { most = room; this.steepTo = e; } if (room >= STEEP.room) break; }
    }
    return (this.steep = damp(this.steep, this.steepTo, 8, dt));
  }

  /** On holds or a lip, left alone, it settles behind him and to one side, and looks up the way he is going. */
  private onWall(dt: number): void {
    const { hero: h, cam } = this;
    // (not while the stick is held along a lip: turning the picture would turn his way)
    if (h.st !== 'hang') this.saved = this.hangs = false; else if (this.k > 0.3 || this.saved) { this.hangs = true; this.saved = Math.cos(angDiff(cam.yaw, h.facing + Math.PI)) < SAVED.least; }
    if ((h.st !== 'climb' && h.st !== 'hang') || (!this.hangs && cam.handsOff < WALL.idle) || cam.handsOff < N.camYield || (h.st === 'hang' && Math.hypot(h.push.x, h.push.z) > 0.1)) return;
    const behind = h.facing + Math.PI, off = angDiff(behind, cam.yaw), drop = this.hangs && !h.lip?.stand && !this.leads(dt), to = behind + (off < 0 ? -1 : 1) * (drop ? HANG.aside : WALL.side);
    cam.ease(angDiff(cam.yaw, to) * (1 - Math.exp(-(this.saved ? SAVED.turn : WALL.turn) * dt)));
    if (!this.saved) cam.pitch = damp(cam.pitch, !this.hangs ? WALL.up : h.lip?.stand ? HANG.over : drop ? HANG.down : HANG.next, this.hangs ? HANG.turn : 1.6, dt);
  }

  /** is there another lip over the one he hangs from, that a leap could reach? */
  private leads(dt: number): boolean {
    const h = this.hero, l = h.lip;
    if (l && (this.nextT -= dt) <= 0) { this.nextT = 0.3; this.nextUp = HANG.leap.some((up) => findLip(h.place.phys, { x: h.pos.x, y: h.pos.y + up, z: h.pos.z }, -l.nx, -l.nz, N.handLow, N.handReach, N.handOut) !== null); }
    return this.nextUp;
  }

  /** Once a drawn frame, after the camera's own update: the lens stays over the water he is in. Under it the water is not to be
   *  seen, and he hangs in a dry pit */
  over(): void {
    const { eye } = this.cam, h = this.hero;
    for (const w of h.catches.waters) {
      if (!overWater(w, h.pos.x, h.pos.z) || h.pos.y < w.floor - 1 || h.pos.y > w.top + 1) continue;
      // (the lens may be over the next stretch of the same river)
      for (const o of h.catches.waters) if (Math.abs(o.top - w.top) < 1.5 && overWater(o, eye.x, eye.z, 0.3)) { this.kept = true; eye.y = Math.max(eye.y, o.top + N.camDry + (N.camHigh - N.camDry) * this.high); }
    }
  }

  /** the tilt that keeps him in the lower half of the picture while the lens is still high over him (rad) */
  private atHim(): number {
    const { eye } = this.cam, p = this.hero.pos, down = Math.atan2(eye.y - p.y - 1, Math.max(0.1, Math.hypot(eye.x - p.x, eye.z - p.z)));
    return Math.min(0, SAVED.low - down - this.cam.pitch);
  }

  /** once a drawn frame, before the camera's own update; `dt` on the player's clock */
  update(dt: number, aspect = 1.6): void {
    const sinks = this.hero.st === 'swim' && (this.hero.plunge?.drop ?? 0) > N.camFrom && this.hero.pos.y < this.hero.plunge!.at.y - N.swimDeep - 0.25;
    this.high = sinks ? Math.min(1, this.high + dt * 6) : damp(this.high, 0, 1.6, dt);
    // (standing higher it looks down on the place, or he would be under the picture)
    const wet = this.kept ? -WET * this.high : 0; this.kept = false;
    this.onWall(dt);
    const { hero: h, cam } = this, why = this.wants, held = cam.handsOff < N.camYield;
    const was = this.k, wasTilt = cam.shot.tilt;
    this.k = why ? Math.min(1, this.k + dt / N.camTurn) : Math.max(0, this.k - dt / (N.camTurn * (h.st === 'hang' ? 2 : 1)));
    const s = this.k * this.k * (3 - 2 * this.k); /* (falling, or with his hands on a wall, the lens may go round him to find room, as in a fight) */ if (this.k > 0 || h.st === 'hang' || h.st === 'climb') cam.fights = true;
    // (on foot nothing turns the picture for him, wherever the wall is: what the lens does without room is camera.ts's, wayOut)
    const more = this.higher(dt, aspect, why === 'fall' && !held && !h.dead);
    // (over him there is room at once: the boom need not take its time)
    if (more > 0.05) { cam.shot.haste = STEEP.haste; this.hasty = true; } else if (this.hasty) { cam.shot.haste = 1; this.hasty = false; }
    // Look down the taut line to its landing. With the normal shoulder
    // shot the roof disappeared under the picture just before touchdown.
    // Leave yaw and the player's pitch alone, including a deliberate look up.
    if (h.st !== 'vault') this.roof = h.zip?.a.rail ? h.zip.a.land : null;
    const roof = this.roof;
    // Steering across the gap often needs a small horizontal pan. Only
    // a deliberate vertical look takes over the tilt, until he lands.
    if (!roof) this.roofLook = 0;
    else if (Math.abs(this.roofLook) < .028) {
      // A large lateral turn back to the horizon often includes some
      // vertical travel. Absorb that in the shot so the landing doesn't
      // jump out of frame. A look above or below this cone still wins.
      const level = Math.abs(cam.pitch) < .1 && Math.abs(cam.yawInput) > 2 * Math.abs(cam.pitchInput);
      if (level) cam.levelShot();
      else this.roofLook += cam.pitchInput;
    }
    const framing = roof && Math.abs(this.roofLook) < .028 && cam.pitch < .28;
    if (framing) {
      const range = Math.hypot(h.pos.x - roof.x, h.pos.z - roof.z);
      const pitch = -clamp(Math.atan2(h.pos.y + 1.1 - roof.y, range + 4), .13, .28);
      cam.shot.tilt = damp(cam.shot.tilt, Math.min(0, pitch - cam.pitch), 10, dt);
    } else if (why && !held) {
      let want: number = this.saved ? SAVED.down : N.camLeast;
      if (why === 'edge') want = 48;
      else if (h.ending) {
        const e = cam.eye, at = h.ending.at, fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw);
        const long = clamp((h.drop - PAST.after) / PAST.over, 0, 1) * clamp((h.pos.y - at.y - PAST.until) / (PAST.from - PAST.until), 0, 1);
        want = FallCam.pitchFor((at.x - e.x) * fx + (at.z - e.z) * fz, e.y - at.y, cam.fov, lerp(RIM, PAST.rim, long));
      }
      this.down = was < 0.05 ? want * RAD : damp(this.down, want * RAD, 5, dt);
      // from where he looks himself to where the fall is
      cam.shot.tilt = Math.min(0, -Math.max(this.down, Math.min(STEEP.most, this.down + more)) - cam.pitch) * s;
    } else if (!why && this.k > 0) { if (!held) cam.shot.tilt = damp(cam.shot.tilt, h.st === 'hang' ? this.atHim() : wet, 7, dt); } else if (!why) cam.shot.tilt = damp(cam.shot.tilt, wet, 9, dt);
    // In a dive the spring has to travel a full arm's length around the
    // shoulder. Turning faster than the arm can travel sees past his
    // head, especially as the canopy brakes a fall and the eye is high.
    if (!held && h.st === 'dive') cam.shot.tilt = Math.max(wasTilt - 2.05 * dt, cam.shot.tilt);
    if (!held && h.st === 'glide' && wasTilt < 0) {
      // He can still accelerate downward for a quarter of a second
      // after his hand goes up. Let the arm settle before looking up.
      const free = h.vel.y < -M.glideOpen && h.place.rising(h.pos)?.plunge;
      const rate = free ? 1.12 * smooth(-17, -M.glideOpen, h.vel.y) : 1.12;
      cam.shot.tilt = Math.min(wasTilt + rate * dt, cam.shot.tilt);
    }
    const out = why === 'edge' || (!why && this.k < 0.4) ? 0 : s;
    // (its own boom is a good quarter longer already when it looks down)
    cam.shot.boom = damp(cam.shot.boom, this.hangs && !this.saved ? HANG.boom : roof ? 1.12 : lerp(1, N.camBoom / (M.boomWide * 1.25), out), this.hangs ? 4 : 8, dt);
    cam.shot.rise = damp(cam.shot.rise, why === 'edge' ? 0.5 : this.saved ? SAVED.rise : more * STEEP.rise, 6, dt);
    cam.speedFov = damp(cam.speedFov, N.camWider * out, 6, dt);
  }
}

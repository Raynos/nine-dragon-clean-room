// The picture of somebody who is carried is made in a level frame that goes along with him: then cloth, feet, blood and sparks
// need not know how fast he goes. `Into` takes a place, a way or a turn out of the world and into such a frame.
import type { Vec } from '../core/hook';
import type { Pose, Rides } from '../core/rides';
import { angDiff } from '../core/rng';

export class Into {
  yaw = 0; private c = 1; private s = 0; private o: Pose = { x: 0, y: 0, z: 0, yaw: 0, rot: { x: 0, y: 0, z: 0, w: 1 } };
  set(p: Pose): this { this.o = p; this.yaw = p.yaw; this.c = Math.cos(p.yaw); this.s = Math.sin(p.yaw); return this; }
  dir(v: Vec): Vec { return { x: v.x * this.c - v.z * this.s, y: v.y, z: v.x * this.s + v.z * this.c }; }
  at(p: Vec): Vec { return this.dir({ x: p.x - this.o.x, y: p.y - this.o.y, z: p.z - this.o.z }); }
}

const level = (x: number, y: number, z: number, yaw: number): Pose => ({ x, y, z, yaw, rot: { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) } });
/** The frame that goes along with whatever carries him, and stands still while nothing does. It never jumps: getting on or off changes only how it goes on */
export class Along {
  now: Pose = level(0, 0, 0, 0); before: Pose = this.now;
  constructor(private readonly rides: Rides) {}
  /** once a tick, after the rides */
  tick(): void {
    this.before = this.now; const on = this.rides.carrying; if (!on || on.aboard === null) return;
    const { prev: a, pose: b } = on.cars[on.aboard], { now: f } = this, by = angDiff(a.yaw, b.yaw), c = Math.cos(by), s = Math.sin(by), x = f.x - a.x, z = f.z - a.z;
    this.now = level(b.x + x * c + z * s, f.y + b.y - a.y, b.z - x * s + z * c, f.yaw + by);
  }
  between(k: number): Pose { const { before: a, now: b } = this; return level(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k, a.z + (b.z - a.z) * k, a.yaw + angDiff(a.yaw, b.yaw) * k); }
}

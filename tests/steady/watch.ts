// Watches a lens from picture to picture, and measures what an eye calls a jolt: not that it moves fast, but how much its speed
// changes from one picture to the next. What the player's own thumb turned is taken out first: that is never a fault.
import type { SpringCamera } from '../../src/actors/camera';
import type { Vec } from '../../src/core/hook';
import { G_PLATFORM, G_SHELL, G_WORLD, type Physics } from '../../src/core/physics';
import { angDiff } from '../../src/core/rng';

export interface Jolt { /** s */ t: number; /** m/s the lens's speed changed by; rad/s that of the way it looks */ move: number; turn: number; what: string; /** a wall came between, now or in the picture before */ wall: boolean; /** one is coming, and it hurries in */ hurry: boolean; /** m/s */ speed: number; /** m it was pulled in this picture: how far it went, or how far against him, whichever is less (he dashes and it stands: no pull; it goes with him: none) */ step: number }
/** pulled so far in one picture (m), it is a cut to whoever watches, wall or no wall */
export const CUT = 0.25;
export class Watch {
  readonly jolts: Jolt[] = [];
  frames = 0;
  /** pictures with the lens so near something solid that the picture cuts it open: 8 cm where the picture begins 10 cm before the lens, and in proportion */
  inside = 0;
  /** pushed one way and straight back, and again within a tenth of a second: a rattle. (Once is only the end of speeding up.) */
  rattles = 0;
  /** walls that came between, each once, however long it slid along it */
  walls = 0;
  /** those of them that pulled it so far in one picture that whoever watches sees a cut. (Not where he himself went as far in a picture, now or in the half second before: a fall, a vault, and the water or the ground that ends them) */
  cuts = 0;
  private push: Vec = { x: 0, y: 0, z: 0 };
  /** pictures in which something stood between him and it, and was cut away */
  through = 0;
  /** the longest of those spells (s) */
  longest = 0;
  private spell = 0;
  /** of those pictures: he is not to be seen all the same */
  hid = 0;
  private was: { eye: Vec; hub: Vec; yaw: number; pitch: number; v: Vec; yv: number; pv: number; n: number } | null = null;
  private thumb = { yaw: 0, pitch: 0 };
  private t = 0;
  private back = -1;
  private cutAt = -1;
  private pulled = 0;
  private went: { t: number; far: number }[] = [];
  private hurried = false;
  constructor(readonly cam: SpringCamera) {
    const turn = cam.turn.bind(cam);
    cam.turn = (dx, dy) => { const { yaw, pitch } = cam; turn(dx, dy); this.thumb.yaw += angDiff(yaw, cam.yaw); this.thumb.pitch += cam.pitch - pitch; };
  }
  /** the picture jumps here, and is meant to */
  cut(): void { this.was = null; }
  /** once a picture, after the camera has moved; `dt`: how long after the last */
  see(dt: number, hub: Vec, what: string, phys: Physics): void {
    const { eye, look } = this.cam, { was, thumb } = this;
    this.frames++; this.t += dt;
    if (this.cam.behind) {
      this.through++; this.spell += dt; this.longest = Math.max(this.longest, this.spell);
      // (his head or his chest, from where the picture begins)
      const clear = (p: Vec): boolean => { const b = this.cam.begins(p), x = b.x - p.x, y = b.y - p.y, z = b.z - p.z, l = Math.hypot(x, y, z); return l < 0.3 || !phys.cast(p.x, p.y, p.z, x / l, y / l, z / l, l, G_WORLD | G_SHELL | G_PLATFORM); };
      if (!clear(hub) && !clear({ x: hub.x, y: hub.y - 0.4, z: hub.z })) this.hid++;
    } else this.spell = 0;
    if (!this.cam.behind && phys.holds(0.8 * Math.min(0.1, this.cam.near), eye, G_WORLD | G_SHELL | G_PLATFORM)) this.inside++;
    const v = { x: 0, y: 0, z: 0 }; let yv = 0, pv = 0;
    if (was) {
      const yaw = thumb.yaw, pitch = thumb.pitch;
      // where the thumb alone would have taken it: round the look point, and then up or down over it, in the plane it looks in
      const h = was.hub, x0 = was.eye.x - h.x, y0 = was.eye.y - h.y, z0 = was.eye.z - h.z, to = was.yaw + yaw, back = { x: Math.sin(to), z: Math.cos(to) };
      const x1 = x0 * Math.cos(yaw) + z0 * Math.sin(yaw), z1 = z0 * Math.cos(yaw) - x0 * Math.sin(yaw), out = x1 * back.x + z1 * back.z, aside = x1 * back.z - z1 * back.x;
      const far = Math.hypot(out, y0), up = Math.atan2(y0, out) - pitch, o = far * Math.cos(up);
      v.x = (eye.x - h.x - back.x * o - back.z * aside) / dt; v.y = (eye.y - h.y - far * Math.sin(up)) / dt; v.z = (eye.z - h.z - back.z * o + back.x * aside) / dt;
      yv = (angDiff(was.yaw, look.yaw) - yaw) / dt; pv = (look.pitch - was.pitch - pitch) / dt;
      const p = { x: v.x - was.v.x, y: v.y - was.v.y, z: v.z - was.v.z }, l = Math.hypot(p.x, p.y, p.z), q = Math.hypot(this.push.x, this.push.y, this.push.z);
      if (was.n > 1 && l > 0.5 && q > 0.5 && p.x * this.push.x + p.y * this.push.y + p.z * this.push.z < -0.7 * l * q) { if (this.t - this.back < 0.101) this.rattles++; this.back = this.t; }
      this.push = p;
      if (this.cam.behind && !this.pulled) this.walls++;
      if (was.n > 0) this.jolts.push({ t: this.t, move: Math.hypot(v.x - was.v.x, v.y - was.v.y, v.z - was.v.z), turn: Math.hypot(yv - was.yv, pv - was.pv), what, wall: false, hurry: this.cam.steady.hurried || this.hurried, speed: Math.max(Math.hypot(v.x, v.y, v.z), Math.hypot(was.v.x, was.v.y, was.v.z)), step: Math.min(Math.hypot(v.x - (hub.x - was.hub.x) / dt, v.y - (hub.y - was.hub.y) / dt, v.z - (hub.z - was.hub.z) / dt), Math.hypot(v.x, v.y, v.z)) * dt });
    }
    if (was) this.went.push({ t: this.t, far: Math.hypot(hub.x - was.hub.x, hub.y - was.hub.y, hub.z - was.hub.z) });
    while (this.went.length && this.went[0].t < this.t - 0.5) this.went.shift();
    if ((this.cam.behind || this.cam.steady.hurried) && this.jolts.length && this.jolts.at(-1)!.step > Math.max(CUT, ...this.went.map((w) => w.far))) { if (this.t - this.cutAt > 0.25) this.cuts++; this.cutAt = this.t; }
    this.was = { eye: { ...eye }, hub: { ...hub }, yaw: look.yaw, pitch: look.pitch, v, yv, pv, n: (was?.n ?? -1) + 1 };
    this.hurried = this.cam.steady.hurried;
    this.pulled = this.cam.behind ? 2 : Math.max(0, this.pulled - 1);
    thumb.yaw = thumb.pitch = 0;
  }
}

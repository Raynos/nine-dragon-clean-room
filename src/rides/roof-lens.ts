// The lens on the roof of a train (row K28): the fight's own camera, held level with what is coming, and down under every beam
// with him. No three.js: the page draws through it, and tests/rides/clear.test.ts looks through the very same one.
import type { SpringCamera } from '../actors/camera';
import type { Framing } from '../combat/framing';
import type { Vec } from '../core/hook';
import type { Pose } from '../core/rides';
import { angDiff, clamp, damp } from '../core/rng';
import { Into } from './frame';
import type { Rider, Run } from './run';
import { room } from './clear';
import { alongAt, carAt } from './train';

/** no steeper than this (rad), no higher than this over his shoulder (m), so far out, and to one side so that whoever he fights shows past him */
export const LENS = { steep: -0.2, rise: 0.25, boom: 1.12, side: 0.35, /** and over his soles as a beam goes by (m) */ under: 0.78, /** he stays within this share of the picture */ keep: 0.72 } as const;

export class RoofLens {
  /** in the frame that goes along (Frame): where he is, the lens, and how it is turned */
  readonly here: Vec; readonly eye: Vec = { x: 0, y: 0, z: 0 }; readonly turned = { pitch: 0, yaw: 0, roll: 0 };
  /** that frame, in this picture */
  mine: Pose;
  readonly now = new Into(); readonly mid = new Into();
  private readonly was: Vec; private readonly wasIn = new Into(); private readonly feet: Vec;
  private ticked = false; private roll = 0; private rattle = 0; private dip = 0;
  constructor(readonly run: Run, readonly cam: SpringCamera, readonly framing: Framing, readonly rider: Rider | null) {
    const { pos } = run.hero; this.was = { ...pos }; this.feet = { ...pos }; this.here = { x: 0, y: 0, z: 0 }; this.mine = run.frame.now;
  }
  /** before a tick: from here to where he is after it is one picture's way */
  before(): void { Object.assign(this.was, this.run.hero.pos); this.wasIn.set(this.run.frame.now); this.ticked = true; }
  /** `k`: so far between the last tick and this one */
  update(dt: number, k: number, aspect: number, move?: { x: number; y: number }): void {
    const { run, cam, framing, rider, here, feet, eye, now, mid } = this, { hero, fight, passing, ride, frame, course } = run, mine = (this.mine = frame.between(k)); now.set(frame.now); mid.set(mine);
    const a = this.ticked ? this.wasIn.set(frame.before).at(this.was) : now.at(hero.pos), b = now.at(hero.pos), far = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) > 2.5;
    for (const i of ['x', 'y', 'z'] as const) here[i] = far ? b[i] : a[i] + (b[i] - a[i]) * k;
    // (and that place in the world, for the lens, which goes through the world)
    { const c = Math.cos(mine.yaw), s = Math.sin(mine.yaw); feet.x = mine.x + here.x * c + here.z * s; feet.y = mine.y + here.y; feet.z = mine.z - here.x * s + here.z * c; }
    const v = ride.v, fast = clamp(v / 21, 0, 1), lean = course.bank(run.at);
    // (a rider's own thumb: only to find an iron, and to look ahead when there is nobody left. The rest is the fight's own camera, as for somebody who leaves it alone)
    if (rider) { const off = !!passing.slip, alone = !fight.fighting && !off, to = alone ? mine.yaw + Math.PI : rider.look.yaw, k2 = off ? 7 : alone ? 1.2 : 0; cam.yaw += clamp(angDiff(cam.yaw, to) * (1 - Math.exp(-k2 * dt)), -4 * dt, 4 * dt); cam.pitch = damp(cam.pitch, off ? clamp(rider.look.pitch, -0.5, 0.5) : -0.15, 4, dt); }
    cam.riding = true; cam.speedFov = damp(cam.speedFov, 7 * fast + (passing.slip ? 5 : 0), 2, dt); framing.update(dt, feet, aspect);
    // (level with what is coming: on a roof this narrow the fight would be looked at from over his hat, and there would be no beam in the picture until it was there)
    { const { shot } = cam, most = LENS.steep - cam.pitch; if (!passing.slip) { shot.tilt = Math.max(shot.tilt, Math.min(0, most)); shot.rise = Math.min(shot.rise, LENS.rise); shot.boom = Math.max(shot.boom, LENS.boom); if (aspect >= 1) shot.side = LENS.side * clamp((cam.arm - 1.4) / 2.2, 0, 1); } }
    // (between walls a lens out to one side has no room, and an arm that is cut short shows his hat: it turns along the train, as far as it must)
    if (cam.handsOff > 0.3 || rider) { const { i, l } = carAt(ride, feet), wall = room(course, alongAt(ride, i, l.z)), off = angDiff(ride.cars[i].pose.yaw, cam.yaw), out = Math.sin(off), free = Math.max(0.3, out > 0 ? wall.left - l.x : wall.right + l.x), most = Math.asin(clamp(free / Math.max(1, cam.boom(aspect)), 0, 1));
      if (Math.abs(out) > Math.sin(most)) { const to = Math.sign(out) * (Math.cos(off) > 0 ? most : Math.PI - most); cam.ease(clamp(angDiff(off, to) * (1 - Math.exp(-12 * dt)), -6 * dt, 6 * dt)); } }
    // the rails under it all: small and quick, and none of it turns the picture
    this.rattle += dt * v; const jolt = Math.max(0, 1 - ((this.rattle % 11) / 11) * 9) * fast;
    cam.update(dt, feet, aspect, undefined, move);
    Object.assign(eye, mid.at(cam.eye)); this.roll = damp(this.roll, -lean * 0.3 * Math.cos(cam.look.yaw - mine.yaw - Math.PI), 2.5, dt);
    // it goes under every beam too: down by the time that it goes over him (or it would go by between them), and up once it is behind the lens
    const at = carAt(ride, cam.eye), own = alongAt(ride, at.i, at.l.z); const lead = clamp((run.at - own) / Math.max(4, v), 0, 0.6); let k2 = 0; if (!passing.slip) for (const x of course.beams) { const t = (x.s - own) / Math.max(4, v); if (t > -0.3 && t < lead + 0.42) k2 = Math.max(k2, t > lead ? 1 - ((t - lead) / 0.42) ** 2 : t > 0 ? 1 : 1 - (t / 0.3) ** 2); }
    this.dip = damp(this.dip, k2, 16, dt); const over = eye.y - (here.y + LENS.under); if (over > 0) eye.y -= over * Math.min(1, this.dip * 1.1);
    // and between the walls: they are not solid, so nothing else holds it (the arm would put it into the rock on the low side of a bend)
    this.held(own); eye.y += cam.shakes * 0.006 * jolt;
    Object.assign(this.turned, { pitch: cam.look.pitch + this.dip * 0.16, yaw: cam.look.yaw - mine.yaw, roll: cam.roll + this.roll * Math.min(1, cam.shakes) });
    // wherever it had to go, he is in the picture: as he comes to the edge of it, it turns with him. (Not while he is beside the train and looks for something to hook)
    if (!passing.slip) {
      const { turned: t } = this, dx = here.x - eye.x, dz = here.z - eye.z, flat = Math.hypot(dx, dz), tv = Math.tan((cam.fov * Math.PI) / 360), wide = Math.atan(tv * aspect) * LENS.keep, tall = Math.atan(tv) * LENS.keep;
      const aside = angDiff(t.yaw, Math.atan2(-dx, -dz)), up = Math.atan2(here.y + 1 - eye.y, flat) - t.pitch; if (Math.abs(aside) > wide) t.yaw += aside - Math.sign(aside) * wide; if (Math.abs(up) > tall) t.pitch += up - Math.sign(up) * tall;
    }
  }
  private held(s: number): void {
    const { run, eye, mid } = this, c = run.course, e = this.stands, i = clamp(s, 1, c.points.length - 2), k = Math.floor(i), p = c.points[k], q = c.points[k + 1], u = i - k, l = Math.hypot(q.x - p.x, q.z - p.z) || 1, lx = (q.z - p.z) / l, lz = -(q.x - p.x) / l, bank = c.bank(s);
    const wall = room(c, s), ox = e.x - (p.x + (q.x - p.x) * u), oy = e.y - (p.y + (q.y - p.y) * u), oz = e.z - (p.z + (q.z - p.z) * u), side = ox * lx + oz * lz, co = Math.cos(bank), si = Math.sin(bank), x = side * co + oy * si, y = oy * co - side * si;
    const X = clamp(x, -wall.right, wall.left), Y = Math.min(y, wall.top), dx = X - x, dy = Y - y; if (!dx && !dy) return;
    const out = dx * co - dy * si, by = mid.dir({ x: out * lx, y: dx * si + dy * co, z: out * lz }); eye.x += by.x; eye.y += by.y; eye.z += by.z;
  }
  /** the lens in the world */
  get stands(): Vec { const { mine, eye } = this, c = Math.cos(mine.yaw), s = Math.sin(mine.yaw); return { x: mine.x + eye.x * c + eye.z * s, y: mine.y + eye.y, z: mine.z - eye.x * s + eye.z * c }; }
  /** and he */
  get his(): Vec { return this.feet; }
}

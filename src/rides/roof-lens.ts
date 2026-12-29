// The lens on the roof of a train (row K28): the fight's own camera, held level with what is coming, and down under every beam
// with him. No three.js: the page draws through it, and tests/rides/clear.test.ts looks through the very same one.
import type { SpringCamera } from '../actors/camera';
import type { Framing } from '../combat/framing';
import type { Vec } from '../core/hook';
import type { Pose } from '../core/rides';
import type { Foe } from '../foes/foe';
import { angDiff, clamp, damp } from '../core/rng';
import { Into } from './frame';
import type { Rider, Run } from './run';
import { CLEAR, room } from './clear';
import { alongAt, CAR, carAt } from './train';

/** no steeper than this (rad), no higher than this over his shoulder (m), so far out, and to one side so that whoever he fights shows past him */
export const LENS = { steep: -0.2, rise: 0.25, boom: 1.12, side: 0.35, /** and over his soles as a beam goes by (m) */ under: 0.78, /** he stays within this share of the picture */ keep: 0.72, beside: 0.9,
  /** A beam that comes is seen: from so long before it (s) the lens looks along the train, no further from it than so (rad), nor than this share of half the picture's width, and is there within about half a second */
  soon: 2.1, along: 0.5, within: 0.5,
  /** on an upright phone it stands so much further off in a bend, or who he fights is beside the picture */
  bend: 1.22, /** and whoever stands between it and him is so far from its middle, of half its width */ past: 0.42,
  /** whoever fights him from so near (m) is within this share of the picture, and the way to the next beam within that one */
  near: 4.2, foe: 0.8, way: 0.86, /** an upright picture steps back by up to this share, if the two stand further apart than it is wide */ apart: 0.6,
  /** If the two of them still have no room in it, across the train between two walls, where the arm is short: it goes round until it looks along the train, so near to that (rad), with that one beyond him, for so long at least (s), so fast (rad/s) */
  line: 0.3, stays: 1.2, round: 4 } as const;

export class RoofLens {
  /** in the frame that goes along (Frame): where he is, the lens, and how it is turned */
  readonly here: Vec; readonly eye: Vec = { x: 0, y: 0, z: 0 }; readonly turned = { pitch: 0, yaw: 0, roll: 0 };
  /** that frame, in this picture */
  mine: Pose;
  readonly now = new Into(); readonly mid = new Into();
  private readonly was: Vec; private readonly wasIn = new Into(); private readonly feet: Vec;
  /** One man against one: the lens over his shoulder (combat/framing.ts), so that the big one doesn't stand before him. Not while a beam comes, nor beside the train */
  duel = false; private quiet = 0; private past = 0;
  private ticked = false; private roll = 0; private rattle = 0; private dip = 0; private side = 0; private kept = 0; private toward = 0; private apart = 0; private full = 0; private front = 1;
  constructor(readonly run: Run, readonly cam: SpringCamera, readonly framing: Framing, readonly rider: Rider | null) {
    const { pos } = run.hero; this.was = { ...pos }; this.feet = { ...pos }; this.here = { x: 0, y: 0, z: 0 }; this.mine = run.frame.now;
  }
  /** before a tick: from here to where he is after it is one picture's way */
  before(): void { Object.assign(this.was, this.run.hero.pos); this.wasIn.set(this.run.frame.now); this.ticked = true; }
  /** The beam and the recovery hook need the third-person view. Leave the
   * hand free for the same duck, brace or catch as on the first ride. */
  get freeHands(): string {
    const { passing, hero } = this.run;
    if (passing.slip) return 'Catch the train with the hook first.';
    if (passing.low || (passing.due(hero.pos)?.t ?? Infinity) < LENS.soon) return 'Low beam. Dodge to duck.';
    return '';
  }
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
    cam.riding = true; cam.speedFov = damp(cam.speedFov, 7 * fast + (passing.slip ? 5 : 0), 2, dt); let next = Infinity, last = Infinity; for (const x of course.beams) { if (x.s > run.at) next = Math.min(next, (x.s - run.at) / Math.max(4, v)); else last = Math.min(last, (run.at - x.s) / Math.max(4, v)); }
    // (it begins again half a second after a beam, and lasts till the next is in sight: not worth it for less than a second)
    this.quiet = next > LENS.soon + (framing.duel ? 0 : 1) && last > 0.5 ? this.quiet + dt : 0; framing.duel = this.duel && !passing.slip && ride.aboard !== null && this.quiet > 0; const asIs = cam.yaw; framing.update(dt, feet, aspect); const turns = angDiff(asIs, cam.yaw);
    // (level with what is coming: on a roof this narrow the fight would be looked at from over his hat, and there would be no beam in the picture until it was there)
    { const { shot } = cam, most = LENS.steep - cam.pitch; if (!passing.slip && !framing.duel) { shot.tilt = Math.max(shot.tilt, Math.min(0, most)); shot.rise = Math.min(shot.rise, LENS.rise); shot.boom = Math.max(shot.boom, LENS.boom * (aspect < 1 ? 1 + (LENS.bend - 1) * clamp(Math.abs(lean) / 0.04, 0, 1) : 1) * (1 + this.apart)); if (aspect >= 1) shot.side = LENS.side * clamp((cam.arm - 1.4) / 2.2, 0, 1); } }
    // (the next beam: along the train, a little from the side, and on the side where the nearest of them does not stand before him)
    let t = Infinity; if (!cam.aims && (cam.handsOff > 0.3 || rider) && !passing.slip) {
      for (const x of course.beams) if (x.s > run.at) t = Math.min(t, (x.s - run.at) / Math.max(4, v));
      this.kept += dt; if (t > LENS.soon) this.side = 0;
      else {
        const back = ride.cars[carAt(ride, feet).i].pose.yaw + Math.PI, off = angDiff(back, cam.yaw);
        // (and it changes sides when he has come round between them, but not twice in a second, nor with the beam at hand)
        let along = 0; { let near = 5, at = -off; for (const f of fight.foes) { const x = f.pos.x - feet.x, z = f.pos.z - feet.z, d = Math.hypot(x, z); if (f.alive && d < near) { near = d; at = angDiff(back, Math.atan2(x, z)); } }
          // (one who stands close to him and on this side of him: further round, so that they are side by side. An upright picture is so narrow that he fills the middle of it from further off)
          const tall = aspect < 1, close = near < (tall ? 3.5 : 2) && Math.abs(at) < 0.9 ? (tall ? 1.6 : 1) : 0; along = Math.min(LENS.along + 0.12 * close, Math.atan(Math.tan((cam.fov * Math.PI) / 360) * aspect) * (LENS.within + 0.25 * close)); const over = at * this.side > 0 && Math.abs(at) < 0.8 && near < 3.5 && this.kept > 1 && t > 0.7;
          if (!this.side || over) { this.side = over ? -this.side : Math.abs(off) > along && Math.abs(off) < 2 ? Math.sign(off) : at > 0 ? -1 : 1; this.kept = 0; } }
        const to = Math.abs(off) <= along && Math.sign(off) === this.side ? off : this.side * along; // (the fight's own camera would turn it back all the while, and on a tall picture as fast as this turns it: until the beam is by, it may not)
        cam.ease(clamp(angDiff(off, to) * (1 - Math.exp(-9 * dt)), -5 * dt, 5 * dt) - turns * clamp((LENS.soon - t) / 0.3, 0, 1));
      }
    }
    // (the two of them had no room in the picture: along the train the arm is as long as it can be, and they stand one behind the other. A beam at hand comes first)
    this.full = Math.max(0, this.full - dt);
    if (!cam.aims && this.full > 0 && t > LENS.soon + (this.front > 0 ? 0 : 1) && !framing.duel && !passing.slip && (cam.handsOff > 0.3 || rider)) {
      const off = angDiff(ride.cars[carAt(ride, feet).i].pose.yaw + (this.front > 0 ? Math.PI : 0), cam.yaw), to = clamp(off, -LENS.line, LENS.line);
      cam.ease(clamp(angDiff(off, to) * (1 - Math.exp(-8 * dt)), -LENS.round * dt, LENS.round * dt) - turns * Math.min(1, this.full / 0.4));
    }
    // (between walls a lens out to one side has no room, and an arm that is cut short shows his hat: it turns along the train, as far as it must)
    if (!cam.aims && (cam.handsOff > 0.3 || rider)) { const { i, l } = carAt(ride, feet), wall = room(course, alongAt(ride, i, l.z)), off = angDiff(ride.cars[i].pose.yaw, cam.yaw), out = Math.sin(off), free = Math.max(0.3, out > 0 ? wall.left - l.x : wall.right + l.x), most = Math.asin(clamp(free / Math.max(1, cam.boom(aspect)), 0, 1));
      if (Math.abs(out) > Math.sin(most)) { const back = this.full > 0 ? this.front < 0 : Math.cos(off) > 0, to = Math.sign(out) * (back && t > LENS.soon ? most : Math.PI - most); /* (`off` is from the coach's front here: while a beam comes it never ends up looking back) */ cam.ease(clamp(angDiff(off, to) * (1 - Math.exp(-12 * dt)), -6 * dt, 6 * dt)); } }
    // the rails under it all: small and quick, and none of it turns the picture
    this.rattle += dt * v; const jolt = Math.max(0, 1 - ((this.rattle % 11) / 11) * 9) * fast;
    { const p = ride.cars[carAt(ride, feet).i].pose; cam.update(dt, framing.hangs(feet, dt, { x: Math.sin(p.yaw) * v, z: Math.cos(p.yaw) * v }), aspect, undefined, move); }
    Object.assign(eye, mid.at(cam.eye)); this.roll = damp(this.roll, -lean * 0.3 * Math.cos(cam.look.yaw - mine.yaw - Math.PI), 2.5, dt);
    // it goes under every beam too: down by the time that it goes over him (or it would go by between them), and up once it is behind the lens
    const at = carAt(ride, cam.eye), own = alongAt(ride, at.i, at.l.z); const lead = clamp((run.at - own) / Math.max(4, v), 0, 0.6); let k2 = 0; if (!passing.slip) for (const x of course.beams) { const t = (x.s - own) / Math.max(4, v); if (t > -0.3 && t < lead + 0.42) k2 = Math.max(k2, t > lead ? 1 - ((t - lead) / 0.42) ** 2 : t > 0 ? 1 : 1 - (t / 0.3) ** 2); }
    this.dip = damp(this.dip, k2, 16, dt); const over = eye.y - (here.y + LENS.under); if (over > 0) eye.y -= over * Math.min(1, this.dip * 1.1);
    // and between the walls: they are not solid, so nothing else holds it (the arm would put it into the rock on the low side of a bend)
    this.held(own); eye.y += cam.shakes * 0.006 * jolt;
    Object.assign(this.turned, { pitch: cam.look.pitch + this.dip * 0.16, yaw: cam.look.yaw - mine.yaw, roll: cam.roll + this.roll * Math.min(1, cam.shakes) });
    // (between two walls the lens cannot go round somebody who stands before him, and an upright picture is all middle: so it looks a little past that one, to his side)
    {
      const { turned: t } = this, half = Math.atan(Math.tan((cam.fov * Math.PI) / 360) * aspect), own = Math.hypot(here.x - eye.x, here.z - eye.z), his = Math.atan2(eye.x - here.x, eye.z - here.z); let past = 0;
      if (aspect < 1 && !framing.duel && !passing.slip) for (const f of fight.foes) { if (!f.alive) continue; const q = mid.at(f.pos), d = Math.hypot(q.x - eye.x, q.z - eye.z); if (d > own || d < 0.1) continue; const at = Math.atan2(eye.x - q.x, eye.z - q.z), off = angDiff(at, t.yaw), side = angDiff(at, his) < 0 ? -1 : 1, more = LENS.past * half - off * side; if (more > 0 && Math.abs(off) < LENS.past * half && more > Math.abs(past)) past = more * side; }
      this.past = damp(this.past, past, 7, dt); t.yaw += this.past;
    }
    // (one who stands beside him, close: along the train, or past somebody, he would be out of the picture while he strikes. It turns to him, as far as the two of them and the next beam have room in it)
    {
      const { turned: t2 } = this, half = Math.atan(Math.tan((cam.fov * Math.PI) / 360) * aspect), foe = passing.slip ? null : this.close(); let to = 0, apart = 0;
      if (foe) {
        const q = mid.at(foe.pos), off = angDiff(t2.yaw, Math.atan2(eye.x - q.x, eye.z - q.z)), his = angDiff(t2.yaw, Math.atan2(eye.x - here.x, eye.z - here.z)); to = off - clamp(off, -LENS.foe * half, LENS.foe * half);
        if (t < LENS.soon) { const way = angDiff(t2.yaw, ride.cars[carAt(ride, feet).i].pose.yaw + Math.PI - mine.yaw); if (Math.abs(way) < LENS.way * half) to = clamp(to, way - LENS.way * half, way + LENS.way * half); }
        // (once it looks along the train on one side of them it stays there: he may step past Tao meanwhile)
        const both = Math.abs(angDiff(off, his)) / ((LENS.foe + LENS.keep) * half); if (both > 1 && (aspect >= 1 || (1 + this.apart) * both - 1 > LENS.apart)) { if (this.full <= 0) { const c = ride.cars[carAt(ride, feet).i].pose, along = (foe.pos.x - feet.x) * Math.sin(c.yaw) + (foe.pos.z - feet.z) * Math.cos(c.yaw); this.front = along > 0 ? 1 : -1; } this.full = LENS.stays; }
        const wide = LENS.keep * half; if (aspect < 1) apart = clamp(((1 + this.apart) * Math.abs(angDiff(off, his))) / ((LENS.foe + LENS.keep) * half) - 1, 0, LENS.apart); if (Math.abs(his) < Math.PI / 2) to = clamp(to, his - wide, his + wide);
      }
      this.apart = damp(this.apart, apart, apart > this.apart ? 6 : 1.5, dt); this.toward = damp(this.toward, to, 14, dt); t2.yaw += this.toward;
    }
    // wherever it had to go, he is in the picture: as he comes to the edge of it, it turns with him. (Beside the train, looking for something to hook, he may be nearer the edge of it, and no further)
    {
      const share = passing.slip ? LENS.beside : LENS.keep;
      const { turned: t } = this, dx = here.x - eye.x, dz = here.z - eye.z, flat = Math.hypot(dx, dz), tv = Math.tan((cam.fov * Math.PI) / 360), wide = Math.atan(tv * aspect) * share, tall = Math.atan(tv) * share;
      const aside = angDiff(t.yaw, Math.atan2(-dx, -dz)), up = Math.atan2(here.y + 1 - eye.y, flat) - t.pitch; if (Math.abs(aside) > wide) t.yaw += aside - Math.sign(aside) * wide; if (Math.abs(up) > tall) t.pitch += up - Math.sign(up) * tall;
    }
  }
  /** who fights him from close by: the one that warns before all others, else the nearest */
  private close(): Foe | null {
    const { fight, hero } = this.run; let best: Foe | null = null, least = Infinity;
    for (const f of fight.foes) { if (!f.alive || !f.open) continue; const d = Math.hypot(f.pos.x - hero.pos.x, f.pos.z - hero.pos.z); if (d > LENS.near) continue; const cost = d - (fight.director.tells.some((q) => q.foe === f && !q.struck) ? 10 : 0); if (cost < least) { least = cost; best = f; } }
    return best;
  }
  private held(s: number): void {
    const { run, eye, mid } = this, c = run.course, e = this.stands, i = clamp(s, 1, c.points.length - 2), k = Math.floor(i), p = c.points[k], q = c.points[k + 1], u = i - k, l = Math.hypot(q.x - p.x, q.z - p.z) || 1, lx = (q.z - p.z) / l, lz = -(q.x - p.x) / l, bank = c.bank(s);
    const wall = room(c, s), ox = e.x - (p.x + (q.x - p.x) * u), oy = e.y - (p.y + (q.y - p.y) * u), oz = e.z - (p.z + (q.z - p.z) * u), side = ox * lx + oz * lz, co = Math.cos(bank), si = Math.sin(bank), x = side * co + oy * si, y = oy * co - side * si;
    const { side: far, up } = CLEAR.lens, X = clamp(x, -Math.min(wall.right, far), Math.min(wall.left, far)), Y = Math.min(y, wall.top, CAR.roof + up), dx = X - x, dy = Y - y; if (!dx && !dy) return;
    const out = dx * co - dy * si, by = mid.dir({ x: out * lx, y: dx * si + dy * co, z: out * lz }); eye.x += by.x; eye.y += by.y; eye.z += by.z;
  }
  /** the lens in the world */
  get stands(): Vec { const { mine, eye } = this, c = Math.cos(mine.yaw), s = Math.sin(mine.yaw); return { x: mine.x + eye.x * c + eye.z * s, y: mine.y + eye.y, z: mine.z - eye.x * s + eye.z * c }; }
  /** and he */
  get his(): Vec { return this.feet; }
}

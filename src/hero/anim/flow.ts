// Whatever a body goes over to, it goes from the pose it was last seen in. Not by mixing two poses, which needs both and
// smears a blow: the moment something new begins, how far the new pose is from the one last shown is written down, and that
// difference is let die away on a spring while the new move runs on at its own speed underneath. The spring starts with the
// speed the body had, so nothing stops dead or starts at full speed; and it may be given more at any moment.
//
// The same spring takes up what a pose does by itself and no body could: a hand that is somewhere else from one picture to
// the next. A move may go as fast as it likes, but it has to get there: what is more than about twice as far as the step
// before is not shown, it is added to the difference.
//
// The trunk, the arms and the head are carried as turns of their bones, after the solve, so an elbow that would flip is
// carried too. The hips and the feet are carried before it, the feet in the world: one that stands stays where it stands.
import { Quaternion, Vector3 } from 'three/webgpu';
import type { Rig } from '../skeleton';
import type { Pose } from './pose';

type Side = 'L' | 'R';

const SIDES = ['L', 'R'] as const, TAU = Math.PI * 2;
const wrap = (a: number): number => a - TAU * Math.round(a / TAU);
/** how far a bone may turn, or a hip, a foot or a knee go, in a sixtieth of a second from rest (rad, m), and how many times as far as in the one before */
const PUSH = { turn: 0.015, tilt: 0.02, hips: 0.015, foot: 0.03, step: 0.085, pole: 0.04, toe: 0.2, more: 0.5, /** a bone in the first pictures of a blow */ blow: 0.2, on: 1.4 } as const;
/** a spring is 90% home after `SPAN / k` s */
const SPAN = 3.9;
/** a foot takes its time: a step, not a twitch */
const STEPS = 0.65;
/** and how fast one that has landed goes down the rest of the way, ankle and sole together (1/s) */
const LANDS = 40;
/** a foot that was up in his stride as a blow began, and is to push him off: how fast it comes down (1/s) */
const DROPS = 30;
/** so many pictures a blow has just begun */
const EARLY = 3;
/** how near the floor a foot has to be to stand on it (m) */
const LOW = 0.1;
const AHEAD = new Vector3(0, 0, 1), UP = new Vector3(0, 1, 0), _k = new Quaternion();
const _q = new Quaternion(), _r = new Quaternion(), _v = new Vector3(), _w = new Vector3(), _x = new Vector3();

/** `now` is the step a pose takes, `was` the one before. As much of it as a body can do becomes `was`; the rest is taken off `rest`, and what that was is returned */
function push(was: Vector3, now: Vector3, from: number, room: number, rest: Vector3 | null, more: number = PUSH.more): Vector3 {
  now.multiplyScalar(1 / room);
  const most = Math.max(from, more * was.length()), d = _x.subVectors(now, was).length();
  if (d <= most) { was.copy(now); return _x.set(0, 0, 0); }
  was.addScaledVector(_x, most / d); _x.subVectors(now, was).multiplyScalar(room);
  rest?.sub(_x);
  return _x;
}
/** a difference in metres or radians, dying away */
class Carry {
  readonly off = new Vector3(); readonly speed = new Vector3();
  /** the pose underneath in the last picture, what was shown of it and how fast that went, and the step the pose took */
  readonly raw = new Vector3(); readonly shown = new Vector3(); readonly went = new Vector3(); readonly step = new Vector3();
  get pace(): number { return this.step.length(); }
  constructor(private readonly from: number) {}
  /** a new move: all of the difference is carried, and the speed he had */
  take(to: Vector3): void { this.off.subVectors(this.shown, to); this.speed.copy(this.went); this.step.set(0, 0, 0); this.raw.copy(to); }
  /** the same move: what it does too fast is carried (`trust`: nothing is; `quick`: a step in a blow, which may be nearly as fast as one can be without being a jump) */
  watch(to: Vector3, room: number, trust: boolean, quick = false, stair = false): void {
    if (trust) { this.step.subVectors(to, this.raw).multiplyScalar(1 / room); this.raw.copy(to); return; }
    // push works on velocity per sixtieth. Over a pair of pictures a
    // swinging boot has twice as long to decelerate onto its tread.
    push(this.step, _v.subVectors(to, this.raw), quick ? PUSH.step * (stair ? room : 1) : this.from, room, this.off, quick ? 1.3 : PUSH.more);
    this.raw.copy(to);
  }
  ease(k: number, dt: number): void {
    const e = Math.exp(-k * dt), { off, speed } = this;
    _w.copy(speed).addScaledVector(off, k);
    off.addScaledVector(_w, dt).multiplyScalar(e); speed.addScaledVector(_w, -k * dt).multiplyScalar(e);
  }
  show(to: Vector3, dt: number): void { if (dt > 0) this.went.subVectors(to, this.shown).multiplyScalar(1 / dt); this.shown.copy(to); }
  rest(to: Vector3): void { this.off.set(0, 0, 0); this.speed.set(0, 0, 0); this.went.set(0, 0, 0); this.step.set(0, 0, 0); this.raw.copy(to); this.shown.copy(to); }
}
/** a turn as a vector: round it, by so much (the short way) */
function turnOf(q: Quaternion, out: Vector3): Vector3 {
  const f = q.w < 0 ? -1 : 1, s = Math.hypot(q.x, q.y, q.z);
  return s < 1e-7 ? out.set(0, 0, 0) : out.set(q.x, q.y, q.z).multiplyScalar((f * 2 * Math.atan2(s, Math.abs(q.w))) / s);
}
function byTurn(v: Vector3, out: Quaternion): Quaternion {
  const a = v.length(), k = a < 1e-7 ? 0 : Math.sin(a / 2) / a;
  return out.set(v.x * k, v.y * k, v.z * k, Math.cos(a / 2));
}
interface How { fresh: boolean; anew: boolean; trust: boolean; /** a blow has just begun */ blow?: boolean; k: number; dt: number }
/** the same for a bone */
class Bone {
  readonly off = new Vector3(); readonly speed = new Vector3(); readonly went = new Vector3(); readonly step = new Vector3();
  get pace(): number { return this.step.length(); }
  readonly raw = new Quaternion(); readonly shown = new Quaternion(); private readonly before = new Quaternion();
  constructor(readonly i: number) {}
  /** it was turned once more after go(): this is what was shown */
  keep(q: Quaternion, dt: number): void { this.shown.copy(q); if (dt > 0) turnOf(_q.copy(q).multiply(_r.copy(this.before).invert()), this.went).multiplyScalar(1 / dt); }
  /** this picture's turn `to` becomes what is shown */
  go(to: Quaternion, { fresh, anew, trust, blow, k, dt }: How, from: number): void {
    const { off, speed, went, step, raw, shown } = this, room = Math.max(1, dt * 60);
    if (dt > 0) this.before.copy(fresh ? to : shown);
    if (fresh) { raw.copy(to); shown.copy(to); off.set(0, 0, 0); speed.set(0, 0, 0); went.set(0, 0, 0); step.set(0, 0, 0); return; }
    if (!dt && !anew) { to.copy(shown); return; }
    if (anew) { turnOf(_q.copy(shown).multiply(_r.copy(to).invert()), off); speed.copy(went); step.set(0, 0, 0); }
    else {
      turnOf(_q.copy(to).multiply(_r.copy(raw).invert()), _v);
      if (trust) step.copy(_v).multiplyScalar(1 / room);
      else {
        const over = push(step, _v, blow ? PUSH.blow : from, room, null, blow ? PUSH.on : PUSH.more);
        // (the difference there was, on top of what is too much)
        if (over.lengthSq() > 0) turnOf(byTurn(off, _r).multiply(byTurn(over.negate(), _q)), off);
      }
    }
    raw.copy(to);
    const e = Math.exp(-k * dt);
    _w.copy(speed).addScaledVector(off, k);
    off.addScaledVector(_w, dt).multiplyScalar(e); speed.addScaledVector(_w, -k * dt).multiplyScalar(e);
    if (off.lengthSq() > 1e-10) to.premultiply(byTurn(off, _q));
    if (dt > 0) turnOf(_q.copy(to).multiply(_r.copy(shown).invert()), went).multiplyScalar(1 / dt);
    shown.copy(to);
  }
}

export class Flow {
  private readonly bones: Bone[];
  private readonly hips = new Carry(PUSH.hips); private readonly tilt = new Carry(PUSH.tilt);
  private readonly feet = { L: new Carry(PUSH.foot), R: new Carry(PUSH.foot) }; private readonly toes = { L: new Carry(PUSH.toe), R: new Carry(PUSH.toe) };
  /** how far from where it was meant to be a foot came down in this picture, in the world (m): whoever plants the feet puts it there */
  readonly set = { L: new Vector3(), R: new Vector3() };
  private readonly stood = { L: false, R: false }; private readonly down = { L: false, R: false };
  private readonly knees = { L: new Bone(-1), R: new Bone(-1) };
  /** where he stood in the last picture */
  private readonly at = new Vector3();
  /** pictures since something new began */ private young = 0;
  private fresh = true; private lowNew = false; private highNew = false; private k = SPAN / 0.1; private readonly v = new Vector3();

  constructor(rig: Rig) {
    const legs = /^(hips|thigh|shin|foot|toe|eye|lid|jaw)/;
    this.bones = rig.names.flatMap((n, i) => (legs.test(n) ? [] : [new Bone(i)]));
  }
  /** something new begins with this picture: over so long (s) */
  begin(span: number): void { this.young = 0; this.lowNew = this.highNew = true; this.k = SPAN / span; }
  /** he is somewhere else, or nobody has looked for a while: start from the next pose as it is */
  reset(): void { this.fresh = true; }
  /** The previous root, carried with the floor. Only travel across that
   *  floor belongs in the speed of a releasing foot. */
  carried(x: number, y: number, z: number): void { this.at.set(x, y, z); }

  /** before the solve: the hips and the feet, of somebody who stands at (x, y, z). `stands`: which feet hold the floor. `trust`: his feet and hands keep to something in the world, and go with it as fast as it goes. `same`: may a foot stay so far from where it was meant to come down? */
  lower(p: Pose, dt: number, x: number, y: number, z: number, facing: number, stands: Record<Side, boolean>, trust = false, quick = false, drops: Record<Side, boolean> | null = null, same: ((sd: Side, x: number, z: number) => boolean) | null = null, touchdown = false): void {
    const s = Math.sin(facing), c = Math.cos(facing), { v, at, k, fresh } = this, room = Math.max(1, dt * 60), anew = this.lowNew, held = !dt && !anew, how: How = { fresh, anew, trust, k, dt };
    const one = (r: Carry, sure = trust): Vector3 => {
      if (fresh) { r.rest(v); return v; }
      if (!dt && !anew) return v.copy(r.shown); // (held: the same picture, and he goes on afterwards at the speed he had)
      if (anew) r.take(v); else r.watch(v, room, sure);
      r.ease(k, dt); v.add(r.off); r.show(v, dt);
      return v;
    };
    // (all of it the way the world lies: a man turned round all at once comes round after it)
    v.set(c * p.hips.x + s * p.hips.z, p.hips.y, c * p.hips.z - s * p.hips.x); one(this.hips);
    p.hips.set(c * v.x - s * v.z, v.y, s * v.x + c * v.z);
    const { tilt } = this;
    const turned = p.hipsRot.y;
    v.copy(p.hipsRot); v.y += facing;
    if (!fresh) v.set(tilt.shown.x + wrap(v.x - tilt.shown.x), tilt.shown.y + wrap(v.y - tilt.shown.y), tilt.shown.z + wrap(v.z - tilt.shown.z));
    if (!fresh) tilt.raw.set(v.x + wrap(tilt.raw.x - v.x), v.y + wrap(tilt.raw.y - v.y), v.z + wrap(tilt.raw.z - v.z));
    one(tilt); p.hipsRot.set(v.x, v.y - facing, v.z);
    const { down } = this;
    for (const sd of SIDES) {
      const f = p.foot(sd), foot = this.feet[sd], toe = this.toes[sd], knee = this.knees[sd];
      // (in a held picture nobody comes down: he does in the next one)
      // (nor one that is still up in the air where he was last seen: it has to come down first)
      const holds = !fresh && stands[sd] && (this.stood[sd] || (!held && foot.shown.y - f.pos.y < LOW)), rolls = holds && this.stood[sd], set = this.set[sd].set(0, 0, 0); down[sd] = holds || (fresh && stands[sd]); // (one that stands only rolls over its ball: ankle and sole together, or the ball goes over the floor)
      if (holds) { // (he moves on, the foot does not: so it is as far behind him as he went)
        v.set(at.x - x, at.y - y, at.z - z); foot.shown.add(v); foot.raw.add(v);
        if (this.stood[sd]) foot.step.set(0, 0, 0); else foot.step.addScaledVector(v, -1 / room);
      }
      v.set(c * f.pos.x + s * f.pos.z, f.pos.y, c * f.pos.z - s * f.pos.x);
      if (fresh) foot.rest(v);
      else if (!dt && !anew) v.copy(foot.shown);
      else {
        if (anew) { foot.take(v); if (rolls) foot.speed.set(0, 0, 0); } else foot.watch(v, room, trust || rolls, quick, !!same);
        // (a foot that comes down stands where it was seen to come down, it does not go on over the floor to where it was meant)
        const landing = holds && !this.stood[sd];
        const missed = landing && same && !same(sd, foot.off.x, foot.off.z);
        if (landing && !missed) {
          set.set(foot.off.x, 0, foot.off.z); v.add(set); foot.raw.add(set); foot.off.sub(set); foot.speed.set(0, 0, 0);
          // He has already extended this knee during the approach.
          // Stop the boot with the floor and let the hip spring carry on.
          if (touchdown) foot.off.y = 0;
        }
        // If the old arc would carry him onto a different step, finish
        // that arc on impact instead of sliding across the riser.
        foot.ease(missed ? Math.max(k * STEPS, 96) : k * STEPS, dt);
        if (missed) foot.speed.set(0, 0, 0);
        if (!holds && drops?.[sd]) { const fall = Math.exp(-DROPS * dt); foot.off.y *= fall; foot.speed.y *= fall; }
        if (holds) { const down = Math.exp(-LANDS * dt); foot.off.y *= down; foot.speed.y *= down; toe.off.multiplyScalar(down); toe.speed.multiplyScalar(down); }
        // His previous boot may be a riser too high for `holds`, yet
        // already be at its target by the end of this swing. Anchor that
        // arrival now so the next rise cannot carry it over the edge.
        if (same && stands[sd] && !holds && foot.off.lengthSq() < .01 ** 2) {
          down[sd] = true;
          foot.speed.set(0, 0, 0);
        }
        v.add(foot.off); foot.show(v, dt);
        if (holds && dt > 0) foot.went.set(at.x - x, at.y - y, at.z - z).multiplyScalar(1 / dt);
        if (holds) foot.step.set(at.x - x, at.y - y, at.z - z).multiplyScalar(1 / room); // (seen from him it did go: when it is let go it may go on at that)
      }
      f.pos.set(c * v.x - s * v.z, v.y, s * v.x + c * v.z);
      v.set(f.pitch, f.yaw + facing, 0);
      if (!fresh) { v.y = toe.shown.y + wrap(v.y - toe.shown.y); toe.raw.y = v.y + wrap(toe.raw.y - v.y); }
      one(toe, trust || rolls); f.pitch = v.x; f.yaw = v.y - facing;
      // (which way a knee points, seen from the hips, as a turn. Carried as an arrow it went through nothing when it had to turn
      // about, and came out pointing backwards)
      _k.setFromUnitVectors(AHEAD, v.copy(f.pole).normalize().applyAxisAngle(UP, -turned));
      knee.go(_k, how, PUSH.pole);
      f.pole.copy(AHEAD).applyQuaternion(_k).applyAxisAngle(UP, p.hipsRot.y);
    }
    at.set(x, y, z); this.lowNew = false; if (!held || fresh) { this.stood.L = down.L; this.stood.R = down.R; }
  }

  /** After it: everything above the hips. `trust`: the hands keep to something in the world. `blow`: this move is known to have no jump in it (tests/hero/clips.test.ts), and is as fast as it
   *  means to be. But it may begin in the middle of another, or with him turned right round, which no clip knows of: so not in its first pictures */
  upper(local: Quaternion[], dt: number, trust = false, blow = false): void {
    const { fresh, k } = this, anew = this.highNew, early = blow && this.young < EARLY, how: How = { fresh, anew, trust: trust || (blow && !early), blow: early, k, dt }; if (dt > 0) this.young++;
    for (const b of this.bones) b.go(local[b.i], how, PUSH.turn);
    this.fresh = this.highNew = false;
  }
  /** bones that were turned once more after upper() */
  keep(local: Quaternion[], which: readonly number[], dt: number): void { for (const b of this.bones) if (which.includes(b.i)) b.keep(local[b.i], dt); }
}

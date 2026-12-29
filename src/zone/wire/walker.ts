import type { Vec } from '../../core/hook';
import type { Live } from '../../crowd/view';
import { HANDLES, type Handle, type Request } from '../parts/wire';
import { brings } from '../people';
import { along, distances, type Floors, walk } from './path';
import { regulars } from './regulars';
import { gap, type Strip } from './routes';
import { matches, stepAt, type Duty, type Motion, type Plan, type RoundTrip } from './shift';

const plan = (way: Vec[]): Plan => ({ way, lengths: distances(way) });
const trip = (floors: Floors, s: Strip): RoundTrip | null => {
  const [a,b,c] = s.stops, out = walk(floors,a.at,b.at), back = walk(floors,b.at,c.at);
  return out && back ? { out: plan(out), back: plan(back) } : null;
};
const seed = (id: Handle) => 190 + HANDLES.indexOf(id) * 17;
const face = (p: Vec, q: Vec) => Math.atan2(q.x-p.x,q.z-p.z);
const velocity = (id: Handle): number => id === 'paper-bird' ? 3.55 : id === 'small-hours' ? .9 : id === 'chalk' ? 1.04 : 1.36;

/** A nearby floor beside the handle, with a walk to it. Never stand inside the player or the handle. */
function beside(f: Floors, origin: Vec, at: Vec, radius: number): Vec[] | null {
  for (const [x,z] of [[radius,0],[-radius,0],[0,radius],[0,-radius]]) {
    const to = f.nearest({ x: at.x+x!, y: at.y, z: at.z+z! }, .82);
    if (!to || gap(at,to) < .6 || gap(at,to) > radius+.6) continue;
    const path = walk(f,origin,to);
    if (path) return path;
  }
  return null;
}

/** Walk up to the work from the same plank. A vertical transfer can leave no continuous path.
 *  In that case this person waits for a real handoff at the next loaded stop. */
function arrival(floors: Floors, at: Vec): Vec | null {
  const start = floors.nearest(at,1.5);
  if (!start) return null;
  return beside(floors,start,at,4)?.at(-1) ?? beside(floors,start,at,2.6)?.at(-1) ?? null;
}

export class Walker {
  readonly live: Live;
  private time = 0;
  private to: Plan | null = null;
  private metres = 0;
  private asked = '';
  private joining = false;
  private offset = 0;
  private next = 1;
  private readonly floor: Floors;
  private readonly home: Vec;
  private readonly run: RoundTrip | null;
  private unregister?: () => void;
  private refresh = 0;
  private resting = false;
  get ready(): boolean { return this.resting && !this.joining && this.asked !== ''; }
  get blocked(): boolean { return !!this.asked && !this.to; }
  get heading(): string { return this.work.event ? this.work.meeting.name : this.work.strip.stops[this.next]!.name; }
  get destination(): Vec { return this.to?.way.at(-1) ?? this.live.pos; }
  get id(): Handle { return this.work.id; }
  get on(): string { return this.work.district; }

  static make(floors: Floors, duty: Duty, now: number, start?: Vec): Walker | null {
    const run = duty.event ? null : trip(floors,duty.strip);
    if (!duty.event && !run) return null;
    const origin = start ?? (run ? run.out.way[0] : arrival(floors,duty.meeting.at));
    return origin ? new Walker(duty, floors, run, origin, now, !!start) : null;
  }

  private constructor(readonly work: Duty, floors: Floors, run: RoundTrip | null, origin: Vec, now: number, joining: boolean) {
    this.floor = floors; this.run = run; this.joining = joining && !!run;
    this.home = { ...(run?.out.way[0] ?? origin) };
    const { id } = work, who = regulars[id];
    this.live = {
      who: { id: 'wire/' + id, role: id === 'paper-bird' ? 'runner' : 'porter', seed: seed(id)+21915, pace: 0,
        voice: null, stops: [], walks: [] },
      pos: { ...origin }, vel: { x: 0, y: 0, z: 0 }, far: 0, facing: 0, look: null,
      doing: 'stand', idle: true, act: null, job: null, pose: who.habit.pose, holds: who.habit.holds,
      wears: { coat: who.coat, trim: who.trim, legs: [.046,.037,.055] },
    };
    if (run && !joining) this.routine(now, 0, null);
    else this.live.facing = face(this.live.pos,work.meeting.at);
  }

  show(scene: object): void {
    this.unregister?.();
    const a = this.work.meeting.at, list = [this.live];
    this.unregister = brings(scene,{ on: this.on, box: { min:a, max:a }, wakes: 66, mute:true, now: () => list });
  }
  end(): void { this.unregister?.(); this.unregister = undefined; }
  private place(p: Vec, yaw: number, dt: number, hero: Vec | null, motion: Motion): void {
    const a = this.live, dx = p.x-a.pos.x, dz = p.z-a.pos.z, speed = dt > 0 ? Math.hypot(dx,dz)/dt : 0;
    const moving = speed > .08 && speed < 6;
    a.vel.x = moving ? dx/dt : 0; a.vel.z = moving ? dz/dt : 0;
    a.pos.x = p.x; a.pos.y = p.y; a.pos.z = p.z;
    a.doing = moving ? (speed > 2.5 ? 'run' : 'walk') : 'stand';
    a.far = hero ? gap(a.pos,hero) : Infinity;
    const sees = !!hero && !moving && a.far < 3.5;
    a.look = sees ? { x:hero.x, y:hero.y+1.55, z:hero.z } : null;
    const aim = sees && a.far > .45 ? face(p,hero) : yaw;
    const turn = Math.atan2(Math.sin(aim-a.facing), Math.cos(aim-a.facing));
    a.facing = dt ? a.facing + Math.max(-6*dt, Math.min(6*dt,turn)) : aim;
    const what = regulars[this.id][motion];
    a.pose = what.pose; a.holds = what.holds;
    if (this.id === 'last-leaf' && motion === 'hold' && this.ready && this.asked.endsWith('/1')) a.doing = 'sit';
    else if (a.pose === 'chats') a.pose = 'listen';
    if (this.id === 'long-step' && this.work.event && motion === 'carry') {
      // The real cart already belongs to its crew.
      a.pose = 'strap'; a.holds = [];
    }
  }
  private routine(now: number, dt: number, hero: Vec | null): void {
    if (!this.run) {
      this.place(this.live.pos,face(this.live.pos,this.work.meeting.at),dt,hero,'habit');
      return;
    }
    const step = stepAt(this.run, now+this.offset, seed(this.id)), leg = step.leg ? this.run.back : this.run.out;
    const point = along(leg.way,leg.lengths,step.distance);
    this.next = step.next;
    this.place(point.at,point.facing + (step.reverse ? Math.PI : 0),dt,hero,step.motion);
  }

  /** Rejoin the shift by foot after dismissal. Do not jump to the clock's current position. */
  release(): void {
    if (!this.asked) return;
    this.asked = ''; this.to = null; this.resting = false; this.joining = true; this.refresh = 0;
  }
  tick(dt: number, now: number, hero: Vec, end?: Request, held = false): void {
    const wants = end && matches(this.work,end) && !(end.kind === 'round' && end.alone);
    if (!wants && this.asked) this.release();
    if (held) {
      this.offset -= dt;
      this.place(this.live.pos,this.live.facing,dt,null,'habit');
      return;
    }
    if (!wants && !this.joining) { this.routine(now,dt,hero); return; }
    const step = wants && end.kind === 'round' ? end.step : 0;
    const stay = step === 1 && (this.id === 'hook-eye' || this.id === 'spare-coil');
    const key = wants ? this.work.key+'/'+step : '';
    // The centre of a public handle belongs to Tao. When released, go back to the spot
    // beside the work that this person actually came from.
    const target = wants ? step && !stay ? this.work.strip.stops[2].at : this.work.meeting.at : this.home;
    if (this.asked !== key || (!this.to && (this.refresh -= dt) <= 0)) {
      this.asked = key;
      this.time = 0; this.metres = 0; this.resting = false;
      if (wants) this.joining = false;
      const path = !wants || (this.id === 'paper-bird' && step === 1) ? walk(this.floor,this.live.pos,target)
        : beside(this.floor,this.live.pos,target,1.15) ?? walk(this.floor,this.live.pos,target);
      // Requests can interrupt a stride between two half-metre floor samples. Walk that
      // fraction of a step too, or a new request would pop a moving person to a cell centre.
      if (path && gap(path[0]!,this.live.pos) > .001) path.unshift({ ...this.live.pos });
      this.to = path ? plan(path) : null;
      this.refresh = 1.5;
    }
    if (!this.to) {
      this.place(this.live.pos,this.live.facing,dt,hero,'habit'); return;
    }
    const { way, lengths } = this.to;
    this.time += dt;
    const walkSpeed = this.id === 'paper-bird' && (!step || !wants) ? 1.45 : velocity(this.id);
    const slow = this.id === 'paper-bird' && step && this.time > .85 && this.time < 1.22;
    const clear = this.id !== 'offcut' || !step || gap(hero,this.work.meeting.at) > 2;
    if (clear && !slow) this.metres += dt*walkSpeed;
    const point = along(way,lengths,this.metres);
    this.resting = this.time >= .45 && this.metres >= lengths.at(-1)!;
    this.next = step ? 2 : 1;
    this.place(point.at, this.resting ? face(point.at, target) : point.facing, dt, hero, this.resting ? 'hold' : 'carry');
    if (slow) this.live.pose = 'startled';
    if (!clear) this.live.pose = 'up';
    if (this.resting && this.joining) {
      this.offset = -now - seed(this.id)*1.7; this.joining = false; this.resting = false; this.to = null;
    }
  }
}

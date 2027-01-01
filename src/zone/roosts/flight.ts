// The rail is the datum. Each bird brakes to its own few centimetres of it.
// Distances in metres, yaw from +Z, positive pitch raises the bill.
import type { Vec } from '../../core/hook';
import { Rng } from '../../core/rng';

export interface Roost {
  name: string;
  at: Vec;
  /** direction out into clear air. Foot positions run across it to the left */
  yaw: number;
  feet: readonly number[];
  /** clear depth over the drop */
  depth: number;
}
export interface Disturbance {
  at: Vec;
  /** speed across the deck or through the air */
  speed: number;
  /** radius of a sharp sound, mark or open wing */
  alarm: number;
  /** The banded bird remembers a hand that fed her. */
  trust?: boolean;
  /** Walls can mask movement. A sharp noise can still be heard. */
  visible?(foot: Vec): boolean;
}
export function ease(x: number): number {
  return x <= 0 ? 0 : x >= 1 ? 1 : x*x*(3-2*x);
}
export function blink(t:number):number {
  const phase = (t+.27*Math.sin(t*1.69))%4.31;
  return ease(phase/.043)*ease((.201-phase)/.093);
}
const { sin, cos, PI, abs, atan2, hypot } = Math;
const turn = (from: number, to: number, t: number): number => from + atan2(sin(to-from),cos(to-from))*t;
const length = (a: Vec, b: Vec): number => hypot(a.x-b.x,a.y-b.y,a.z-b.z);

export interface Pigeon {
  at: Vec;
  yaw: number;
  pitch: number;
  roll: number;
  /** flight stroke radians, amplitude and how far the wings are away from the sides */
  phase: number;
  stroke: number;
  spread: number;
  /** tail fan, foot retraction, load on bent legs */
  fan: number;
  tuck: number;
  squat: number;
  /** head turns and downward reach */
  gaze: number;
  blink?: number;
  peck: number;
  /** Foot offsets along a shelf and lift off it, in local metres. */
  walk?: {negative: {x:number; y:number}; positive: {x:number; y:number}};
  /** Expansion of the upper crop in a coo. */
  throat: number;
  size: number;
  coat: number;
  ring: boolean;
}

type State = 'rest' | 'start' | 'out' | 'hand' | 'back';

export class Homing implements Pigeon {
  readonly foot: Vec;
  readonly at: Vec;
  readonly size: number;
  readonly coat: number;
  readonly ring: boolean;
  yaw: number;
  pitch = 0;
  roll = 0;
  spread = 0;
  phase = 0;
  stroke = 0;
  fan = 0;
  tuck = 0;
  squat = 0;
  gaze = 0;
  blink = 0;
  peck = 0;
  throat = 0;
  state: State = 'rest';
  private time = 1;
  private count = 0;
  private readonly rate: number;
  private readonly lift: number;
  private readonly depth: number;
  private readonly drift: number;
  private readonly stance: number;
  private readonly offset: number;
  private readonly from: Vec;
  private readonly across: number;
  private readonly away: number;
  private heading = 0;

  constructor(readonly loft: Roost, index: number) {
    const r = new Rng(loft.name + '/' + index);
    this.away = sin(loft.yaw); this.across = cos(loft.yaw);
    const d = loft.feet[index]!;
    this.foot = {x:loft.at.x - this.across*d,y:loft.at.y,z:loft.at.z + this.away*d};
    this.at = {...this.foot}; this.from = {...this.foot};
    this.ring = index === 0;
    this.size = this.ring ? 1.04 : r.range(.92,1.06);
    this.coat = this.ring ? 0 : r.int(1,8);
    this.offset = r.range(0,13);
    this.stance = loft.yaw + (this.ring ? PI : r.range(-1,1) * 2.4);
    this.yaw = this.stance;
    this.rate = r.range(.94,1.06);
    this.lift = r.range(1.6,3.2);
    this.depth = loft.depth * r.range(.83,.99);
    this.drift = r.range(.95,1.42);
  }

  /** A wave reaches each bird at a slightly different time. */
  start(wait: number): void {
    if (this.state !== 'rest') return;
    this.state = 'start'; this.time = -wait;
    this.heading = this.yaw;
  }
  invite(): boolean {
    if (!this.ring || this.state !== 'rest') return false;
    this.state = 'hand'; this.time = 0;
    return true;
  }
  private rest(dt: number, towards?: Vec): void {
    const t = this.count + this.offset;
    this.blink=blink(t);
    const pulse = (sin(t*2.76)+1)*.5;
    const settled = this.state === 'start' ? 1 : ease(this.time/.43);
    this.squat = (1-settled)*.68 + .055*(sin(t*3.6)+1);
    this.gaze = towards
      ? Math.max(-.95, Math.min(.95, turn(this.yaw,atan2(towards.x-this.at.x,towards.z-this.at.z),1)-this.yaw))
      : .53*sin(.79*t)+.48*Math.tanh(5*sin(2.19*t));
    this.peck = towards ? 0 : ease((pulse-.84)/.16)*ease((sin(t*.73)+.25)*2);
    this.pitch = .028*sin(t*3.55) - .40*this.peck;
    this.roll *= Math.exp(-dt*18);
    this.spread = Math.max(0,this.spread-dt*3.8);
    this.fan = Math.max(0,this.fan-dt*3);
    this.tuck = 0;
    if (this.state!=='hand') this.yaw = turn(this.yaw,this.stance,dt*2.2);
  }
  private fly(dt: number, t: number, rise: number, arc: number): void {
    // The high-power first beats steepen, then soften into a bank.
    // The last beats reverse the stroke plane and fan out the tail.
    const load = ease((t-.74)/.24), middle = ease(t/.2)*(1-ease((t-.6)/.14));
    this.phase += dt * 2*PI * this.rate * (8.85 - 2.6*middle - 1.5*load);
    this.stroke = 1 - .53*middle;
    const up = cos(this.phase);
    this.pitch = .57*load + rise + .06*up;
    this.fan = .35 + .54*load + .1*up;
    this.roll = arc * middle;
    this.tuck = ease(t/.095)*(1-ease((t-.79)/.15));
    this.spread = Math.min(1,this.spread+dt*9);
    this.squat = 0;
    this.gaze = -.48*this.roll;
    this.peck = 0;
  }
  private circuit(dt: number): void {
    const span = (this.depth * .42 + .72) / this.rate, t = Math.min(1,this.time/span);
    // Accelerate out from the edge, sweep a curved turn over clear air,
    // approach the same foot mark at reduced speed, flare, then fold.
    const u = t + .08*sin(PI*t)*t, m = PI*u, s = sin(m), c = cos(m);
    const out = this.depth*s, along = this.drift*2.2*s*s*c;
    this.at.x = this.foot.x + this.away*out - this.across*along;
    this.at.z = this.foot.z + this.across*out + this.away*along;
    this.at.y = this.foot.y + s*(.39 + this.lift*s) - .017*sin(this.phase)*s;
    this.yaw = this.loft.yaw - atan2(this.drift*2.2*s*(2*c*c-s*s),this.depth*c);
    this.fly(dt,t,c*(.15 + .18*s),-.72);
    if (t === 1) this.land();
  }
  private land(): void {
    Object.assign(this.at,this.foot);
    this.state = 'rest'; this.time = 0;
    this.squat = .68; this.tuck = 0;
  }
  get aboard(): boolean { return this.state === 'hand' && this.time >= 1.2; }
  private join(dt: number, visitor: Vec, hand?: Vec): void {
    if (this.state === 'hand' && !hand) {
      this.state = 'back'; this.time = 0;
      Object.assign(this.from, this.at);
    }
    const here = this.state === 'hand', to = here ? hand! : this.foot;
    const a = here ? this.foot : this.from, t = Math.min(1, this.time / .93);
    const u = ease((t-.12)/.88);
    this.at.x = a.x + (to.x-a.x)*u;
    this.at.z = a.z + (to.z-a.z)*u;
    this.at.y = a.y + (to.y-a.y)*u + .28*sin(PI*u);
    if (t < 1) {
      const turnTo = atan2(to.x-a.x,to.z-a.z);
      this.yaw = turn(this.yaw,turnTo,Math.min(1,dt*11));
      this.fly(dt,t,cos(PI*u)*.17,0);
    } else if (!here) this.land();
    else {
      this.rest(dt,visitor);
      const target=atan2(visitor.x-this.at.x,visitor.z-this.at.z);
      this.yaw=turn(this.yaw,target,1-Math.exp(-8*dt));
      // The eyes are at the sides. Study his face with one, then the
      // other, holding each gaze longer than the flick between them.
      const t=this.time-1.16, easeIn=ease((t+.11)/.28);
      const glance=.72*Math.tanh(4.8*(cos(2.53*t)+.23*sin(t)))+.09*sin(5*t);
      this.gaze=turn(this.yaw,target,1)-this.yaw+glance*easeIn;
      this.peck=.23*easeIn*ease((sin(4.9*t)-.70)/.30);
      this.squat += .36*(1-ease((this.time-.93)/.17));
    }
  }
  tick(dt: number, disturbance: Disturbance, hand?: Vec): void {
    this.time += dt; this.count += dt;
    this.blink=0;
    const near = length(this.foot,disturbance.at) < 2.5;
    if (this.state === 'rest' || (this.state === 'start' && this.time < 0)) this.rest(dt,near ? disturbance.at : undefined);
    else if (this.state === 'start') {
      const q = Math.min(1,this.time/.21);
      this.squat = .84*sin(PI*q);
      this.peck *= 1-ease(q);
      this.gaze *= 1-ease(q);
      this.yaw = turn(this.heading,this.loft.yaw,ease(q));
      this.spread = ease((q-.42)/.62);
      if (q >= 1) { this.state = 'out'; this.time = 0; this.phase = 0; this.squat = 0; }
    } else if (this.state === 'out') this.circuit(dt);
    else this.join(dt,disturbance.at,hand);
  }
}

/** One clap comes from where the flock starts, regardless of flock size. */
export class Loft {
  readonly birds: Homing[];
  private quiet = 0;
  constructor(place: Roost) { this.birds = place.feet.map((_,i) => new Homing(place,i)); }
  tick(dt: number, disturbance: Disturbance, hand?: Vec): Vec | undefined {
    this.quiet -= dt;
    const range = Math.max(disturbance.alarm,disturbance.speed > 2 ? 2.7 : disturbance.speed > .2 ? .75 : 0);
    let nearest = range, first: Vec | undefined;
    const knows = disturbance.trust && disturbance.alarm===0;
    for (const b of this.birds) {
      b.tick(dt,disturbance,b.ring ? hand : undefined);
      if (hand || b.state !== 'rest' || (knows && b.ring)) continue;
      if (this.quiet>0 && !(b.ring && disturbance.trust && disturbance.alarm>0)) continue;
      const d = length(b.foot,disturbance.at);
      if (d < nearest && (d < disturbance.alarm || !disturbance.visible || disturbance.visible(b.foot))) {
        nearest = d; first = b.foot;
      }
    }
    if (first) {
      for (const b of this.birds) {
        const d = length(first,b.foot);
        if (d < 11 && !(knows && b.ring)) b.start(d/12);
      }
      this.quiet = 5.2;
    }
    return first;
  }
}

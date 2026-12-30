// The two lifted streamers cross the rising current. The lightweight
// frame and its line can move independently of the rider and camera.
import { Vector3 } from 'three/webgpu';
import { angDiff, clamp, lerp, smooth } from '../../core/rng';
import type { Vec } from '../../core/hook';
import { RIB } from '../../move/canopy';
import type { KiteHand, KiteHook, KitePose, Silk } from '../../zone/neighbourhood/dragon-gate/silk';

const LOOP = .51, LENGTH = 1.3, LINKS = 9;
// Upper grip 1.96 m above the traveller and another .84 m to the silk.
// Use the same volume at every simulation rate, even between draws.
const CROWN = 1.96 + .84;
const UP = new Vector3(0,1,0);
const { sin, cos } = Math;

/** Sweep the knot in canopy coordinates. First clip to the radius
 * swept by the ribs. Over that interval the height above the domed
 * cloth is a convex quadratic, so its extremes include any contact
 * that begins and ends between samples. Allow for the trailing slip. */
function brushes(a: Vec, b: Vec): boolean {
  const x = b.x-a.x, z = b.z-a.z, y = b.y-a.y;
  const r = RIB.radius + .064, k = RIB.drop/(RIB.radius*RIB.radius);
  const A = x*x + z*z, B = x*a.x + z*a.z, C = a.x*a.x + a.z*a.z;
  let lo = 0, hi = 1;
  if (A < 1e-10) {
    if (C > r*r) return false;
  } else {
    const disc = B*B - A*(C-r*r);
    if (disc < 0) return false;
    const s = Math.sqrt(disc);
    lo = Math.max(0, (-B-s)/A);
    hi = Math.min(1, (-B+s)/A);
    if (lo > hi) return false;
  }
  const h = (t: number) => a.y + t*y + k*(C + t*(2*B+t*A));
  const first = h(lo), last = h(hi);
  const bottom = A > 1e-10 ? h(clamp(-(y+2*k*B)/(2*k*A),lo,hi)) : Math.min(first,last);
  return bottom <= .086 && Math.max(first,last) >= -.086;
}

class Sail implements KitePose {
  readonly at = new Vector3();
  readonly right = new Vector3();
  readonly up = new Vector3();
  readonly normal = new Vector3();
  readonly tail = Array.from({ length: LINKS+1 }, () => new Vector3());
  size = 0;
  flutter = 0;
  phase = 0;
  held = false;
  home = false;
  ready = false;
  private tracking = false;
  private readonly last = new Vector3();
  private readonly now = new Vector3();
  private readonly knot = this.tail[LINKS]!;
  private readonly foot = this.tail[0]!;
  private readonly reach = new Vector3();
  private readonly speed = new Vector3();
  private readonly flow = new Vector3();
  private readonly previous = new Vector3();
  private readonly bend = new Vector3();
  private readonly axis = new Vector3();
  private age = 0;
  private yaw = 0;

  constructor(readonly silk: Silk, private readonly side: number, private readonly x: number, private readonly z: number) {}

  begin(ready: boolean): void {
    this.tracking = this.held = false;
    this.ready = ready;
  }
  private face(yaw: number, pitch: number, roll: number): void {
    const s = sin(yaw), c = cos(yaw);
    this.normal.set(s*cos(pitch),-sin(pitch),c*cos(pitch));
    this.right.set(c,0,-s);
    this.up.crossVectors(this.normal,this.right).applyAxisAngle(this.normal,roll);
    this.right.crossVectors(this.up,this.normal);
  }
  /** Thread each link at full length from the fixed loop, or up from
   * the free end. The lower knots see the gust a little later. */
  private ripple(wind: number): void {
    for (let i = 0; i < LINKS; i++) {
      const j = this.home ? i : LINKS-1-i;
      const wave = this.phase - .51*j;
      const link = this.flow.set(0,-1,0)
        .addScaledVector(this.right,wind*(.27*sin(wave) + .16*sin(.73*this.phase)))
        .addScaledVector(this.normal,wind*.21*cos(.81*wave));
      link.setLength(this.size*LENGTH/LINKS);
      const a = this.tail[j]!, b = this.tail[j+1]!;
      if (this.home) b.copy(a).add(link);
      else a.copy(b).sub(link);
    }
  }
  hang(t: number, hook: KiteHook): void {
    this.home = true;
    this.ready = this.held = false;
    this.size = .84;
    this.phase = t*4.1 + this.side;
    this.flutter = .025*sin(this.phase);
    this.face(hook.yaw,.038*sin(t*2.41+.7*this.side),.047*sin(t*2.8+this.side));
    this.at.copy(hook.at).addScaledVector(this.up,-LOOP*this.size);
    this.foot.copy(this.at).addScaledVector(this.up,-LOOP*this.size);
    this.ripple(.31);
  }
  loose(t: number): void {
    // Two eddies near the top of the well. Both slip free of the
    // current into open air, even if the rider dives or stays centred.
    const d = t-2.9, pass = Math.max(0,d-.31);
    this.size = smooth(0,.52,t)*(1-smooth(4.25,5.62,t));
    this.phase = 6.32*t + this.side;
    this.flutter = .12*sin(this.phase);
    this.knot.set(
      this.x + .36*sin(2*d) + this.side*pass*pass*1.7,
      260.06 - .18*sin(2.91*d) + pass*pass*2.25,
      this.z - .26*sin(2.27*d) - 1.65*pass*pass,
    );
    this.face(-.25 + .28*sin(this.phase*.34), .23*cos(this.phase*.41), .24*sin(this.phase*.6));
    this.ripple(1);
    this.at.copy(this.foot).addScaledVector(this.up, LOOP*this.size);
  }
  snag(h: KiteHand): boolean {
    this.now.subVectors(this.knot,h.pos);
    this.now.y -= CROWN;
    const open = !h.grounded && h.st === 'glide' && h.open > .93 && this.size > .98;
    const hit = open && brushes(this.tracking ? this.last : this.now,this.now);
    this.tracking = open;
    this.last.copy(this.now);
    if (!hit) return false;
    this.held = true;
    this.age = 0;
    this.yaw = Math.atan2(this.normal.x,this.normal.z);
    this.speed.set(0,0,0);
    this.previous.copy(h.vel);
    this.reach.subVectors(this.foot,this.knot);
    return true;
  }

  /** A gust lifts the sail while the change of velocity at the hand
   * makes it lag through a turn or swing back on the pull-out. */
  tug(dt: number, h: KiteHand, fold: number): void {
    this.age += dt;
    this.phase += (6.2 + Math.min(8,Math.abs(h.vel.y)*.37))*dt;
    this.size = 1-fold;
    this.flutter = (.108 + .077*smooth(4,17,Math.abs(h.vel.y))) * sin(this.phase);
    this.yaw += angDiff(this.yaw,h.facing + Math.PI)*(1-Math.exp(-5*dt));
    const f = this.yaw, s = this.side;
    const rise = smooth(3,-16,h.vel.y);
    const out = s*(1-.59*rise + .13*sin(this.phase*.7));
    const trail = .13 + .21*cos(this.phase*.41);
    this.flow.set(cos(f)*out+sin(f)*trail, .74+.64*rise, -sin(f)*out+cos(f)*trail).setLength(LENGTH-.042);
    this.speed.addScaledVector(this.previous,.44).addScaledVector(h.vel,-.44);
    this.previous.copy(h.vel);
    // Split long draw intervals so a late frame cannot add energy.
    for (let left = Math.min(.25,dt); left > 0;) {
      const step = Math.min(left,1/120);
      this.speed.addScaledVector(this.flow,91*step).addScaledVector(this.reach,-91*step).multiplyScalar(Math.exp(-11*step));
      this.reach.addScaledVector(this.speed,step);
      this.reach.y = Math.max(this.reach.y,.43);
      if (this.reach.lengthSq() > LENGTH*LENGTH) {
        this.reach.setLength(LENGTH);
        this.speed.addScaledVector(this.reach,-Math.max(0,this.speed.dot(this.reach))/(LENGTH*LENGTH));
      }
      left -= step;
    }
    const bank = this.speed.x*cos(f)-this.speed.z*sin(f);
    this.face(f+.22*sin(this.phase*.43),.21*cos(this.phase*.58)-.24*rise,-.17*s+.1*sin(this.phase*.7)-.059*bank);
    this.place(h,false);
  }
  /** Bow the line in the rising wind. The link directions turn through
   * equal angles. Solve their projected length against the two pins. */
  private tether(): void {
    const r = this.reach.length()/LENGTH;
    let lo = 0, hi = Math.PI/LINKS;
    for (let i=0; i<10; i++) {
      const a = (hi+lo)*.5;
      if (sin(LINKS*a) > LINKS*r*sin(a)) lo = a;
      else hi = a;
    }
    this.axis.copy(this.reach).normalize();
    this.bend.copy(this.normal).multiplyScalar(.48*sin(this.phase)).add(this.right);
    this.bend.addScaledVector(this.axis,-this.axis.dot(this.bend)).normalize();
    const len = LENGTH*this.size/LINKS;
    for (let i=LINKS; i>0; i--) {
      const angle = (LINKS+1-2*i)*lo;
      this.tail[i-1]!.copy(this.tail[i]!).addScaledVector(this.axis,len*cos(angle)).addScaledVector(this.bend,len*sin(angle));
    }
    this.at.copy(this.foot).addScaledVector(this.up,LOOP*this.size);
  }
  place(h: KiteHand, draw: boolean): void {
    // The tassel catches where the two met, then slides out towards a
    // rib. A solved pose may refine that point, never determine a catch.
    const posed = draw && h.crown && h.axis && (h.st === 'glide' || h.grounded);
    const open = clamp(h.open,0,1), move = smooth(.015,.42,this.age);
    const mast = posed ? h.axis! : UP;
    if (posed) this.knot.copy(h.crown!);
    else this.knot.copy(h.pos).addScaledVector(UP,lerp(1.58,CROWN,open));
    this.bend.set(-cos(h.facing),0,sin(h.facing)).multiplyScalar(this.side);
    this.bend.addScaledVector(mast,-this.bend.dot(mast)).normalize();
    this.knot.addScaledVector(this.last,1-move)
      .addScaledVector(this.bend,move*lerp(.31,RIB.radius*.94,open))
      .addScaledVector(mast,-move*RIB.drop*.91*open);
    this.tether();
  }
}

export class KiteFlight {
  readonly pair = [new Sail('red',-1,2.13,111.33), new Sail('jade',1,4.88,114.8)] as const;
  private active = false;
  private caught = false;
  private time = 0;
  private age = 0;
  private stow = 0;
  begin(left: boolean, right: boolean): void {
    this.active = true;
    this.age = this.stow = 0;
    this.caught = false;
    this.pair[0].begin(left);
    this.pair[1].begin(right);
  }
  end(): void { this.active = false; }
  tick(dt: number, hero: KiteHand, redHome: KiteHook | null, jadeHome: KiteHook | null): Silk | null {
    this.time += dt;
    this.age += dt;
    if (!this.active) this.stow += dt;
    let found: Silk | null = null;
    for (const p of this.pair) {
      const hook = p.silk === 'red' ? redHome : jadeHome;
      if (p.held && this.stow < .62) p.tug(dt,hero,smooth(.03,.62,this.stow));
      else if (hook) p.hang(this.time,hook);
      else {
        p.held = p.home = false;
        if (this.active && p.ready && this.age < 5.62) {
          p.loose(this.age);
          if (!this.caught && p.snag(hero)) {
            found = p.silk;
            this.caught = true;
          }
        } else p.size = 0;
      }
    }
    return found;
  }
  seat(hero: KiteHand): void {
    for (const p of this.pair) if (p.held) p.place(hero,true);
  }
}

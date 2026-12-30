import { Vector3 } from 'three/webgpu';
import type { Vec } from '../../core/hook';
import type { Hero } from '../../hero/hero';
import { ACTIONS } from '../../hero/anim/clips';
import { ease } from './flight';

/** A palm rolls up in front of the folded elbow as the bird turns
 * towards him. The target point on the glove is the actual socket, so
 * rocking on his heels and breathing cannot leave its feet in the air. */
export class Palm {
  readonly grip = new Vector3();
  private readonly pose: NonNullable<Hero['idleHand']> = { weight:0, steady:.65, tilt:.19, turn:.17 };
  private time = 0;
  private delay = 0;
  private right=false;
  private facing=NaN;
  private close=false;
  private open = false;
  constructor(readonly him: Hero) {}
  offer(at: Vec, facing: number, armed=false,right=false): void {
    this.open = true;
    this.delay = armed ? ACTIONS.sheathe.dur : 0;
    this.right=right;
    this.pose.right=this.pose.left=undefined;
    this.facing=NaN;
    this.aim(at,facing,1.5);
  }
  aim(at:Vec,facing:number,distance:number,close=false):void {
    if(this.facing===facing && this.close===close && this.time>0) return;
    this.facing=facing;
    this.close=close;
    const c = Math.cos(facing), s = Math.sin(facing);
    const q=this.right?-1:1;
    const side=q*(close ? .027 : .14+.104*ease((.99-distance)/.46));
    const front=close ? .51 : .46;
    this.pose.turn=q*(close ? .09 : .23);
    this.pose[this.right?'right':'left'] = {
      x:at.x+c*side+s*front, y:at.y+1.304, z:at.z-s*side+c*front,
      palm:{fingers:[-q*.58*c+.815*s,.075,.815*c+q*.58*s],back:[0,-1,0]},
      elbow:[q*.8*c-.16*s,-.48,-q*.8*s-.16*c], curl:.22,
    };
  }
  get raised(): boolean { return this.open && this.time >= this.delay+.42; }
  release(): void { this.open = false; }
  tick(dt:number): void {
    this.time = Math.max(0, Math.min(.55+this.delay, this.time + (this.open?dt:-dt)));
    if (this.time<=0) return this.end();
    this.pose.weight = ease((this.time-this.delay)/.55);
    this.pose.sword = !this.delay ? undefined : this.time>=this.delay ? null
      : this.open ? { name:'sheathe',t:this.time }
      : { name:'draw',t:(1-this.time/this.delay)*ACTIONS.draw.dur };
    this.him.idleHand = this.pose;
  }
  where(): Vec {
    this.him.sockets[this.right?'gripR':'gripL'].getWorldPosition(this.grip);
    // The hilt socket is 30 mm from the hand plane. At its 78 mm
    // station the pad rises 15.5 mm. Rest the curved toes on that pad.
    this.grip.y -= .012;
    return this.grip;
  }
  end(): void {
    this.time = 0; this.open = false;
    if (this.him.idleHand === this.pose) this.him.idleHand = undefined;
  }
}

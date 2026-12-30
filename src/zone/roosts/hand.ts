import { Vector3 } from 'three/webgpu';
import type { Vec } from '../../core/hook';
import type { Hero } from '../../hero/hero';
import type { Contact } from '../../hero/state';
import { ease } from './flight';

/** A palm rolls up in front of the folded elbow as the bird turns
 * towards him. The target point on the glove is the actual socket, so
 * rocking on his heels and breathing cannot leave its feet in the air. */
export class Palm {
  readonly grip = new Vector3();
  private readonly pose: Contact = { weight:0, steady:.65 };
  private time = 0;
  private open = false;
  constructor(readonly him: Hero) {}
  offer(at: Vec, facing: number): void {
    this.open = true;
    const c = Math.cos(facing), s = Math.sin(facing);
    this.pose.left = { x:at.x + c*.095 + s*.49, y:at.y+1.25, z:at.z - s*.095 + c*.49,
      palm:{fingers:[-.58*c+.815*s,.075,.815*c+.58*s],back:[0,-1,0]}, elbow:[.84,-.34,-.15], curl:.2 };
  }
  get raised(): boolean { return this.open && this.time >= .42; }
  release(): void { this.open = false; }
  tick(dt:number): void {
    this.time = Math.max(0, Math.min(.55, this.time + (this.open?dt:-dt)));
    if (this.time<=0) return this.end();
    this.pose.weight = ease(this.time/.55);
    this.him.idleHand = this.pose;
  }
  where(): Vec {
    this.him.sockets.gripL.getWorldPosition(this.grip);
    this.grip.y += .034;
    return this.grip;
  }
  end(): void {
    this.time = 0; this.open = false;
    if (this.him.idleHand === this.pose) this.him.idleHand = undefined;
  }
}

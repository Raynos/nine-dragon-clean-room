// The scoop, count and game still belong to the room. The pigeon follows
// its seed with a side step and aims the point of her bill into the bowl.
import type { Object3D } from 'three/webgpu';
import { blink, ease, type Pigeon } from './flight';
import { LoftView } from './view';

const shelf = {x:0,y:0,z:0};
const step = () => ({x:0,y:0,at:0,from:0,to:0});

export class Meal {
  private readonly base:Object3D;
  private readonly head:Object3D;
  private readonly scoop:Object3D;
  private readonly feet={negative:step(),positive:step()};
  readonly bird:Pigeon;
  readonly view:LoftView;
  private time=0;
  private active?: ReturnType<typeof step>;
  private phase=0;
  private last=NaN;
  private alarm=0;

  constructor(part:(n:string)=>Object3D, numbered:boolean) {
    this.base=part('bird');
    this.head=part('head');
    this.scoop=part('scoop');
    this.bird={
      at:{...shelf}, yaw:0, pitch:0, roll:0, phase:0, stroke:0, spread:0,
      fan:0, tuck:0, squat:0, gaze:0, peck:0, throat:0,
      size:1.04, coat:1, ring:numbered, walk:this.feet,
    };
    this.view=new LoftView([this.bird],shelf);
    this.view.mesh.name=numbered ? 'Nineteen' : 'The grey one';
    this.base.parent!.add(this.view.mesh);
    this.base.visible=this.head.visible=false;
    this.draw(0);
  }

  private pace(dt:number,x:number):void {
    const {negative:a,positive:b}=this.feet;
    if (!Number.isFinite(this.last) || Math.abs(x-this.last)>.048) {
      a.at=b.at=x;
      a.y=b.y=0;
      this.active=undefined;
    }
    this.last=x;
    if (!this.active) {
      const side=x*2-a.at-b.at>0;
      const ahead=side ? b : a, behind=side ? a : b;
      const foot=Math.abs(x-behind.at)>.015 ? behind : ahead;
      if(Math.abs(foot.at-x)>.009) {
        this.active=foot;
        this.phase=0;
        foot.from=foot.at;
        foot.to=x+(side ? .009 : -.009);
      }
    }
    if (this.active) {
      const f=this.active;
      const t=this.phase=Math.min(1,this.phase+dt/.116);
      f.at=f.from+ease(t)*(f.to-f.from);
      f.y=.012*4*t*(1-t);
      if(t===1) this.active=undefined;
    }
    a.x=(a.at-x)/this.bird.size;
    b.x=(b.at-x)/this.bird.size;
  }

  draw(dt:number):void {
    const t=this.time+=dt, {position:p,rotation}=this.base, b=this.bird;
    const bow=rotation.x/.35;
    const seek=Math.min(1,Math.max(-1,(this.scoop.position.x-p.x)/.054));
    this.pace(dt,p.x);
    b.at.x=p.x;
    b.at.y=p.y;
    b.at.z=-.075;
    b.pitch=-.71*bow;
    b.peck=1.31*bow;
    b.blink=Math.max(blink(t+1.8),ease((bow-.81)/.19));
    b.squat=.61*bow;
    b.gaze=bow*Math.asin(seek)+(1-bow)*(.59*seek+.21*Math.sin(t*4.1));
    b.throat=.4*(1-bow)*(.5+.5*Math.cos(t*7));
    b.roll=(this.feet.negative.y-this.feet.positive.y)*5.6;
    // Flare away from a rushed spoon, with the shoulders settling last.
    this.alarm=Math.max(p.y/.03,this.alarm-dt*3.4);
    b.spread=.41*this.alarm;
    b.fan=.36*this.alarm;
    b.stroke=.87*this.alarm;
    b.phase=t*48;
    this.view.draw();
  }

  end():void {
    this.base.visible=this.head.visible=true;
    this.view.end();
  }
}

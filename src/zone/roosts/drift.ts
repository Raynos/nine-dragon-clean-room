// Shed feathers get a short kick from the stroke that shook them free.
// A settled vane slides once in a boot wake, or sticks to a wet stone.
import type { Vec } from '../../core/hook';
import { ease, type Homing } from './flight';

const {sin,cos,hypot} = Math;
const loose = (size:number) => ({
  at:{x:0,y:0,z:0}, vx:0, vy:0, vz:0, yaw:0, pitch:0, roll:0, phase:0,
  size, scale:0, age:0, down:false, moved:false,
});
type Ground = (at:Vec, distance:number)=>number|null;

export class Drift {
  readonly plumes=[loose(.123), loose(.087), loose(.104)];
  live=false;
  moving=false;
  private serial=0;

  start(first:Vec, birds:readonly Homing[]):void {
    if(this.live) return;
    const out=birds.filter(p=>p.state==='start');
    const distance = (b:Homing) => hypot(b.foot.x-first.x,b.foot.z-first.z);
    out.sort((a,b)=>distance(a)-distance(b));
    if(!out.length) return;
    this.serial++;
    this.live=this.moving=true;
    this.plumes.forEach((p,i)=>{
      const bird=out[i] ?? out[0]!;
      const {foot,loft}=bird;
      const a=p.phase=this.serial*4.13+i*7.67;
      const x=sin(loft.yaw), z=cos(loft.yaw);
      const side=(i===1 ? -.13 : .13), slide=.82*cos(a);
      p.age=-.172-distance(bird)/12-i*.017;
      p.scale=0; p.down=p.moved=false;
      p.at.x=foot.x+side*z; p.at.z=foot.z-side*x;
      p.at.y=foot.y+.185;
      p.vx=-x*1.75+z*slide;
      p.vz=-z*1.75-x*slide;
      p.vy=1.32+.65*sin(a);
      p.yaw=a;
      p.roll=p.pitch=0;
    });
  }

  tick(dt:number, here:Vec, speed:number, wet:number, ground:Ground):void {
    if(!this.live) return;
    this.live=this.moving=false;
    for(const p of this.plumes) {
      const t=p.age+=dt;
      if(t>21) { p.scale=0; continue; }
      this.live=true;
      if(t<0) {this.moving=true; continue;}
      const a=p.phase+t*(7.31+.5*sin(p.phase)), v=p.at;
      p.scale=p.size*ease(t/.046)*ease((21-t)/.93);
      if(p.down) {
        if(p.moved || wet>.35 || speed<2 || Math.abs(here.y-v.y)>.25) continue;
        const x=v.x-here.x, z=v.z-here.z, d=hypot(x,z);
        if(d>.69) continue;
        const lift=(1-d/.75)*(1-wet*2);
        const push=lift*Math.min(5,speed)/Math.max(.11,d);
        p.vx=x*push; p.vz=z*push;
        p.vy=.82+1.14*lift;
        p.down=false; p.moved=true;
      }
      this.moving=true;
      // The broad side catches more air. The thin edge dives briefly
      // each time it rolls over. The wake decays faster than the drift.
      const c=cos(a), drag=1-Math.exp(-2.56*dt);
      p.vx+=(.59*c-p.vx)*drag;
      p.vz+=(.48*sin(.8*a)-p.vz)*drag;
      const terminal=.4+.32*c*c+.31*wet;
      p.vy+=(-terminal-p.vy)*(1-Math.exp(-5.64*dt));
      p.yaw+=dt*(.73+2.05*sin(a*.41));
      p.pitch=.67*sin(a*.82);
      p.roll=.96*c+2.84*Math.exp(-t*3.2);
      v.x+=p.vx*dt; v.z+=p.vz*dt;
      const fall=-p.vy*dt;
      const floor=fall>0?ground(v,fall+.007):null;
      if(floor===null) v.y-=fall;
      else {
        v.y=floor+.005;
        p.down=true;
        p.pitch=p.roll=0;
      }
      if(v.y<here.y-7) {p.age=22; p.scale=0;}
    }
  }
}

// A night delivery between two goods hatches. A lantern and one load while
// the shift is live. After a failure, both porters take the pole together.
import { Object3D, Vector3 } from 'three/webgpu';
import type { Standing } from '../../one/standing';
import type { Zone } from '../open';
import type { HandLamp } from './cast';
import type { LoadKit } from './load-kit';
import { pace, relay } from './load-route';

type Phase='take'|'carry'|'give'|'lower'|'back';
const smooth=(t:number)=>t<0?0:t>1?1:t*t*(3-2*t);
class Hands {
  private readonly a=new Object3D();
  private readonly b=new Object3D();
  private prior:Standing['bears']=null;
  private holding=false;
  private readonly off=new Vector3();
  constructor(readonly actor:Standing){
    this.a.name=this.b.name='held';
  }
  take(){
    if(this.holding)return;
    const {body}=this.actor;
    this.holding=true;this.prior=this.actor.bears;this.actor.bears='load';
    body.sockets.gripL.add(this.a);body.sockets.gripR.add(this.b);
  }
  centre(p:Vector3){
    const {pos,facing,body}=this.actor;
    if(!body.group.visible || !this.holding){
      p.set(pos.x+.33*Math.sin(facing),pos.y+.963,pos.z+.33*Math.cos(facing));
    } else {
      this.a.getWorldPosition(p);this.b.getWorldPosition(this.off);
      p.add(this.off).multiplyScalar(.5);
    }
  }
  letGo(){
    if(this.holding && this.actor.bears==='load')this.actor.bears=this.prior;
    this.a.removeFromParent();this.b.removeFromParent();this.holding=false;
  }
}

export class Loads {
  private readonly hands: [Hands,Hands];
  private readonly a=new Vector3();
  private readonly b=new Vector3();
  private readonly route;
  private age=0;
  private active=false;
  private together=false;
  private phase:Phase='take';
  constructor(private o:Zone, freight:boolean, first:Standing, second:Standing, private lantern:HandLamp, private kit:LoadKit){
    this.hands=[new Hands(first),new Hands(second)];
    this.route=relay(freight);
    o.game.extras.add(this);
  }
  private take(both:boolean) {
    this.age=0; this.phase='take'; this.together=both;
    if(both){this.lantern.lower();this.hands[0].take();}
    else this.lantern.hold();
    this.hands[1].take();
  }
  private walk(out:boolean){
    this.phase=out?'carry':'back';this.age=0;
    const {length,at,facing}=this.route;
    for(const [n,hand] of this.hands.entries()){
      const p=at(out?length:0,n===0?-.55:.55);
      hand.actor.goes(p.x,p.z,facing,out?pace:1.32);
    }
  }
  // Crew advances the shift. Only draw belongs to the game's extras loop.
  move(dt:number,both:boolean) {
    if(!this.active){this.active=true;this.take(both);}
    if(!this.together)this.lantern.hold();
    this.age+=dt;
    const still=()=>this.hands.every(h=>!h.actor.walking);
    switch(this.phase){
      case 'take':
        if(this.age>=1.42)this.walk(true);
        break;
      case 'carry':
        if(still()){this.phase='give';this.age=0;}
        break;
      case 'give':
        if(this.age>=1.18){
          for(const hand of this.hands)hand.letGo();
          this.phase='lower';this.age=0;
        }
        break;
      case 'lower':
        if(this.age>=.94)this.walk(false);
        break;
      case 'back':
        // Finish turning before reaching for the next slip.
        if(still() && this.hands.every(h=>Math.cos(h.actor.facing-this.route.facing)>.998))this.take(both);
        break;
    }
  }
  draw(){
    if(!this.active)return;
    const {docks,bar,ties,load}=this.kit,{phase,age,together}=this;
    docks.visible=true;
    bar.visible=ties.visible=phase!=='back' && phase!=='lower';
    load.visible=phase!=='back' && (phase!=='lower'||age<.7);
    if(!load.visible)return;
    const {facing,length,at}=this.route;
    const hatch=at((phase==='take'?0:length)+.34,together?0:.55);
    const raised=phase==='take'?smooth((age-.48)/.82):phase==='carry'?1:phase==='give'?1-smooth(age/.95):0;
    // The parcel rises through the loading flap and goes down through the
    // receiving flap. Its sling stretches to meet both hands before departure.
    const lift=phase==='take'?smooth(age/.54):phase==='lower'?1-smooth(age/.68):1;
    this.hands[1].centre(this.b);
    if(together)this.hands[0].centre(this.a);else this.a.copy(this.b);
    bar.position.addVectors(this.a,this.b).multiplyScalar(.5);
    bar.scale.x=together?1:.34;
    const dx=this.b.x-this.a.x,dz=this.b.z-this.a.z;
    bar.rotation.y=together?Math.atan2(-dz,dx):facing;
    bar.rotation.z=together?Math.atan2(this.b.y-this.a.y,Math.hypot(dx,dz)):0;
    const p=load.position, hand=bar.position;
    if(phase!=='lower'){
      p.x=hand.x; p.z=hand.z;
      ties.rotation.y=load.rotation.y=bar.rotation.y;
    }
    p.y=hatch.y-.061+.369*lift;
    p.y+=(hand.y-.19-p.y)*raised;
    ties.position.copy(hand);
    ties.scale.y=Math.max(.04,hand.y-p.y);
  }
  hide(){
    this.active=false;
    this.kit.docks.visible=this.kit.bar.visible=this.kit.load.visible=this.kit.ties.visible=false;
    for(const hand of this.hands)hand.letGo();
  }
  stop(){this.hide();this.o.game.extras.delete(this);}
}

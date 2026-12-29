import { Vector3 } from 'three/webgpu';
import type { Body } from '../../../crowd/body';
import type { Live } from '../../../crowd/view';
import { TO } from '../../../districts/rope-street/where';
import { brings } from '../../people';
import { visitRoute } from '../residents';
import type { Scenery } from '../scenery';
import { pale, red, rice } from './reed';
import { helper } from './splice';
import { stair } from './stops';

const up=new Vector3(0,1,0);

/** A loop from the white end of the cut to the winder and back. Only the
 * string follows the wrists. The splice on the rope is visible to everyone. */
export function thread(street:Scenery) {
  const {o}=street, reach=15;
  const tether=(colour:typeof pale,name:string)=>{
    const g=street.add('rope-street',helper,s=>s.tube([[0,0,0],[0,1,0]],.009,colour,5),
      {range:reach,change:()=>!o.film});
    g.name='market/thread-'+name;
    const axis=new Vector3();
    const hide=()=>{g.children[0].visible=false;};
    hide();
    return {
      hide, group:g,
      stretch(a:Vector3,b:Vector3){
        axis.subVectors(b,a);
        g.position.copy(a);
        g.scale.y=axis.length();
        g.quaternion.setFromUnitVectors(up,axis.normalize());
        g.children[0].visible=true;
      },
    };
  };
  const loop=tether(rice,'to'), between=tether(red,'across'), knot=tether(pale,'back');
  const pin=new Vector3().copy(stair(2.02,-4.61,233.47));
  const end=new Vector3().copy(stair(2.02,-4.96,233.47));
  const l=new Vector3(), r=new Vector3();
  const held=({doll,group}:Pick<Body,'doll'|'group'>)=>{
    const hand=(p:Vector3,k:'handL'|'handR')=>p.copy(doll.wp[doll.rig.id[k]])
      .multiply(group.scale).applyQuaternion(group.quaternion).add(group.position);
    hand(l,'handL');hand(r,'handR');
    loop.stretch(pin,l);between.stretch(l,r);knot.stretch(r,end);
  };
  const person=visitRoute({id:'rope-knot',voice:'porter',pace:1.1,coat:[.269,.129,.057],arrives:()=>true,
    path:[{at:helper,wait:23,facing:(TO.east+50)*Math.PI/180,pose:'winds'}]});
  const here:Live[]=[];
  street.onEnd(brings(o.game.scene,{
    on:'rope-street',box:{min:helper,max:helper},wakes:24,
    now(){
      loop.hide();between.hide();knot.hide();here.length=0;
      const who=person(o.visit.city.clock.now,o.visit.hour);
      if(who && o.near(helper,22)){
        who.inHands=held;
        here.push(who);
      }
      return here;
    },
  }));
  return {loop,between,knot};
}

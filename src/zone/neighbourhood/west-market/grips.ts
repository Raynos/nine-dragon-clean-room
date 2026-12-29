import type { Vec } from '../../../core/hook';
import type { Live } from '../../../crowd/view';
import { can } from '../../../look/things/make';
import { unlit } from '../../public/away';
import { lamp, type Draw } from '../../public/props';
import type { Scenery } from '../scenery';
import { BASKET } from './basket';
import { onStair, TOWEL } from './jobs';
import { lead } from './reed';
import { roundTime } from './rounds';
import { road, stops } from './stops';

const market='west-market';
export function wrist(street:Scenery,on:string,at:Vec,name:string,draw:Draw,
  side:'handL'|'handR',drop=0,range=23){
  const prop=street.add(on,at,draw,{range,change:()=>!street.o.film});
  prop.name='market/'+name;
  const hide=()=>{prop.children[0].visible=false;};
  hide();
  const held:NonNullable<Live['inHands']>=({doll,group})=>{
    prop.position.copy(doll.wp[doll.rig.id[side]])
      .multiply(group.scale).applyQuaternion(group.quaternion).add(group.position);
    prop.position.y-=drop;
    prop.rotation.y=group.rotation.y+Math.PI/2;
    prop.children[0].visible=true;
  };
  return {held,hide,prop};
}

// The same twelve seconds at the weighing table drive the hand, the drop
// and the tilt. Nothing lands on the pan while Chai is in the next street.
export function weighing(street:Scenery,time:number){
  const {life,o:{visit}}=street, job=life.read(BASKET), t=time%roundTime.tea;
  const row=life.read(TOWEL);
  return t<8 && !job && (!row || !!row.result) && !onStair(life,time) &&
    visit.hour>=4.5 && visit.hour<21 && !unlit(visit,market) ? t : 0;
}

export function grips(street:Scenery) {
  const pak=wrist(street,market,stops.bench,'pot-lamp',lamp(true),'handL',.52);
  const chai=wrist(street,market,stops.beam,'runner-lamp',lamp(true),'handL',.52,32);
  const chip=wrist(street,market,stops.beam,'hand-stone',s=>can(s,[0,0,0],.072,.081,lead,6),'handR',.044);
  const pan=road(.73,-7.95,.87);
  let fall=0;
  const release:NonNullable<Live['inHands']>=b=>{
    chip.held(b);
    const p=chip.prop.position;
    p.x+=(pan.x-p.x)*fall;p.z+=(pan.z-p.z)*fall;
    p.y+=(pan.y-p.y)*fall*fall;
  };
  return {
    clear(){pak.hide();chai.hide();chip.hide();},
    lit(actor:Live,who:'pak'|'chai'){
      actor.pose='bag';actor.holds=[];actor.inHands=who==='pak'?pak.held:chai.held;
    },
    stone(actor:Live,phase:number){
      if(phase<2.29 || phase>=3.1)return;
      fall=Math.max(0,(phase-2.76)/.34);
      actor.inHands=release;
    },
  };
}

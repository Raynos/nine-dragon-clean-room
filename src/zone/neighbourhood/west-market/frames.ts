import { Vector3 } from 'three/webgpu';
import type { Live } from '../../../crowd/view';
import type { Shape } from '../../../look/parts/shape';
import { BRASS, WOOD } from '../../../look/things/make';
import type { Scenery } from '../scenery';
import { dark, pale, red, rice } from './reed';
import { stops } from './stops';

const up=new Vector3(0,1,0);
function empty(s:Shape){
  s.tube([[0,-.031,-.78],[0,0,0],[0,-.031,.78]],.022,pale,7);
  for(const end of [-1,1]){
    const z=end*.74;
    s.tube([[0,-.029,z-.022],[0,-.03,z+.024]],.031,dark,6);
    for(const k of [-1,1]){
      s.tube([[k*.175,-.695,z-.154],[0,-.035,z],[k*.175,-.695,z+.154]],.009,dark,4);
      const v=z+k*.151;
      s.tube([[-.188,-.692,v],[.188,-.692,v]],.017,WOOD,5);
      s.tube([[-.136,-.854,v],[.136,-.854,v]],.011,pale,5);
      for(const r of [-1,1])s.tube([[r*.175,-.692,v],[r*.125,-.853,v]],.011,WOOD,5);
      s.tube([[k*.176,-.692,z-.154],[k*.176,-.692,z+.154]],.016,WOOD,5);
      s.box([k*.125-.022,-.864,z-.161],[k*.125+.022,-.844,z+.161],pale);
      s.tube([[k*.165,-.696,z-.039],[k*.164,-.695,z+.036]],.023,end<0?rice:red,5);
    }
  }
  s.tube([[0,-.012,.331],[0,-.017,.392]],.032,BRASS,6);
}

// Chai walks home with both frames empty so the reed slats and knotted
// cords show through. The cane rests level. Its leather loop reaches
// his moving hand even as his right shoulder rises to take the weight.
export function frames(street:Scenery){
  const part=(name:string,draw:(s:Shape)=>void)=>{
    const g=street.add('west-market',stops.beam,draw,{range:34,change:()=>!street.o.film});
    g.name='market/'+name;
    return g;
  };
  const pair=part('empty-frames',empty);
  const loop=part('frame-loop',s=>s.tube([[0,0,0],[0,1,0]],.013,dark,5));
  const v=new Vector3(),tip=new Vector3();
  const hide=()=>{pair.children[0].visible=loop.children[0].visible=false;};
  hide();
  const carry:NonNullable<Live['inHands']>=({doll,group})=>{
    const bone=(p:Vector3,k:'armR'|'handR')=>p.copy(doll.wp[doll.rig.id[k]])
      .multiply(group.scale).applyQuaternion(group.quaternion).add(group.position);
    bone(pair.position,'armR');
    pair.position.y+=.075;
    pair.rotation.y=group.rotation.y;
    bone(loop.position,'handR');
    tip.set(0,-.015,.36).applyQuaternion(pair.quaternion).add(pair.position);
    v.subVectors(tip,loop.position);
    loop.scale.y=Math.max(.001,v.length());
    loop.quaternion.setFromUnitVectors(up,v.normalize());
    pair.children[0].visible=loop.children[0].visible=true;
  };
  return {hide,carry};
}

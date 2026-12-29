import type { Vec } from '../../../core/hook';
import { card as yard } from '../../../districts/mask-yard/card';
import { card as stair } from '../../../districts/stair-below-red-door/card';
import type { Shape } from '../../../look/parts/shape';
import { BRASS } from '../../../look/things/make';
import type { Scenery } from '../scenery';
import { fallen, quiet } from './conditions';
import { PROGRAMME } from './programme';
import { bearing, incline, p, stops } from './stops';
import { blue, braid, hinge, hoop, ink, lacquer, leaf, metal, old, oval, paper, red, tin } from './woodwork';

export const slits = [135.305,135.69].map(x=>{
  const d=(x-stops.slit.x)/Math.sin(bearing);
  return p(x,stops.slit.y+1.56+d*Math.tan(incline),stops.slit.z+d*Math.cos(bearing));
});
export const rack = p(133.95,158,20.225), rackFace=32.68;
export function pulse(time:number) {
  const lap=time%12;
  return lap<1.26 ? Math.sin(Math.PI*lap/1.26)**2 :
    lap>2.4&&lap<3.1 ? .53*Math.sin(Math.PI*(lap-2.4)/.7)**2 : 0;
}
function leaves(s:Shape,a:Vec,i:number) {
  const side=i?1:-1, colour=i?leaf:blue, face=bearing*180/Math.PI-180;
  // Actual holes through the flats, with the gold lines painted around
  // the cut edges. The second one is higher, on the same sight line.
  s.at([0,0,0],face,()=>{
    for(const k of [-1,1]) {
      const y=k*.27;
      s.box([-.409,y-.083,-.023],[.409,y+.083,.02],colour);
      s.box([-.243,y-.019*k-.011,.021],[.243,y-.019*k+.011,.032],old);
      s.box([.324*k-.085,-.187,-.023],[.324*k+.085,.187,.02],colour);
      s.box([.389*k-.026,-.36,-.03],[.389*k+.026,.36,.024],old);
      for(const m of [-1,1]) oval(s,k*.39,m*.309,.027,.013,.013,BRASS,7);
    }
    hoop(s,0,0,.034,.218,.015,BRASS,24);
    for(const k of [-1,1]) {
      const x=k*.297;
      s.tube([[x,-.19,.03],[x-.025,-.05,.03],[x+.019,.106,.03],[x,.225,.03]],.009,braid,4);
      oval(s,x,.118,.035,.046,.027,i?red:paper);
    }
  });
  const y=193.258-a.y;
  for(const k of [-1,1]) {
    const foot:[number,number,number]=[135.48-a.x,y,k*.529+15.92-a.z];
    const bar:[number,number,number]=[-k*.39*Math.cos(bearing),-.333,k*.39*Math.sin(bearing)];
    s.tube([foot,bar],.023,metal,6);
    if(i===0)s.tube([[foot[0]+.038,y-.122,foot[2]],[foot[0]-.046,y-.122,foot[2]],[foot[0]-.046,y+.05,foot[2]],[foot[0]+.038,y+.05,foot[2]],[foot[0]+.038,y-.122,foot[2]]],.012,braid,5);
    if(k===side)s.tube([[foot[0],y,foot[2]],[bar[0],-.333,bar[2]+.19],bar],.012,tin,5);
  }
}
export function paperSlip(s:Shape) {
  for(let j=0;j<3;j++) {
    const x=(j-1)*.117;
    s.at([x,0,j%2?.004:0],j%2?5:-5,()=>{
      s.box([-.059,-.126,-.009],[.059,.127,.005],paper);
      s.box([-.048,.071,.005],[.04,.1,.008],red);
      for (let i=0;i<5;i++) s.box([-.043+i*.006,.046-.023*i,.006],[.031,.053-.023*i,.01],ink);
    });
  }
  s.box([-.193,-.094,.015],[.185,-.081,.022],braid);
}
function cage(s:Shape) {
  for(const k of [-1,1]) {
    const x=.436*k;
    s.box([x-.019,.81,-.022],[x+.019,1.742,.086],old);
    s.tube([[x,1.029,-.067],[x,1.139,-.069],[x,1.138,.104],[x,1.021,.103],[x,1.024,-.067]],.016,braid,6);
    s.box([-.426,1.435+k*.294-.019,-.101],[.428,1.435+k*.294+.017,.108],red);
  }
  for (let j=0;j<9;j++) {
    const x=-.39+j*.098;
    s.tube([[x,1.172,-.083],[x,1.709,-.083]],.01,metal,5);
  }
  s.box([-.452,1.731,-.147],[.452,1.787,.146],tin,{bevel:.009});
  s.tube([[-.42,1.202,.114],[-.42,1.69,.114]],.018,BRASS,7);
  s.tube([[-.337,1.215,.074],[.337,1.215,.074]],.016,braid,6);
}
export function passages(street:Scenery) {
  for(const [i,at] of slits.entries()) street.add(yard.id,at,s=>leaves(s,at,i),{range:29}).name='Audience / slit '+i;
  street.add(stair.id,rack,cage,{face:rackFace}).name='Audience / wire';
  const hingeRad=rackFace*Math.PI/180;
  const swivel=p(rack.x-.42*Math.cos(hingeRad)+.113*Math.sin(hingeRad),rack.y+1.436,
    rack.z+.42*Math.sin(hingeRad)+.113*Math.cos(hingeRad));
  street.add(stair.id,swivel,s=>{
    for(const k of [-1,1])lacquer(s,[0,k*.222-.017,-.017],[.814,k*.222+.017,.019]);
    for(let i=1;i<10;i++)s.tube([[i*.084,-.217,0],[i*.084,.228,0]],.009,metal,5);
    for(const y of [-.167,.166])hinge(s,0,y,.029);
    hoop(s,.767,0,.035,.048,.009,BRASS);
  },{face:rackFace,change(g,time,hour) {
    g.rotation.y=hingeRad-(quiet(street.o.visit.quests)||hour<6||hour>=22 ? .045 : .065+.68*pulse(time-1.24+12));
  }}).name='Audience / cage door';
  street.add(stair.id,rack,s=>s.at([0,1.318,.045],0,()=>paperSlip(s)),{
    face:rackFace,change:()=>!fallen()&&!street.life.read(PROGRAMME)?.result,
  }).name='Audience / old paper';
}

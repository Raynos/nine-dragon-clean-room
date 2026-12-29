import type { Live } from '../../../crowd/view';
import { hourAt, toSun } from '../../../look/light/hours';
import type { Shape, V3 } from '../../../look/parts/shape';
import { BARE, BRASS, DARK, INOX, STEEL, WOOD, can, worn } from '../../../look/things/make';
import { weather } from '../../city/now';
import { brings } from '../../people';
import { visitRoute } from '../residents';
import type { Scenery } from '../scenery';
import { banks } from './banks';
import { foot } from './places';
import { shun } from './shift';
import { open } from './supper';
import { cord, jade, red, slip, soot, white } from './ware';

// The west tower shades this particular uncovered table after 14:00.
// The handle of a broken spoon casts a short, moving shadow across the
// engraved lid. The long morning strokes run off the edge of the lid.
export function shadow(h:number) {
  const [x,y,z]=toSun(hourAt(h));
  return { angle:Math.atan2(-x,-z), length:Math.min(.194,.118*Math.hypot(x,z)/Math.max(.01,y)) };
}

export function dial(street:Scenery) {
  const {id,p}=banks.dial, top={...p,y:p.y+.798};
  street.add(id,top,s=>{
    can(s,[0,0,0],.221,.014,DARK,24,BRASS);
    can(s,[0,.014,0],.206,.003,jade,24);
    for(let i=7;i<=14;i++){
      const {angle}=shadow(i);
      s.at([0,0,0],angle*180/Math.PI,()=>{
        s.box([-.004,.017,i===12?.14:.167],[.004,.019,.204],i===12?red:slip);
        if(!(i%2))can(s,[0,.018,.155],.009,.003,BRASS,7);
      });
    }
    s.tube([[0,.013,0],[0,.119,0],[.016,.134,0]],.008,INOX,7,true);
    can(s,[0,.017,0],.022,.016,BRASS,9);
    s.tube([[.222,.009,0],[.274,.016,.017],[.314,.025,-.013]],.012,WOOD,6,true);
    can(s,[.305,.021,-.008],.017,.01,red,7);
  },{range:18}).name='kitchen/spoon dial';
  let last=-1, projection=shadow(12);
  street.add(id,top,s=>{
    s.box([-.007,.019,0],[.007,.020,1],soot);
  },{range:13,change(g,_time,h){
    if(h<7 || h>=14.5 || (weather()?.now??0)>0) return false;
    if(Math.abs(h-last)>.005){last=h;projection=shadow(h);}
    g.rotation.y=projection.angle;
    g.scale.z=projection.length;
  }}).name='kitchen/handle shadow';
}

// The rack is in the clear strip between the original wheel and the
// barred window. The number of spoons under the red knot is the turn.
const gate=foot(-1.8,-235.24), rack=foot(-.45,-235.77);
export const shiftAt=(hour:number)=>hour<5 || hour>=22 ? 0 : hour<8 ? 1 : hour<16 ? 2 : 3;
export function keeper() {
  const route=visitRoute({
    id:'empty-stop/sluice',coat:[.08,.27,.21],voice:'tiles',pace:1.05,
    arrives:(_t,h)=>shiftAt(h)===1 && open(),
    path:[
      {at:gate,facing:Math.PI,wait:7,pose:'over'},
      {at:rack,facing:Math.PI,wait:5,pose:'pastes'},
      {at:rack,facing:Math.PI,wait:3,pose:'behind'},
    ],
  });
  const people:Live[]=[];
  return (time:number,hour:number)=>{
    people.length=0;
    const who=route(time,hour);
    if(who) {
      who.who.seed=shun.seed;
      who.who.role=shun.role;
      people.push(who);
    }
    return people;
  };
}

function spoon(s:Shape) {
  s.tube([[0,0,0],[0,-.174,.024],[0,-.241,.03]],.011,INOX,6);
  for (const sign of [-1,1]) s.tube([[0,-.22,.026],[.041*sign,-.263,.02],[.036*sign,-.305,.035],[0,-.32,.048]],.014,STEEL,6);
  const bowl:V3[]=[[0,-.229,.03],[0,-.274,.001],[0,-.306,.037]];
  s.tube(bowl,.034,INOX,7,true);
}

export function turn(street:Scenery) {
  const {id,p}=banks.turn, {visit,game}=street.o;
  const at={...p,y:p.y+1.58};
  street.add(id,at,s=>{
    worn(s,[-.456,-.387,-.016],[.452,.131,.067],WOOD,BARE,.03);
    s.box([-.42,-.365,.069],[.419,.108,.081],jade);
    s.tube([[-.401,.03,.084],[.402,.03,.084]],.026,BRASS,8);
    for (const x of [-.278,0,.278]) {
      s.tube([[x,.044,.087],[x,.006,.163],[x,.047,.19]],.013,BRASS,6,true);
      s.box([x-.064,.067,.09],[x+.063,.102,.094],white);
    }
    s.tube([[-.399,.056,.065],[-.376,-.063,.21],[-.407,-.192,.134]],.027,red,6,true);
    s.tube([[-.31,.052,.06],[-.389,-.022,.211],[-.344,-.176,.135]],.013,cord,5);
  },{range:21}).name='kitchen/turn board';
  for(const [i,d] of [-.278,0,.278].entries()){
    street.add(id,{x:p.x+d,y:at.y+.019,z:p.z+.159},spoon,{range:18,change(g,t,h){
      g.rotation.z=.064*Math.sin(t*3.3-i);
      return shiftAt(h)>i;
    }}).name='kitchen/spoon '+i;
  }
  const sample=keeper();
  street.onEnd(brings(game.scene,{
    on:id,wakes:21,mute:true,box:{min:{...gate,z:rack.z},max:{...rack,z:gate.z}},
    now:()=>sample(visit.city.clock.now,visit.hour),
  }));
}

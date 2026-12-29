// On the street the crescent tin points through the second gate. Upstairs
// both tickets and the cake fit in the same circle. The other side of the
// rail is dressed for the view from the bridge and the way up the truss.
import type { Shape, V3 } from '../../../look/parts/shape';
import { BRASS, STEEL, WOOD, plain } from '../../../look/things/make';
import { pastry } from '../../../districts/moon-yard/site';
import type { Scenery } from '../scenery';
import { edge, enamel, ink, metal, pale, red, rim, sheet, ticket } from './metal';
import { STUB } from './stub';

const crust = plain([.68,.26,.052], {wet:.24}), cut = plain([.901,.567,.174]);
const filling = plain([.245,.064,.039]);
function cake(s: Shape, r: number, thirds: number) {
  // Short fluted crust. Each part has its own cut face and dark bean filling.
  for(let j=0;j<thirds;j++)s.at([0,0,0],120*j,()=>{
    const polar = (step:number,y:number,scale=1): V3 => {
      const a=.028+step*(Math.PI/3-.028)/4, w=r*scale*(step%2?.945:1);
      return [Math.sin(a)*w,y,Math.cos(a)*w];
    };
    for(let i=0;i<8;i++){
      const a=polar(i,.049),b=polar(i+1,.049);
      s.quad(polar(i,.002),polar(i+1,.002),b,a,crust);
      s.quad(polar(i,.049,.08),a,b,polar(i+1,.049,.08),cut);
    }
    for(const i of [0,8]) {
      const q=polar(i,.022,.481);
      s.tube([[.001,.022,0],polar(i,.022,.94)],.019,filling,6,true);
      s.tube([[q[0],.012,q[2]],[q[0],.032,q[2]]],.012,cut,6,true);
    }
    s.tube([polar(2,.05,.48),polar(4,.05,.73),polar(6,.05,.48)],.005,crust,5);
  });
}

function tin(s: Shape, r: number) {
  s.tube([[0,.002,0],[0,.076,0]],r,enamel,16,true);
  for(const y of [.012,.068])rim(s,0,y,0,r,.006,metal);
  s.tube([[0,.077,0],[0,.092,0]],r*1.035,red,16,true);
  rim(s,0,.094,0,r*.69,.006,edge,12);
  s.tube([[0,.093,0],[0,.112,0]],.024,metal,7,true);
}

function register(s: Shape) {
  s.box([-.252,0,-.211],[.252,.032,.211],WOOD,{bevel:.012});
  rim(s,0,.035,0,.177,.006,BRASS,20);
  s.at([0,.032,0],-30,()=>cake(s,.147,3));
  for(const i of [-1,1]){
    const x=.4*i;
    s.at([x,.104,-.054],-i*14,()=>{
      s.box([-.15,-.104,-.027],[.15,.109,0],enamel);
      ticket(s,.0,.009,.002,i<0?1:-1,i===1?pale:sheet);
      s.box([-.089,.066,.011],[.087,.093,.027],BRASS);
    });
  }
  for(const x of [.72,-.74])s.at([x,0,-.036],0,()=>tin(s,.142));
  // A bone handle, ground edge and two peened rivets. The blade lies flat.
  s.at([.459,.003,.15],-7,()=>{
    s.box([-.169,0,-.026],[.034,.011,.028],STEEL);
    s.box([-.163,.003,.027],[.024,.008,.034],pale);
    s.box([.033,0,-.021],[.173,.032,.018],ink);
    for(const x of [.07,.129])s.tube([[x,.032,0],[x,.036,0]],.007,edge,6,true);
  });
}

const bridge='station-road-bridge';
const rail={x:196.01,y:250.03,z:131.79}, face=12.083;
function hatch(s: Shape) {
  // Straddle the railing instead of stopping at the drop. Both straps have
  // washers and a turn-under visible when the player faces the station.
  for(const x of [-.592,.592]) {
    s.box([x-.029,.095,-.164],[x+.029,2.293,-.084],enamel);
    for (const y of [.483,1.176]){
      s.tube([[x,y-.074,.089],[x,y+.096,.089],[x,y+.096,-.206],[x,y-.07,-.206]],.022,metal,5);
      s.tube([[x,y,.085],[x,y,.147]],.042,BRASS,8,true);
    }
    s.tube([[x,.229,-.133],[x-.16*Math.sign(x),-.364,-.229]],.032,BRASS,6);
    s.tube([[x,1.676,-.101],[x,2.235,.259]],.019,metal,5);
  }
  s.box([-.744,2.234,-.247],[.744,2.281,.304],enamel);
  s.box([-.731,2.172,.291],[.73,2.268,.311],red);
  for(let i=0;i<6;i++){
    const x=i*.211-.568;
    s.box([x,2.187,.31],[x+.063,2.249,.317],sheet);
  }
  s.box([-.65,.899,.066],[.65,.94,.418],WOOD);
  s.box([-.65,.896,.397],[.65,.958,.427],metal);
  for (const x of [-.44,.44])s.tube([[x,.906,.378],[x,.453,.058]],.021,BRASS,6);
  s.at([.424,.943,.229],0,()=>tin(s,.101));
  // A second reachable punch. Its cable goes behind the hinge.
  s.tube([[.591,1.526,.07],[.487,1.386,.168],[.532,1.143,.193]],.008,ink,5);
  s.tube([[.531,1.102,.188],[.533,1.238,.195]],.022,red,6,true);
}

export function moons(place: Scenery) {
  const entry = () => place.life.read(STUB);
  // The occupied bench faces west. The tin rests on the free south end.
  place.add('station-road-end',{x:215.556,y:250.574,z:160.704},s=>{
    tin(s,.12);
    s.tube([[.079,.104,0],[-.054,.104,0],[-.003,.106,-.046]],.012,edge,6);
    s.tube([[-.054,.104,0],[-.003,.106,.046]],.012,edge,6);
  },{range:27,change(g){
    const state = entry();
    g.rotation.y = state && (state.step==='tin'||state.step==='window') ? 0 : Math.PI*.5;
  }}).name='tin compass';
  const tray={...pastry.centre,y:pastry.centre.y+pastry.size.height};
  place.add('moon-yard',tray,register,{range:41}).name='supper register';
  place.add(bridge,rail,hatch,{face,range:47}).name='waiting hatch';
  const at={...rail,y:rail.y+2.16};
  place.add(bridge,at,s=>{
    for(let i=0;i<6;i++) {
      const y=-.88+.145*i;
      s.box([-.556,y,-.144],[.556,y+.132,-.067],i===2?red:enamel);
      s.box([-.548,y,-.069],[.548,y+.016,-.054],metal);
    }
  },{face,range:47,change(g){
    const open=entry()?.choice==='hatch';
    // Roll up against the header. The hinge stays still at the top.
    g.scale.y = open ? .154 : 1;
  }}).name='waiting shutters';
  place.add(bridge,rail,s=>{
    s.at([-.223,.942,.22],0,()=>cake(s,.13,2));
    s.at([.112,.942,.231],124,()=>cake(s,.109,1));
    for(const x of [-.45,.23]){
      s.tube([[x,.941,.203],[x,1.044,.203]],.058,pale,9,true);
      s.tube([[x,1.044,.203],[x,1.047,.203]],.052,filling,9,true);
    }
  },{face,range:34,change(_,__,hour){return entry()?.choice==='hatch' && hour>=20 && hour<21;}}).name='two cups';
  place.add(bridge,rail,s=>{
    s.box([-.317,1.414,-.069],[.317,1.906,.032],enamel);
    for (const e of [-1,1])ticket(s,e*.128,1.553,.033,e<0?-1:1,sheet);
    s.box([-.075,1.761,.033],[.075,1.824,.047],pale);
    s.box([-.031,1.719,.033],[.031,1.872,.047],pale);
    for(const side of [-1,1])s.tube([[side*.142,.944,.281],[side*.142,.952,.281]],.039,edge,8,true);
  },{face,range:36,change(){return entry()?.choice==='punch';}}).name='two seats';
}

import { card } from '../../../districts/red-door/card';
import bodies from '../../../districts/red-door/bodies.json';
import type { Shape,V3 } from '../../../look/parts/shape';
import { BRASS, plain } from '../../../look/things/make';
import type { Scenery } from '../scenery';
import { fallen, leaving } from './conditions';
import { p } from './stops';
import { braid, ink, leaf, metal, old, paper, red, soot, tin } from './woodwork';

// The district draws its five existing deck boxes 3 cm below their city
// elevations. Work from the bottom outside corner of each, facing out.
export const decks = bodies.rows.filter(([type,,y,,l,h])=>type===1&&y===191.3&&l===8.3&&h===1.4).map(row=>{
  const [,x,y,z,,h,w,turn]=row, a=turn*Math.PI/180;
  return { at:p(x-Math.sin(a)*w/2,y-.03-h/2,z-Math.cos(a)*w/2), face:turn-180 };
});
const salt=plain([.36,.357,.32],{grime:.8}), dark=plain([.045,.057,.061],{wet:.39});
function cheeks(s:Shape,i:number) {
  const long = i===3 ? 2.92 : 3.31;
  for(const side of [-1,1]) {
    const x = long*side;
    s.box([x-.115,-.172,-1.43],[x+.115,.004,.016],metal);
    s.box([x-.063,-.22,-1.43],[x+.063,-.091,.009],dark);
    s.box([x-.145,-.064,.004],[x+.145,.657,.047],i===3?leaf:metal);
    for(const h of [.084,.52]) s.tube([[x,h,.034],[x,h,.093]],.047,tin,6,true);
    // Water from each fixing spreads under the ledge. Shorter marks
    // stay above the spalled corner on the narrow deck.
    for(let j=0;j<4;j++){
      const u=x+side*(.17+.042*j), depth=.15+.11*((i+j)%4);
      s.quad([u,-.012,.008],[u+.032,-.012,.008],[u+.078,depth,.008],[u-.002,depth*.68,.008],salt);
    }
  }
  s.box([-long-.03,-.212,-.41],[long+.03,-.104,-.31],dark);
}
function deck(s:Shape,i:number) {
  cheeks(s,i);
  if(i===0) {
    // Three insulated feeds cross the gap under the tailor.
    for(const y of [.44,.66,.88]) {
      const points:V3[]=[];
      for(let k=-2;k<=2;k++){
        const x=k*1.62;
        s.tube([[x,y,-.02],[x,y,.17]],.044,metal,5);
        s.tube([[x,y,.083],[x,y,.147]],.083,paper,7,true);
        points.push([x,y,.161]);
        if(k<2)points.push([x+.82,y-.069,.163]);
      }
      s.tube(points,.02,ink,4);
    }
  } else if(i===1) {
    // Old lashings under the table. Their support is the breaking deck.
    for(const side of [-1,1]) {
      const a=3.18*side;
      s.tube([[a,.005,-1.6],[a*.86,-.17,-.37],[a*.55,-.17,-.37]],.052,metal,6);
      s.tube([[a,-.18,-.39],[a*.45,-.24,-.39],[0,-.303,-.41]],.032,braid,5);
    }
    for(let n=0;n<6;n++)s.box([-.85+.291*n,-.216,-1.56],[-.61+.291*n,.006,-.21],n===2?red:old);
  } else if(i===2) {
    // The cart's bent waste pipe ends in a strapped pan.
    s.tube([[-2.2,.96,-.04],[-2.2,.862,.123],[-2.09,.12,.133],[-1.98,-.256,-.49],[.86,-.232,-.51]],.089,metal,8);
    for(const x of [.77,1.82])s.box([x-.03,-.55,-.962],[x+.03,.004,-.93],dark);
    s.box([.62,-.49,-.943],[1.976,-.352,-.209],tin,{bevel:.034});
    for(const x of [.77,1.82])s.tube([[x,-.004,-.196],[x,-.513,-.19],[x,-.51,-.966]],.03,metal,5);
  } else if(i===3) {
    // A split heat shield, repaired with whatever enamel was at hand.
    for(let k=0;k<9;k++) {
      const x=-2.774+k*.584,z=k%2?-.189:-.211;
      s.box([x,-.093,-1.72],[x+.564,.006,z],k===4?leaf:k===5?tin:metal);
      for(const end of [-1.42,-.298]) s.tube([[x+.27,-.11,end],[x+.27,-.08,end]],.029,BRASS,6,true);
    }
    s.tube([[-2.81,.01,.036],[.11,-.154,.04],[2.802,.016,.04]],.026,tin,5);
  } else {
    // A small winding drum above the last turn of the long stair.
    for (const x of [-.601,.601]) {
      s.box([x-.034,-.45,-.75],[x+.034,.014,-.31],metal);
      s.tube([[x-.056,-.312,-.47],[x+.056,-.312,-.47]],.242,red,12,true);
    }
    s.tube([[-.747,-.312,-.47],[.747,-.312,-.47]],.14,old,10,true);
    for(let i=0;i<9;i++) {
      const x=-.44+i*.08;
      s.tube([[x,-.312,-.47],[x+.067,-.312,-.47]],.161,braid,10,true);
    }
    s.tube([[.21,-.442,-.37],[.743,-.438,-.354],[1.72,-.388,-.301],[3.284,-.14,-.24]],.028,braid,5);
  }
}
export function backs(street:Scenery) {
  for(const [i,{at,face}] of decks.entries()) street.add(card.id,at,s=>deck(s,i),{
    face,range:50,change:()=>i!==1||!fallen()&&!leaving(street.o.visit.quests),
  }).name='Audience / soffit '+i;
}

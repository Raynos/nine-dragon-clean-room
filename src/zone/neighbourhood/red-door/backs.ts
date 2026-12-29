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
// The existing stone arch is 1.20 m deep. Its shoulders run from
// z=-1.305 to -.095, and begin 70 mm below this lip. Use separate
// supports for the return below the floor and the iron on the front.
function cheeks(s:Shape,i:number) {
  const long=i===3?2.92:3.31;
  for(const side of [-1,1]){
    const x=long*side;
    s.box([x-.115,-.24,-.049],[x+.115,.007,.08],metal);
    s.box([x-.063,-.275,.045],[x+.063,-.094,.169],dark);
    s.box([x-.145,-.068,-.004],[x+.145,.657,.047],i===3?leaf:metal);
    for(const h of [.084,.52])s.tube([[x,h,.034],[x,h,.093]],.047,tin,6,true);
    // The inner shoe bolts into the underside at the back of the arch.
    s.box([x-.092,-.132,-2.13],[x+.092,.006,-1.37],metal);
    for (const z of [-1.52,-1.987])s.tube([[x,-.168,z],[x,-.12,z]],.044,tin,6,true);
    for(let j=0;j<4;j++){
      const u=x+side*(.17+.042*j), depth=.15+.11*((i+j)%4);
      s.quad([u,-.009,.008],[u+.032,-.009,.008],[u+.078,depth,.008],[u-.002,depth*.68,.008],salt);
    }
  }
  s.box([-long-.03,-.212,.063],[long+.03,-.104,.148],dark);
  s.box([-long-.03,-.142,-1.844],[long+.03,-.068,-1.735],dark);
}
function deck(s:Shape,i:number) {
  cheeks(s,i);
  if(i===0) {
    // Three insulated feeds cross the gap under the tailor. The return
    // hangs from the rear shoe on smaller porcelain bobbins.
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
    const cable:V3[]=[];
    for(let k=-2;k<=2;k++){
      const x=1.61*k;
      s.tube([[x,-.135,-1.79],[x,-.245,-1.79]],.052,paper,6,true);
      cable.push([x,-.247,-1.79]);
      if(k<2)cable.push([x+.81,-.33,-1.79]);
    }
    s.tube(cable,.022,ink,5);
  } else if(i===1) {
    // Split planks, lashed from the ends of the breaking deck.
    for(const side of [-1,1]) {
      const a=3.18*side;
      s.tube([[a,.17,.027],[a*.86,-.17,.207],[a*.55,-.17,.173]],.052,metal,6);
      s.tube([[a,-.18,.159],[a*.45,-.24,.171],[0,-.34,.182]],.032,braid,5);
    }
    for(let n=0;n<6;n++){
      const x=-.85+.291*n;
      s.box([x,-.255-(n%3)*.029,.087],[x+.24,.032,.144],n===2?red:old);
      s.box([x,-.066,-2.43],[x+.24,.003,-1.462],n===2?red:old);
      s.tube([[x+.117,-.139,-1.796],[x+.117,-.184,-1.796]],.027,BRASS,6,true);
    }
  } else if(i===2) {
    // The cart's bent waste pipe ends in a strapped pan.
    s.tube([[-2.2,.96,-.04],[-2.2,.862,.123],[-2.09,.12,.133],[-1.98,-.256,.241],[.86,-.232,.251]],.089,metal,8);
    for(const x of [.77,1.82])s.box([x-.03,-.55,-.042],[x+.03,.004,.006],dark);
    s.box([.62,-.49,-.025],[1.976,-.352,.448],tin,{bevel:.034});
    for(const x of [.77,1.82])s.tube([[x,.026,.002],[x,-.073,.455],[x,-.513,.465],[x,-.51,-.031]],.026,metal,5);
    // The waste pipe passes into the same bay behind the arch.
    s.tube([[-2.205,.008,-1.55],[-2.205,-.28,-1.556],[-2.205,-.335,-3.05],[-2.205,.003,-3.08]],.071,metal,7);
    s.tube([[-2.316,.007,-2.87],[-2.316,-.423,-2.87],[-2.094,-.423,-2.87],[-2.094,.006,-2.87]],.024,tin,5);
  } else if(i===3) {
    // A split heat shield, repaired with whatever enamel was at hand.
    for(let k=0;k<9;k++){
      const x=-2.774+k*.584, repair=k===4?leaf:k===5?tin:metal;
      s.box([x,-.064,-2.86],[x+.564,.006,-1.412],repair);
      s.box([x,-.431+(k%2)*.037,.017],[x+.564,.009,.064],repair);
      s.tube([[x+.27,-.087,.041],[x+.27,-.087,.088]],.026,BRASS,6,true);
      s.tube([[x+.27,-.089,-2.697],[x+.27,-.051,-2.697]],.029,BRASS,6,true);
    }
    s.tube([[-2.81,.01,.036],[.11,-.154,.04],[2.802,.016,.04]],.026,tin,5);
  } else {
    // A winding drum outside the lintel and its sister pulley underneath.
    for (const x of [-.601,.601]) {
      s.box([x-.034,-.45,-.045],[x+.034,.014,.264],metal);
      s.tube([[x-.056,-.358,.242],[x+.056,-.358,.242]],.242,red,12,true);
      s.tube([[x,-.118,-1.788],[x,-.422,-1.788]],.047,metal,6);
    }
    s.tube([[-.747,-.358,.242],[.747,-.358,.242]],.14,old,10,true);
    s.tube([[-.691,-.39,-1.788],[.699,-.39,-1.788]],.17,soot,10,true);
    for(let i=0;i<9;i++) {
      const x=-.44+i*.08;
      s.tube([[x,-.358,.242],[x+.067,-.358,.242]],.161,braid,10,true);
    }
    s.tube([[.21,-.488,.341],[.743,-.438,.357],[1.72,-.388,.27],[3.284,-.14,.144]],.028,braid,5);
  }
}
export function backs(street:Scenery) {
  for(const [i,{at,face}] of decks.entries()) street.add(card.id,at,s=>deck(s,i),{
    face,range:50,change:()=>i!==1||!fallen()&&!leaving(street.o.visit.quests),
  }).name='Audience / soffit '+i;
}

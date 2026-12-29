// Work in the socket's frame. The old joint runs out towards Drain. A
// second round of repairs turns under the closed side of the seller's tent.
import type { Shape } from '../../look/parts/shape';
import { BLACK, BRASS, can, DARK, dyed, p, RUB, turned } from '../../look/things/make';
import { cane, copper, cream, glaze, grain, pi } from './materials';

const mortar = p('concrete-plain',[1.22,1.18,1.01],{wet:.32,grime:.78});
const grout = dyed([.087,.064,.044],{wet:.59});

function socket(s: Shape) {
  // The dark strainer seals against the floor. The slits between the ribs
  // are real gaps. Keep the rim and screws within 18 mm of the walking slab.
  turned(s,[0,-.008,0],[[.249,0],[.233,.019],[.227,.022],[.179,.022],[.177,.008]],BRASS,28,
    { paints: [copper,RUB,BRASS,copper] });
  can(s,[0,-.01,0],.18,.015,BLACK,24);
  for(let i=-4;i<=4;i++){
    const x=i*.037, z=Math.sqrt(.179**2-x*x);
    s.box([x-.007,.003,-z],[x+.007,.012,z],i===2?BRASS:DARK,{skip:'y',bevel:.002});
  }
  for(let i=0;i<8;i++)s.at([0,0,0],45*i+9,()=>{
    can(s,[.204,.013,0],.0095,.004,i===3?RUB:copper,6);
    s.box([.198,.016,-.0015],[.21,.018,.0015],BLACK,{skip:'y'});
  });
}

// An uneven joint. Original dark bed, chipped patch, a butterfly staple
// across the face at the big steps. Every layer bears on the one below it.
function repair(s:Shape,angle:number,length:number,seed:number,feed=false) {
  s.at([0,0,0],angle,()=>{
    let x=.229, z=0;
    for(let i=0;x<length;i++){
      const stop=Math.min(length,x+.21+.108*(1+Math.cos(seed+2.73*i)));
      const dz=.033*Math.sin(i*4.2+seed), mid=(x+stop)/2;
      const at=(z+dz)/2, wide=(i+seed)%3===0?.083:.034;
      s.quad([x,.003,z+wide],[stop,.003,dz+wide*.61],[stop,.003,dz-wide],[x,.003,z-wide*.74],mortar);
      s.quad([x,.005,z+.012],[stop,.005,dz+.008],[stop,.005,dz-.012],[x,.005,z-.011],grout);
      if ((i+seed)%3===0) {
        s.at([mid,0,at],4*seed-7,()=>{
          s.box([-.038,-.005,-.119],[.038,.008,.119],copper,{bevel:.005});
          s.box([-.022,.006,-.083],[.022,.011,.083],i%2?BRASS:glaze,{skip:'y'});
          for(const q of [-.093,.093])can(s,[0,.008,q],.014,.004,BRASS,6);
        });
      }
      if(feed && stop-x>.12) for(let j=0;j<6;j++){
        const f=(j+.5)/6, a=x+(stop-x)*f, b=at+.056+.035*Math.sin(seed+j*17+i);
        s.at([a,0,b],i*19+j*77,()=>{
          s.box([-.008,-.002,-.004],[.008,.009,.004],j%2?grain:cane,{skip:'y'});
        });
      }
      x=stop; z=dz;
    }
  });
}

export function paving(s:Shape) {
  for(const [a,l,h] of [[-41,6.18,1],[-76,.78,3],[-118,3.44,6],[93,.78,3],[139,1.03,8],[185,.61,9]] as const)
    repair(s,a,l,h);
  repair(s,6,4.26,5,true);
  for(let i=0;i<16;i++){
    const a=i*2*pi/16, r=.31+Math.sin(3*a)*.033;
    s.at([r*Math.cos(a),0,r*Math.sin(a)],-i*22.5-8,()=>{
      if(i===1||i===9||i===10)return;
      s.box([-.052,-.009,-.034],[.041,.004+.002*(i%3),.035],i%4===1?glaze:i%5===0?cream:mortar,{bevel:.005});
    });
  }
  socket(s);
}

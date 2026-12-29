// People who do not want a fight use the sea side of the road. The cut
// from the old notice is folded into a wheel and tied over the handrail.
import type { Shape, V3 } from '../../../look/parts/shape';
import { PIECES } from '../../../districts/station-road/edge';
import { line } from '../../../rides/city-train';
import type { Scenery } from '../scenery';
import { edge, enamel, metal, pale, red } from './metal';

const station = 'station-road';
const posts = [27.67,31.8,36.19,40.32,44.15,47.57,51.22,56.42,58.15];
export const ties = PIECES.filter(p=>posts.some(z=>Math.abs(p.at[2]-z)<.03));
const loose = (z:number) => Math.abs(z-36.19)<.03 || Math.abs(z-51.22)<.03;
const middle = { x:186.5,y:250.12,z:43 };

// The porter rings down the road. A little parcel trolley answers the
// station bell in the east. The 6:10 uses its own signal and has priority.
export function bell(now: number, hour: number, delay = 0) {
  if (line.taken || line.wanted || hour<5 || hour>=23) return 0;
  const u=((now-delay)%29+29)%29;
  return u<2.8 ? Math.sin(u*Math.PI/2.8)**2 : 0;
}

function wheel(s: Shape) {
  for(let n=0;n<4;n++){
    const point=(x:number,y:number,z:number):V3=>
      n===0 ? [x,y,z] : n===1 ? [-y,x,z] : n===2 ? [-x,-y,z] : [y,-x,z];
    const a=point(.006,-.009,0), b=point(.172,.04,-.014);
    const c=point(.109,.113,.019),d=point(.011,.021,.011);
    const e=point(.041,.065,.044),f=point(.006,.013,.018);
    s.quad(a,b,c,d,red);
    s.quad(d,c,b,a,pale);
    s.quad(b,c,e,f,pale);
    s.quad(f,e,c,b,red);
  }
  s.tube([[0,0,-.029],[0,0,.034]],.024,edge,8,true);
}

export function rail(street:Scenery) {
  // The drop knows where each real rail stands. Nothing crosses the lift
  // sill. Leave the walking face of the rail and the path of the lens free.
  street.add(station,middle,s=>{
    for(const {at:[x,y,z],turn} of ties) {
      s.at([x-middle.x,y-middle.y,z-middle.z],turn,()=>{
        s.box([-.036,1.188,-.069],[.036,1.279,.069],enamel);
        s.tube([[0,1.239,0],[0,1.573,-.071],[0,1.573,-.001]],.013,metal,6);
        s.tube([[-.043,1.201,.063],[.043,1.261,.063]],.008,pale,5);
      });
      if(!loose(z))
        s.at([x-middle.x,1.573+y-middle.y,z-middle.z],turn+36,()=>wheel(s));
    }
  },{range:48}).name='the paper way';
  // A tight knot on the other seven. The two loose ones answer each other
  // across the gap. Rotate in the plane of the paper, never through a post.
  for(const {at:[x,y,z],turn} of ties) {
    if(!loose(z))continue;
    street.add(station,{x,y:y+1.573,z},wheel,{face:turn+36,range:30,change(g,t,h){
      g.rotation.z=.14*Math.sin(t*2.8-z)+Math.PI*2*bell(t,h,z/19);
    }}).name='loose paper wheel';
  }
}

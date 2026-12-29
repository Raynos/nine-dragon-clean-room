// The train company punches the same shapes into a passenger's card and
// the brass at each stop. Keep the dark backing recessed in the apertures.
import type { Shape } from '../../../look/parts/shape';
import { edge, enamel, ink, metal, pale, red } from './metal';

export function stencil(s:Shape,n:number) {
  s.box([-.316,-.213,-.058],[.316,.213,-.009],enamel);
  s.box([-.271,-.165,-.01],[.271,.165,0],ink);
  s.box([-.273,.142,.001],[.273,.184,.031],red);
  const plate=(x:number,y:number,u:number,v:number)=>s.box([x,y,.001],[u,v,.023],pale);
  if(n===0){
    for(const side of [-1,1])plate(side*.223-.05,-.166,side*.223+.05,.142);
    plate(-.173,-.166,.173,-.116);
    plate(-.173,-.045,.173,.013);
    plate(-.173,.084,.173,.142);
  }else if(n===1){
    plate(-.273,-.166,.273,.142);
    // An enamel hand, heel and spindle below the station clock.
    s.tube([[-.061,-.093,.04],[.062,.092,.04]],.027,ink,5,true);
    s.tube([[-.061,-.093,.023],[-.061,-.093,.081]],.048,red,8,true);
    s.tube([[-.061,-.093,.081],[-.061,-.093,.097]],.017,metal,6,true);
  }else{
    plate(-.273,-.166,.273,-.124);
    plate(-.273,.10,.273,.142);
    for(const x of [-.21,-.07,.07,.21])plate(x-.041,-.124,x+.041,.10);
  }
  for(const x of [-.294,.294]) {
    s.box([x-.018,-.199,-.01],[x+.018,.196,.038],metal);
    for(const y of [-.159,.159])s.tube([[x,y,.038],[x,y,.051]],.014,edge,6,true);
  }
}

export function crown(s:Shape) {
  // Two straps return across the cabinet top. The two sides read alike
  // through a power cut. Leave the original gauge and shutters free.
  for(const x of [-.252,.252]){
    s.box([x-.025,-.29,-.468],[x+.025,-.247,.018],metal);
    for(const z of [0,-.46])s.box([x-.025,-.265,z-.015],[x+.025,.076,z+.015],metal);
  }
  s.at([0,0,.061],0,()=>stencil(s,0));
  s.at([0,0,-.521],180,()=>stencil(s,0));
}

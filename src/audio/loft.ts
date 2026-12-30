import type { Recipe } from './sfx';
import { rand } from './voice';

// Short sounds at the bird itself. The existing 'wings' is for the
// whole loft. A single upstroke has a dry snap and a much softer rush.
export const loft = {
  'pigeon-clap': { g:.68, sp:.82, ref:3.1, fn:s=>{
    s.noise({dur:.022,a:.002,peak:.21,f:2100,f2:3970,q:.98,type:'bandpass'});
    s.noise({dur:.086,a:.018,peak:.31,color:'p',f:771,f2:2279,f3:460,q:.86});
    s.noise({t:.019,dur:.068,a:.012,peak:.093,f:5510,f2:3025,q:.68,type:'highpass'});
  } },
  'pigeon-feet': { g:.68, sp:1.11, ref:2.7, fn:s=>{
    const second=rand(.012,.026);
    for(const t of [0,second]) {
      s.noise({t,dur:.022,a:.001,peak:.146,f:3316,f2:1389,q:1.6});
      s.tone({t,dur:.049,a:.002,peak:.051,f:775,f2:689});
    }
    s.ring({t:second,f:1791,r:[1,1.605,2.46],peak:.017,dur:.12});
  } },
  // The rough onset is in the breath, with a low rolling fundamental
  // and a brighter second partial. Keep both short enough to let go.
  'pigeon-coo': { g:.73, sp:.39, ref:3.6, fn:s=>{
    const k=rand(.98,1.02);
    s.noise({dur:.32,a:.067,lin:true,peak:.146,color:'b',f:272,f2:398,f3:223,q:2.3});
    s.tone({dur:.29,a:.068,hold:.035,lin:true,peak:.061,f:196*k,f2:224*k,f3:201*k,gl:.112});
    s.tone({t:.056,dur:.149,a:.044,lin:true,peak:.018,f:416*k,f2:453*k,f3:416*k,gl:.057});
    for(let i=0;i<4;i++) {
      const t=.23+i*.081, f=(286-i*19)*k;
      s.tone({t,dur:.155,a:.022,lin:true,peak:.044-i*.006,f,f2:f*.909,f3:f*.87,gl:.05});
      s.noise({t,dur:.151,a:.03,peak:.111,color:'p',f:f*1.24,f2:f*.96,q:3.9});
    }
  } },
} satisfies Record<string, Recipe>;

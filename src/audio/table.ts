import type { Recipe } from './sfx';
import { rand } from './voice';

// A porcelain foot sliding free on varnish. The cupboard answers more
// strongly on the return, when the bowl comes down nearly empty.
export const table = {
  'dish-lift': { g:.6, sp:.46, ref:2.16, fn:s=>{
    s.noise({dur:.062,a:.007,peak:.143,f:1231,f2:2920,color:'p',q:1.1});
    s.ring({t:.008,dur:.083,peak:.036,f:1861,r:[1,2.14,3.75]});
  } },
  'dish-down': { g:.65, sp:.48, ref:2.16, fn:s=>{
    s.tone({dur:.061,a:.001,peak:.18,f:339,f2:217});
    s.noise({dur:.028,a:.001,peak:.265,f:2110,f2:878,q:.87});
    s.ring({dur:.14,peak:.095,f:1984,r:[1,2.16,3.8]});
    s.ring({t:.016,dur:.099,peak:.034,f:1993,r:[1,2.18]});
  } },
  // The breath rush narrows to two irregular bubbles and a much lower
  // swallow as the bowl moves away. Keep these under the shopkeeper.
  sip: { g:.73, sp:1.3, ref:2.25, fn:s=>{
    const t=rand(.114,.163), f=rand(790,1165);
    s.noise({dur:t+.052,a:.038,lin:true,peak:.159,f:1710,f2:3342,f3:1634,q:1.2,color:'p'});
    s.noise({t:.028,dur:t,a:.016,lin:true,peak:.074,f:5087,f2:3247,q:.8});
    for(const when of [t*.53,t]) {
      const k=rand(.77,1.27);
      s.tone({t:when,dur:.031,a:.004,peak:.02,f:f*k,f2:f*k*1.44});
      s.noise({t:when,dur:.029,a:.002,peak:.133,f:1466*k,f2:2309*k,q:2.2});
    }
    s.noise({t:t+.062,dur:.129,a:.032,peak:.221,f:608,f2:241,color:'b',q:1.27});
    s.tone({t:t+.076,dur:.092,a:.021,peak:.038,f:233,f2:136});
  } },
  bite: { g:.58, sp:1.35, ref:2.1, fn:s=>{
    s.noise({dur:.112,a:.015,peak:.183,f:1323,f2:460,color:'p',q:1.08});
    for (let i=0;i<5;i++) {
      const t=i*.016+rand(0,.013), f=rand(2550,6835);
      s.noise({t,dur:.03,a:.001,peak:.14-i*.017,f,f2:.47*f,q:1.45});
    }
    s.noise({t:.19,dur:.069,a:.021,peak:.138,f:596,f2:1233,color:'b',q:1.13});
  } },
} satisfies Record<string, Recipe>;

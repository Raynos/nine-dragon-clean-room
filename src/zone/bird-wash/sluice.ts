// The two inlets use different routes. The pantry is behind the lining.
// Neither rinse water nor spilled grain goes through the food counter.
import type { Shape, V3 } from '../../look/parts/shape';
import { ball, BRASS, can, DARK, INOX, plain, STEEL, turned, WOOD } from '../../look/things/make';
import { circle, copper, cream, glaze, indigo, pi, plum } from './materials';
import { local, socket } from './site';

function pail(s: Shape) {
  const x=.405, z=.143;
  // A clip under the rim. The bottom has been taken out for a union.
  for(const a of [-.108,.108]){
    s.tube([[x+a,.436,0],[x+a,.436,.256],[x+a,.466,.266]],.014,DARK,6,true);
    s.tube([[x+a,.434,.22],[x+a,.25,.034]],.018,copper,5,true);
  }
  turned(s,[x,.379,z],[[.046,0],[.105,.06],[.129,.262],[.124,.272],[.103,.261],
    [.082,.074],[.044,.049],[.04,0]],STEEL,16,{paints:[copper,glaze,glaze,cream,cream,STEEL,STEEL]});
  circle(s,[x,.64,z],.124,.011,cream);
  const bail=Array.from({length:13},(_,i):V3=>[x+.132*Math.cos(i*pi/12),.591+.19*Math.sin(i*pi/12),z]);
  s.tube(bail,.006,INOX,5);
  s.tube(bail.slice(5,8),.017,WOOD,7,true);
  for(const k of [-.125,.125])ball(s,[x+k,.59,z],.021,BRASS,6);
  s.tube([[x,.405,z],[x,-4.215,z],[.5,-4.313,z],[1.199,-4.349,-.45]],.035,copper,8);
  for(const h of [.345,.138,-.008,-4.065])can(s,[x,h,z],.054,.044,BRASS,9);
  can(s,[x,-.012,z],.094,.029,DARK);
  can(s,[x,-4.053,z],.122,.06,DARK);
}

// Glazed sump on two cradles. The dark straps climb clear of its belly and
// fasten into the actual y96 underside on both sides. Last valve is shut.
function sump(s: Shape) {
  turned(s,[0,-.553,0],[[0,0],[.24,.019],[.45,.107],[.53,.282],[.55,.86],[.491,1.001],
    [.362,1.065],[.094,1.114],[.083,1.154],[0,1.154]],glaze,22,
    { paints:[plum,copper,indigo,glaze,cream,cream,copper,copper,BRASS] });
  for(const h of [-.31,-.226,.237,.275])circle(s,[0,h,0],h<0?.526:.541,.021,h<0?copper:cream,20);
  for(const x of [-.247,.247]){
    for(const k of [-1,1]){
      const z=.521*k;
      s.box([x-.127,.733,z-.115],[x+.127,.829,z+.115],STEEL,{bevel:.014});
      for(const a of [-.077,.077])can(s,[x+a,.696,z],.028,.052,BRASS,6);
      s.box([x-.042,-.36,z-.024],[x+.042,.77,z+.024],copper,{bevel:.006});
      s.box([x-.054,-.063,z-.036],[x+.054,.016,z+.036],plum,{bevel:.007});
      s.tube([[x,-.353,z],[x,-.531,.35*k],[x,-.563,0]],.052,DARK,4,true);
    }
  }
  s.tube([[0,-.45,0],[0,-.68,0],[.08,-.767,0],[.329,-.767,0]],.068,copper,8,true);
  s.tube([[.285,-.767,0],[.382,-.767,0]],.082,BRASS,8,true);
  can(s,[.159,-.931,0],.032,.117,DARK,8);
  circle(s,[.159,-.935,0],.151,.022,plum,12);
  for(const x of [0,60,120])s.at([.159,-.935,0],x,()=>{
    s.tube([[-.15,0,0],[.15,0,0]],.011,plum,4);
  });
}

export function sluice(s: Shape) {
  pail(s);
  s.at([1.25,-4.8,-.45],0,()=>sump(s));
  const [x,,z]=local(socket);
  s.tube([[x,-3.951,z],[x,-4.117,z],[x+.052,-4.193,z-.086],
    [1.077,-4.308,-.376],[1.155,-4.395,-.443]],.064,copper,8,true);
  can(s,[x,-4.095,z],.179,.112,DARK,14);
  circle(s,[x,-4.092,z],.134,.022,BRASS,12);
  for(const k of [.185,.438,.731]) {
    const a=(x+.052)*(1-k)+1.077*k, b=(z-.086)*(1-k)-.376*k;
    s.box([a-.061,-4.22-.117*k,b-.062],[a+.061,-3.99,b+.062],STEEL);
    ball(s,[a,-4.193-.115*k,b],.088,plain([.25,.12,.058],{wet:.5}),8);
  }
}

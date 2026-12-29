import type { Paint, Shape, V3 } from '../../../look/parts/shape';
import { BRASS, plain } from '../../../look/things/make';

export const timber: Paint={scan:'wood-dark',tint:[.71,.5,.32],grime:.68,wet:.62};
export const zinc: Paint={scan:'metal-sheet',tint:[.29,.42,.43],wet:.73,grime:.48};
export const bight=plain([.42,.261,.118],{wet:.34});
export const pitch=plain([.031,.044,.059],{wet:.61});
export const green=plain([.021,.302,.284],{wet:.41});
export const coral=plain([.83,.095,.066],{wet:.47});
export const bone=plain([.95,.736,.435],{wet:.34});
export const lit=plain([2.47,.98,.25],{glow:.67});
export const foam=plain([.46,1.21,1.01],{wet:.66,glow:.35});

export function loop(s:Shape,[x,y,z]:V3,r:number,paint:Paint=BRASS,thick=.01){
  s.tube(Array.from({length:13},(_,i)=>{
    const a=i*Math.PI/6;
    return [x+r*Math.sin(a),y,z+r*Math.cos(a)] as V3;
  }),thick,paint,5);
}

export function seven(s:Shape,[x,y,z]:V3) {
  for(let i=0;i<7;i++) {
    const h=y+.061*i;
    s.box([x-.018,h,z],[x+(i%3?.042:.091),h+.016,z+.007],i===6?coral:bone);
  }
}

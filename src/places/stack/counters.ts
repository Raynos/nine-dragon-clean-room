import { SQUARE_Y, type District } from '../../ground/atlas';
import type { Build, P3 } from '../build';

// The service mark stands in front of each stall, in the same coordinate
// system as its owner. Right and front are local to the face of the sign.
interface Stall {
  id: string;
  district: District;
  mark: P3;
  yaw: number;
  reach: number;
  shift: number;
  apron: number;
  age: number;
  sex: number;
}

export const STALLS = [
  // S3. Keep the gallery traffic lane at z=-45 clear in front of the display.
  { id:'smith', district:'square', mark:[-20,5,-44], yaw:0, reach:2.22, shift:0, apron:.705, age:44, sex:0 },
  { id:'pang', district:'station', mark:[51.8,11,11.7], yaw:Math.PI, reach:1.69, shift:0, apron:.71, age:21, sex:1 },
  { id:'ho', district:'market', mark:[-70,6,51.4], yaw:-Math.PI/2, reach:1.64, shift:-1.13, apron:.7, age:52, sex:0 },
  { id:'fei', district:'steps', mark:[-80.6,0,84.3], yaw:Math.PI, reach:1.61, shift:.91, apron:.69, age:27, sex:1 },
  { id:'fong', district:'ward', mark:[37.5,-30,-57.8], yaw:Math.PI, reach:1.74, shift:.06, apron:.76, age:39, sex:0 },
  { id:'chow', district:'vein', mark:[-42.3,-44,10.2], yaw:0, reach:1.04, shift:0, apron:.64, age:49, sex:1 },
] as const satisfies readonly Stall[];
export type Counter = typeof STALLS[number];
export const MARKS = Object.fromEntries(STALLS.map(s=>[s.id,s.mark])) as Record<Counter['id'],P3>;

export function onStall(s:Counter, right=0, front=0, up=0){
  const c=Math.cos(s.yaw), d=Math.sin(s.yaw);
  right+=s.shift; front-=s.reach;
  return { x:s.mark[0]+c*right+d*front, y:SQUARE_Y+s.mark[1]+up, z:s.mark[2]-d*right+c*front };
}

export function counters(b:Build,district:District){
  for(const s of STALLS){
    if(s.district!==district) continue;
    const box=(x:number,z:number,lo:number,hi:number,w:number,l:number)=>{
      const p=onStall(s,x,z),a=(s.id==='ho'?l:w)/2,c=(s.id==='ho'?w:l)/2;
      b.box('metal',[p.x-a,p.x+a],[p.y+lo,p.y+hi],[p.z-c,p.z+c],{ghost:true});
    };
    box(0,0,0,.97,2.21,.765);
    box(0,0,2.04,2.54,2.38,.8);
    for(const side of [-1,1]) box(side*1.046,-.28,.97,2.08,.08,.08);
  }
}

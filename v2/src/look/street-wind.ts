import type { BufferAttribute } from 'three/webgpu';
import type { Vec } from '../core/hook';
import { awningDrop } from '../core/canvas-roof';
import { BLUE_TOWEL, shopApron, type StreetShop } from './street-plan';

// One short gust moving east. A second, weaker pull trails the first.
// Keep long gaps so the player can read the window and listen to Shan.
export function breeze(seconds: number, x: number, delay = 0): number {
  const phase = (seconds-(x+110)*.139-delay+18)%18;
  if (phase>=4.6) return 0;
  const soft = Math.sin(Math.PI*phase/4.6);
  return soft*soft*(.69+.414*Math.sin(phase*3.433));
}

export type ClothSection = { end:number; shop?:StreetShop };

// The seam above a stripe is duplicated across faces. Calculate from
// the same resting position on both sides so no daylight shows through.
export function streetWind(positions:BufferAttribute, first:number, sections:ClothSection[], floor:number, phone:boolean) {
  const data=positions.array;
  const movable:number[]=[];
  let i=first;
  for (const {end,shop} of sections) {
    const edge=shop && shop.wall+shop.out*(shopApron(shop.id)+.036);
    for (;i<first+end;i++) {
      const p=i*3,x=data[p],y=data[p+1],z=data[p+2];
      if(shop) {
        if (Math.abs(z-edge!)>.0001) continue;
        const length=floor+shop.y+3.16+awningDrop((x-shop.x)*shop.out,1)-y;
        // The last two rows belong to the scalloped fringe. The bar,
        // shade and rain collision surface all stay fixed.
        if(length<.15 || length>.22) continue;
        movable.push(p,x,y,z,length,shop.out,shop.y>0?0:.443);
      } else {
        const second=x>BLUE_TOWEL.x+.74;
        const drop=(floor+BLUE_TOWEL.y+.696-y)/(second ? .74 : 1.35);
        if(drop<.072) continue;
        movable.push(p,x,y,z,drop,0,(second ? .113 : 0)+.098*drop);
      }
    }
  }
  const points=new Float32Array(movable);
  const run=sections.at(-1)?.end??0;
  let last=-1,still=true;
  return (seconds:number,eye:Vec) => {
    if(Math.abs(eye.z+28)>27 || Math.abs(eye.y-floor)>26 || eye.x> -37 || eye.x< -134) return;
    const frame=Math.floor(seconds*(phone?30:60));
    if(last===frame) return;
    last=frame;
    let moving=false;
    for(let j=0;j<points.length;j+=7) {
      const p=points[j],x=points[j+1],y=points[j+2],z=points[j+3],v=points[j+4],out=points[j+5];
      const wind=breeze(seconds,x,points[j+6]);
      if(wind===0) {
        if(!still) { data[p]=x;data[p+1]=y;data[p+2]=z; }
        continue;
      }
      moving=true;
      if(out) {
        const angle=wind*(.294+.116*Math.sin(x*3.074-seconds*8.327));
        data[p+1]=y+v*(1-Math.cos(angle));
        data[p+2]=z+out*v*Math.sin(angle);
      } else {
        const push=wind*v*v*(.148+.047*Math.sin(8.73*z-6.412*seconds+v*3.48));
        data[p]=x+push;
        data[p+1]=y+push*push*.683;
      }
    }
    if(moving || !still) {
      positions.clearUpdateRanges();
      positions.addUpdateRange(first*3,run*3);
      positions.needsUpdate=true;
    }
    still=!moving;
  };
}

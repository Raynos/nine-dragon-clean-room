import { SQUARE_Y } from '../../ground/atlas';
import type { Build, Shade } from '../build';

// Hand-cut thresholds in existing walls. Depth increases into each room.
// All controls, furniture and walls use these same local axes.
export const BACKROOMS = [
  { id:'minute', district:'station', floor:'T2', side:'north', x:45, z:34, h:5, dx:0, dz:-1, width:2.65, depth:5.24, door:.97, finish:'metal', title:'The Missing Minute' },
  { id:'print', district:'market', floor:'K-hall', side:'east', x:-34, z:12, h:-12, dx:1, dz:0, width:2.78, depth:5.65, door:.91, finish:'dark', title:'Birds of West Market' },
  { id:'wish', district:'steps', floor:'E-hall', side:'south', x:0, z:116, h:-10, dx:0, dz:1, width:2.83, depth:5.39, door:1.26, finish:'wood', title:'The Name Inside' },
  { id:'stars', district:'ward', floor:'W-y', side:'west', x:26, z:6, h:-30, dx:-1, dz:0, width:2.79, depth:5.76, door:1.1, finish:'mint', title:'A Sky of Our Own' },
  { id:'mint', district:'vein', floor:'V3', side:'south', x:-55, z:20, h:-44, dx:0, dz:1, width:2.81, depth:5.54, door:1.05, finish:'dark', title:'A Garden Under Nine Rings' },
] as const;

export const ROOM_SHELL = { base: -.24, ceiling: 3.59, top: 3.81 } as const;

export type Room = typeof BACKROOMS[number];
export function local(r:Room,x:number,depth:number,height=0){
  return {x:r.x-r.dz*x+r.dx*depth,y:SQUARE_Y+r.h+height,z:r.z+r.dx*x+r.dz*depth};
}

export function insideRoom(p:{x:number;y:number;z:number}){
  return BACKROOMS.find(r=>{
    if(Math.abs(p.y-SQUARE_Y-r.h-1.6)>1.94)return false;
    const dx=p.x-r.x,dz=p.z-r.z,d=r.dx*dx+r.dz*dz;
    return d>0&&d<=r.depth+.04&&Math.abs(-r.dz*dx+r.dx*dz)<r.width;
  });
}

export function backrooms(b:Build,district:string){
  for (const r of BACKROOMS){
    if(r.district!==district)continue;
    const box=(shade:Shade,x:number,d:number,w:number,l:number,y0:number,y1:number,ghost=false)=>{
      const p=local(r,x,d),a=(r.dx?l:w)*.5,c=(r.dx?w:l)*.5;
      b.box(shade,[p.x-a,p.x+a],[p.y+y0,p.y+y1],[p.z-c,p.z+c],{ghost});
    };
    const w=r.width,d=r.depth;
    box(r.id==='wish'?'wood':'room',0,d/2,2*w,d,ROOM_SHELL.base,0);
    box('dark',0,d/2,2*w,d,ROOM_SHELL.ceiling,ROOM_SHELL.top);
    box(r.finish,0,d-.083,2*w,.166,0,ROOM_SHELL.ceiling);
    for(const s of [-1,1]){
      box(r.finish,s*(w-.083),d/2,.166,d,0,ROOM_SHELL.ceiling);
      box('trim',s*(r.door+.03),.11,.115,.286,0,2.65);
      box('trim',s*(w-.18),d/2,.05,d,.1,.245);
      box('trim',s*(w-.18),d/2,.05,d,2.95,3.11);
    }
    box('trim',0,.109,2*r.door+.26,.27,2.57,2.74);
    // Shelves, sinks and planters provide real cover and support.
    if(r.id==='minute')box('metal',0,d-.516,3.67,.68,0,.843);
    if(r.id==='print'){
      box('metal',-1.04,d-.613,2.46,.86,0,.936);
      box('dark',w-.624,1.753,.885,2.24,0,.97);
    }
    if(r.id==='wish')for(const s of [-1,1])box('wood',s*(w-.636),d*.56,.884,3.544,0,.839);
    if(r.id==='stars')for(const s of [-1,1])box('pale',s*(w-.812),d*.61,1.196,2.007,0,.646);
    if(r.id==='mint')for(const s of [-1,1])box('wood',s*(w-.733),d*.54,1.046,4.1,0,.76);
  }
}

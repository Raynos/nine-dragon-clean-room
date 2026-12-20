// Interaction spots are in front of the tuning dials. Share the actual
// cabinet centres between the renderer and the shoulder camera.
import { SQUARE_Y, type District } from '../../ground/atlas';
import type { Build } from '../build';

function socket(x:number,y:number,z:number,front:0|90|180) {
  return {at:{x,y:SQUARE_Y+y,z},front};
}

export const RADIOS = {
  square:socket(-88,14,-32,90),
  station:socket(20.4,11,9.2,90),
  market:socket(-74.5,6,60.5,180),
  steps:socket(-19,-10,113,180),
  ward:socket(-30,-30,-41,90),
  vein:socket(-47,-37,-36,0),
} as const;

export function radioStand(district:District) {
  const {at,front}=RADIOS[district],yaw=front*Math.PI/180;
  return {x:at.x-.91*Math.sin(yaw),y:at.y,z:at.z-.91*Math.cos(yaw),yaw};
}

export function inspectionRadio(b:Build,district:District) {
  const {x,y,z}=radioStand(district);
  const sideways=RADIOS[district].front===90;
  const box=(halfWidth:number,halfDepth:number,lo:number,hi:number,lens=false)=>{
    const hx=sideways?halfDepth:halfWidth, hz=sideways?halfWidth:halfDepth;
    b.box('wood',[x-hx,x+hx],[y+lo,y+hi],[z-hz,z+hz],{soft:lens,ghost:true,veil:lens});
  };
  // Base, set, and a separate camera stop covering the handle and knobs.
  box(.59,.32,0,.963);
  const ward = district === 'ward';
  if (ward) box(.574,.256,.963,2.409);
  else box(.48,.234,.963,1.563);
  const top = ward ? 2.495 : 1.724;
  box(.618,.345,0,top,true);
  // Keep the lens above the set clear of the telescoping mast as well.
  box(.455,.222,top,3.318,true);
}

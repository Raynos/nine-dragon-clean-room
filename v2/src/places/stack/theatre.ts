import { SQUARE_Y } from '../../ground/atlas';
import type { Build } from '../build';

export const cabinets: [number,number,number][]=[
  ...[-77,-66,-63,-60].map(z=>[28.383,z,Math.PI/2] as [number,number,number]),
  ...[-77,-74,-71,-68,-57,-54].map(z=>[55.617,z,-Math.PI/2] as [number,number,number]),
  ...Array.from({length:8},(_,i)=>[31.5+i*3,-79.66,0] as [number,number,number]),
];
export const breakers = [[30.46,-64],[53.54,-64],[43,-76.93]] as const;

export function theatreBoundaries(b:Build) {
  const y=SQUARE_Y-30;
  // Cabinet faces, including the projecting worktops, beside the west and
  // east exits. Keep the rails overhead clear of the ground navigation.
  for(const [x,z,yaw] of cabinets){
    const w=yaw?.42:1.355,d=yaw?1.355:.42;
    b.box('mint',[x-w,x+w],[y,y+3.04],[z-d,z+d],{ghost:true});
  }
  for(const [x,z] of breakers)b.box('metal',[x-.35,x+.35],[y,y+1.76],[z-.35,z+.35],{ghost:true});
  b.box('metal',[41.236,42.586],[y,y+.967],[-57.154,-56.8],{ghost:true});
}

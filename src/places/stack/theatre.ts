import { SQUARE_Y } from '../../ground/atlas';
import type { Build } from '../build';

export const cabinets: [number,number,number][]=[
  ...[-77,-66,-63,-60].map(z=>[28.383,z,Math.PI/2] as [number,number,number]),
  ...[-77,-74,-71,-68,-57,-54].map(z=>[55.617,z,-Math.PI/2] as [number,number,number]),
  ...Array.from({length:8},(_,i)=>[31.5+i*3,-79.66,0] as [number,number,number]),
];
export const breakers = [[30.46,-64],[53.54,-64],[43,-76.93]] as const;

// Only the operating theatre loses power. The gallery roof and the
// neighbourhoods directly above and below keep their own daylight.
export function theatreInterior(p: { x: number; y: number; z: number }): number {
  const h = p.y - (SQUARE_Y - 30);
  const distance = Math.min(14 - Math.abs(p.x - 42), 14 - Math.abs(p.z + 66), 7.5 - h, h + 3);
  const t = Math.max(0, Math.min(1, distance / 2.5));
  return t*t*(3 - 2*t);
}

export function theatreBoundaries(b:Build) {
  const y=SQUARE_Y-30;
  // Carry the lighting rails on a solid ceiling. The gallery keeps
  // its open ground-floor doorways to the clinic and archive.
  b.box('dark',[28,56],[y+7.545,y+7.895],[-80,-52]);
  for(const side of [-1,1]){
    const x=42+13.72*side, z=-66+13.72*side;
    b.box('metal',[x-.18,x+.18],[y+6.95,y+7.55],[-80,-52]);
    b.box('metal',[28,56],[y+6.95,y+7.55],[z-.18,z+.18]);
  }
  // Cabinet faces, including the projecting worktops, beside the west and
  // east exits. Keep the rails overhead clear of the ground navigation.
  for(const [x,z,yaw] of cabinets){
    const w=yaw?.42:1.355,d=yaw?1.355:.42;
    b.box('mint',[x-w,x+w],[y,y+3.04],[z-d,z+d],{ghost:true});
  }
  for(const [x,z] of breakers)b.box('metal',[x-.35,x+.35],[y,y+1.76],[z-.35,z+.35],{ghost:true});
  b.box('metal',[41.236,42.586],[y,y+.967],[-57.154,-56.8],{ghost:true});
}

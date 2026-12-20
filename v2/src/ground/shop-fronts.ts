// The wall position, bays and corrugated hoods belong to both the street
// drawing and the camera. No renderer is needed to walk the route.
import { clearOfTreads, WINDOW_AWNING } from './window-awning';
import { M } from '../metrics';
import type { Build, Part } from '../places/build';

export type Fitting = 'ice' | 'winch' | 'heat' | 'pump' | 'bunks';

type Trade = Fitting | 'wash' | 'tea' | 'station' | 'lockers' | 'freight' | 'rest' | 'night-desk' | 'freight-door' | 'radio' | 'pantry' | 'family' | 'paper' | 'route';
export type Lease = readonly [x:number,y:number,z:number,trade:Trade,board?:string];
// A centre lies on the surveyed wall and is independent of its paint.
// Keep the mechanic's upstairs shutter, the open room behind the station
// clock and the armoured news displays off this list.
export const WORKROOMS: readonly Lease[] = [
  [-52,0,-17,'radio','radio-repair'],
  [-46,5,-48,'tea','tea'], [-6,5,-48,'tea','cafe'], [-50,5,-45,'tea'],
  [-40,-8,-17,'lockers'], [-14,-8,-22.5,'freight'], [-27,-8,-30,'freight-door','goods-yard'],
  [-92,0,-43.5,'freight'], [-74,0,-47.5,'lockers'],
  [-89,0,-38,'lockers'], [-77,0,-38,'freight-door'],
  [-109,7,-47.5,'wash','laundry'], [-107,7,-53,'lockers'], [-107,7,-42,'tea'],
  [-105,7,-47.5,'rest'], [-92,14,-40,'station','laundry'],
  [18,0,5,'station','train-street'], [18,0,16.5,'station'], [28,5,34,'station','tickets'],
  [22,5,31.5,'station','tickets'], [20,5,26,'lockers'], [38,11,25.5,'station'],
  [36,11,29,'station','trains'], [34,11,24,'lockers'],
  [24,11,16.8,'route'], [32,11,22,'lockers'], [20,0,14,'station','train-street'],
  [62,5,69,'freight-door','freight'], [80,5,74,'lockers'], [76,5,60,'station'], [71,5,78,'freight-door','carter'],
  [64,16,15,'station'], [82,16,18,'rest','inn'], [74,16,10,'tea','teahouse'],
  [22,-7,7,'lockers'], [40,-7,-1.5,'freight-door','hardware'], [32.5,-7,-8,'freight'],
  [31,-7,10,'station','trains'],
  [98,5,44,'lockers'], [114,5,39,'station','electric'], [106,5,30,'freight'], [106,5,48,'freight-door'],
  // West Market. Keep the cloth racks and the food stalls on the street
  // side of their walls. Refrigerated storage backs up to the fish stairs.
  [-60,-12,61,'freight-door','freight'], [-42,-12,58,'ice'], [-51,-12,70,'winch','hardware'],
  [-86,-4,-11,'lockers'], [-86,-4,0,'winch'], [-77,-4,4,'freight-door','hardware'],
  [-108,-4,-5,'ice','seafood'], [-90,-4,0,'lockers'], [-90,-4,-11,'pump'],
  [-99,-4,-14,'pump'], [-99,-4,4,'ice'],
  // Eighteen Steps. The wheel shop looks across the funicular brake.
  [-20,-10,78,'rest'], [-1,-10,78,'tea','cakes'], [-18,-10,62,'rest'],
  [-24,-2,68,'tea'], [-6,-2,80.5,'lockers'], [-15,-2,86,'rest','inn'],
  [-6,-10,83,'paper'], [6,-10,104,'paper'], [-18,-10,88,'pantry'],
  [14,-14.5,83,'station'], [32,-14.5,87,'winch','electric'], [23,-14.5,96,'freight-door'],
  [-60,-5,101.75,'pump'], [-44,-5,94,'lockers'], [-52,-5,90,'pump'], [-52,-5,106,'freight'],
  [86,-20,70,'pump','transformer'], [77,-20,62,'winch'], [77,-20,78,'freight-door'],
  // Upper ward. Cloth screens and sidelight over the alley bunks.
  [0,-30,-31,'rest'], [18,-30,-36,'bunks','tolet'], [6,-30,-44,'night-desk'],
  [-14,-30,-41,'pantry'], [-14,-30,-31,'pantry'], [-26.5,-30,-28,'rest'],
  [-7,-30,-38,'rest','hot-soup'], [-7,-30,-34,'pantry'],
  [56,-20,-30,'rest','laundry'], [72,-20,-30,'pump'], [65.5,-20,-20,'lockers'],
  [86,-20,2,'bunks','tolet'], [78,-20,-6,'rest'], [78,-20,10,'bunks'],
  // Vein. Keep the three pressure valves and the stair into the family
  // crawlway unobstructed. All of these fittings are behind the machines.
  [-72,-44,43,'pump'], [-54,-44,47,'heat'], [-59.5,-44,34,'lockers'], [-63,-44,52,'pump','oil'],
  [-50,-37,-36,'bunks'], [-50,-37,-26,'rest'], [-47,-37,-23,'lockers'],
  [-37,-37,-23,'tea'], [-42,-37,-39,'family'],
  [78,-60,52.5,'pump'], [70,-60,44,'winch'], [75,-60,61,'pump'],
  [10,-60,79,'heat'], [28,-60,79,'heat'], [19,-60,88,'freight-door','gas'],
  [32,-60,42,'heat','dragon-vein'], [3,-60,64,'winch'], [35,-60,64,'pump'],
];
const key=(x:number,y:number,z:number)=>Math.round(x*4)+'/'+Math.round(y*4)+'/'+Math.round(z*4);
const sites=new Map(WORKROOMS.map(room=>[key(room[0],room[1],room[2]),room]));
export const tenancy=(x:number,y:number,z:number)=>sites.get(key(x,y-250,z));

export interface Wall {
  x:number; y:number; z:number; width:number; yaw:number; h:number;
}

type Panel = Pick<Part,'x'|'y'|'z'|'hx'|'hy'|'hz'|'rot'|'soft'> & { shade:string };

/** A wall's skirting points into the street. This also identifies which side
 * carries the projecting guide and the diagonals below a metal hood. */
export function shopWall(p:Panel,skirt:Panel|undefined):Wall|undefined {
  if (p.rot || p.soft || p.hy < 1.72 || Math.abs(Math.min(p.hx, p.hz) - 0.105) > 0.003 || skirt?.shade !== 'trim') return;
  const dx = skirt.x - p.x, dz = skirt.z - p.z, len = Math.hypot(dx, dz);
  if (len < 0.1 || len > 0.2) return;
  const yaw = Math.atan2(dx, dz), x = p.x + dx * 0.105 / len, z = p.z + dz * 0.105 / len;
  const y = p.y - p.hy + 0.3, width = Math.max(p.hx, p.hz) * 2 - 0.08, h = p.hy * 2 - 0.3;
  if (width < 2.55) return;
  return {x,y,z,yaw,width,h};
}

export const specialist=(trade:Trade):trade is Fitting=>
  trade==='ice'||trade==='heat'||trade==='pump'||trade==='winch'||trade==='bunks';

export function bays(lease:Lease,width:number,height:number) {
  const trade=lease[3], special=specialist(trade);
  const industrial=special || trade==='freight-door'||trade==='freight'||trade==='lockers';
  const count=trade==='family'?3:trade==='pantry'?Math.round(width/6):
    trade==='paper'?Math.round(width/4.89):Math.max(1,Math.round(width/(special?5.96:industrial?5.24:4.83)));
  const span=width/Math.max(count,1), high=height>5.3;
  const hood=(i:number)=>{
    if(trade==='wash'||trade==='route')return;
    const centre=(i+.5)*span-width*.5;
    if(trade==='paper')return i%3===1?{centre,width:span-.592,y:3.16}:undefined;
    if(trade==='family'||trade==='pantry')return !i && count>1?{centre,width:span-.567,y:3.182}:undefined;
    // The last radio bay has a full-height shutter in place of windows.
    if(!high || (trade==='radio' && i===count-1 && i!==Math.floor(count/2))) return;
    if(!industrial || (i===0 && !special))return {centre,width:span-.409,y:3.648};
  };
  return {count,span,high,industrial,hood};
}

export function shopHoods(b:Build) {
  const n=b.parts.length;
  for(let i=0;i<n-1;i++) {
    const wall=shopWall(b.parts[i],b.parts[i+1]);
    if(!wall) continue;
    const {x,y,z,yaw,width,h}=wall, lease=tenancy(x,y,z);
    if(!lease) continue;
    const row=bays(lease,width,h), nx=Math.round(Math.sin(yaw)), nz=Math.round(Math.cos(yaw));
    for(let j=0;j<row.count;j++) {
      const hood=row.hood(j);
      if(!hood) continue;
      const top=y+hood.y;
      function cover(mid:number,half:number,lo:number,hi:number,depth:number,reach:number,fixed=false) {
        const cx=x+mid*nz+depth*nx,cz=z-mid*nx+depth*nz;
        const hx=nx?reach:half,hz=nz?reach:half;
        b.screen([cx-hx,cx+hx],[lo,hi],[cz-hz,cz+hz],fixed);
      }
      cover(hood.centre,hood.width*.5+.207,top-.144,top+.331,.482,.511,true);
      for(const side of [-1,1])
        cover(hood.centre+side*hood.width*.412,.077,top-.541,top-.086,.38,.4);
    }
  }
}

/** The T bays in the stack's handwritten rows carry a sloping roof.
 * Cover the space over the hem too. A lens above that edge can see
 * through the roof towards the Courier even if the eye misses the sheet. */
export function windowAwnings(b: Build) {
  const { mount, width, run, drop } = WINDOW_AWNING;
  const treads = b.parts.filter(p => p.shade === 'floor' && !p.ghost && !p.rot);
  for (const {face, u, y0, rows, h} of b.walls) {
    const nx = face.along === 'x' ? 0 : face.out, nz = face.along === 'x' ? face.out : 0;
    rows.forEach((row, k) => {
      const top = y0 + (rows.length - 1 - k) * h + mount * (h / M.storeyHeight);
      for (let i = 0; i < row.length; i++) {
        if (row[i] !== 'T') continue;
        const mid = u[0] + (i + .5) * (u[1] - u[0]) / row.length;
        const x = nx ? face.at : mid, z = nz ? face.at : mid;
        if (!clearOfTreads(treads, x, top, z)) continue;
        // Include the steel edge and the extra sag of the striped cloth.
        b.on(face, 'metal', [mid - width / 2 - .03, mid + width / 2 + .03],
          [top - drop - .06, top + .06], [0, run + .025], {soft: true, ghost: true, veil: true});
      }
    });
  }
}

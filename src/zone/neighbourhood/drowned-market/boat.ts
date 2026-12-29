import type { Vec } from '../../../core/hook';
import type { RideSpec } from '../../../core/rides';
import { round, toCity } from '../../../districts/drowned-market/where';

/** Hall bearings decrease from the foot of the east stair to the west stair.
 * A boat clears the back of every low counter at 20.65 m and runs inside
 * the two occupied hulls and the empty boat at 24.20 m. */
export const hall = (angle:number, radius:number, up=.04): Vec => {
  const [x,z]=round(angle,radius);
  return toCity(x,up,z);
};
export const reach = 22.03;
export const deck = .191;
export const ends = [-23,-155] as const;
export const banks = ends.map(a=>hall(a,23.69));
const corners = Array.from({length:23},(_,i)=>hall(ends[0]-6*i,reach,deck));
export const ports = [corners[0],corners.at(-1)!];
export const moor = (i:number) => i ? 'float-shop' : 'dry-sandal';

export function skiff(speed:()=>number):RideSpec {
  return {
    id:'tin-skiff',kind:'rail',loop:false,radius:18,speed,
    corners,stops:ports.map((at,i)=>({id:moor(i),at})),
    car:{ hx:.72,hz:2.18,doors:[],boxes:[
      {x:0,y:-.084,z:0,hx:.72,hy:.084,hz:1.71},
      ...[-1,1].flatMap(side=>[
        {x:0,y:-.066,z:side*1.93,hx:.454,hy:.066,hz:.25},
        // Only the benches. Both gunwales stay low for passengers and
        // anyone stepping off halfway through, onto the flooded floor.
        {x:0,y:.183,z:side*1.27,hx:.53,hy:.183,hz:.209},
      ]),
    ]},
  };
}

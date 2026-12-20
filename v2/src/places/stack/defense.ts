import { world } from '../../ground/atlas';
import { vec } from '../../ground/city';
import type { Build, P3 } from '../build';

const at = (p: P3) => vec(world(p));
export const PURGE_SECONDS = 17;
export const GAUGE = {
  pier: at([46,-60,48]),
  desk: at([38,-60,46.989]),
  copier: at([38, -60, 48]),
  target: at([38, -60, 49.42]),
  start: at([40, -60, 48]),
  manual: at([40, -60, 54]),
  power: at([48, -60, 52.5]),
  pressure: at([32, -60, 55]),
  shutter: at([46.7, -60, 51.9]),
  blow: at([34, -60, 53.7]),
  entrances: {
    west: { at: at([-8, -60, 53]), lane: at([17, -60, 51]) },
    east: { at: at([53, -60, 52.5]), lane: at([49, -60, 52]) },
    south: { at: at([19, -60, 62]), lane: at([23, -60, 59]) },
  },
} as const;

/** The order press and train support can be used as cover. Their colliders
 * also enter the navigation bake so attackers take the paths between them. */
export function yardBoundaries(b:Build) {
  const { pier:p, desk:d } = GAUGE;
  const barrier=(x:number,z:number,hx:number,hz:number,lo:number,hi:number)=>
    b.box('metal',[x-hx,x+hx],[p.y+lo,p.y+hi],[z-hz,z+hz],{ghost:true});
  barrier(p.x-.57,p.z-1.324,.797,.498,0,24.96);
  barrier(p.x-5.12,p.z-1.32,6.192,.51,3.98,4.6);
  barrier(d.x,d.z,.811,.381,0,1.44);
  barrier(d.x,d.z-.264,.66,.091,1.4,2.1);
  for (const [i,spot] of [GAUGE.manual,GAUGE.pressure,GAUGE.power].entries()){
    barrier(spot.x,spot.z+(i===2?.802:.665),.304,.209,0,1.56);
  }
}

import type { Vec } from '../core/hook';
import type { SceneLens } from '../scene/player';
import { world } from '../ground/atlas';
import { vec } from '../ground/city';
import type { ChapterLine } from './dialogue';

function view(id:string,place:string,name:string,at:[number,number,number],eye:[number,number,number],
  target:[number,number,number],mark:[number,number],voice:ChapterLine){
  return {id,place,name,at:vec(world(at)),eye:vec(world(eye)),target:vec(world(target)),mark,voice};
}
export const OUTLOOKS=[
  view('kite-view','Square','Lanterns of Covered Road',[55,12,-51.8],[49.2,17.4,-50.4],[-75,37.2,-24.8],[0,-1.18],'tenant.vista'),
  view('sky-train','Station','The inhabited bridge',[20,11,14],[19.2,13.6,14.85],[0,18,-2],[-.757,.46],'pang.sky'),
  view('sky-market','Market','Red Star Arcade',[-55.5,4.55,14],[-52.44,6.54,12.5],[-15,5.9,14.4],[.35,-.97],'ho.sky'),
  view('sky-steps','Steps','The long descent',[-57,1.842,76],[-56.27,4.3,76],[41,-13,71.4],[.886,-.29],'fei.sky'),
  view('sky-ward','Ward','Supper for the night shift',[31,-30,6],[31,-27.5,4.3],[39,-24.67,-16],[.75,-.17],'fong.sky'),
  view('sky-main','Vein','The spine of the city',[37,-35,54],[36.3,-31.66,55.4],[-24,-31.3,52.1],[-.761,.697],'chow.sky'),
];
export type Outlook=typeof OUTLOOKS[number];
export interface Visit { at:Vec; start:number; view:Outlook }
export function panorama(visit:Visit, t:number, aspect:number):SceneLens{
  const {eye,target}=visit.view, dx=target.x-eye.x,dz=target.z-eye.z;
  const f=Math.min(1,Math.max(0,(t-visit.start)/6.1)), move=f*f*(3-2*f);
  const peak=.5-move, tall=aspect<1;
  return {eye,look:{yaw:Math.atan2(-dx,-dz)+peak*(tall?.064:.146),
    pitch:Math.atan2(target.y-eye.y,Math.hypot(dx,dz))-.046*peak},
    fov:(tall?72:64)-3.85*move,roll:0,heroShown:false};
}

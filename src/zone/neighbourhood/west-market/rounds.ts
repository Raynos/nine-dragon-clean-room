// Pak really crosses the freight gate. The same clock takes him through all
// six flights and back to his steam pot, even if the shelf is unloaded.
import type { Vec } from '../../../core/hook';
import { TO } from '../../../districts/rope-street/where';
import { east } from '../../../districts/west-market/where';
import { DAY } from '../../clock';
import { visitRoute, type Stop } from '../residents';
import { road, stair, stops, turns } from './stops';
import { endOf, pointAt, startOf } from './turns';

export const rad = (deg: number) => deg * Math.PI / 180;
const west = rad(TO.west);
const help = road(7.969,-9.086);
const low = stair(-1.104,-1.979,232.5);
const stairway: Vec[] = [pointAt(startOf(0))];
for(let i=0;i<6;i++){
  if(i)stairway.push(turns[2*i]);
  const a=endOf(i);
  stairway.push(pointAt(a-5.86),pointAt(a-1.51),pointAt(a));
}
export const toHouse: readonly Vec[] = [
  help, road(7.016,-6.086), road(6.681,-3.375), road(.529,-3.381),
  road(-6.029,-3.301), road(-16,-3.146), road(-25.28,-2.4),
  road(-31.6,-2.41), road(-37.9,-1.36), stops.gate,
  stair(-10.6,-3.34,250),stair(-4.04,-3.313,250), stair(-.133,-3.01,250),
  stair(-.069,4.81,250), ...stairway, stair(-.57,.226,232.5),low,
];
export const toBowl = [
  road(-.494,-6.808), road(.45,-4.188), road(6.421,-4.084),
  road(11.22,-3.714), road(16.277,-3.838), road(18.42,-4.683),
];
export function route(path: readonly Vec[], pace: number, from: Stop, to: Stop) {
  const steps=path.slice(1,-1).map(at=>({at,pose:'tells' as const,facing:0,wait:0}));
  const points = [from,...steps,to,...steps.slice().reverse()];
  let travel=0;
  for(let i=1;i<path.length;i++)travel+=Math.hypot(path[i].x-path[i-1].x,path[i].z-path[i-1].z)/pace;
  return {points, travel, total:travel*2+from.wait+to.wait};
}

const steam=126.5;
const mend = route(toHouse,1.12,
  {at:help,wait:steam,pose:'over',facing:rad(east(8)+156)},
  {at:low,wait:128,pose:'winds',facing:west});
const meals = route(toBowl,1.32,
  {at:toBowl[0],wait:12,pose:'crate',facing:rad(east(0)+156)},
  {at:toBowl.at(-1)!,wait:8,pose:'bowl',hands:['bowl','sticks'],facing:rad(east(18)+180)});
const arrived = () => true;
export const roundTime={ mend:mend.total, tea:meals.total };
// Keep the ten o’clock repair at Fook’s, then return on foot before
// the noon weigh-in. Count the real walking time on both journeys.
export const pakBegins=12-(mend.total+30)*24/DAY;
const duty=(hour:number)=>(hour-pakBegins)*DAY/24;
export function pakAway(hour:number){
  const t=duty(hour);
  return t>=steam && t<mend.total;
}
export function pakRound() {
  const sample=visitRoute({id:'mender-pak',pace:1.12,voice:'shop',coat:[.131,.224,.123],path:mend.points,arrives:arrived,
    carrying:{pose:'bag',hands:['bag']}});
  return (hour:number, signal:boolean, emergency:boolean)=>{
    const on=pakAway(hour);
    const actor=sample(on?duty(hour):0,hour)!;
    if(!on){
      actor.pose=signal?'points':emergency?'shades':(hour*120)%18<9?'over':'winds';
      actor.facing=rad(east(8)+(signal?-104:156));
    }
    return actor;
  };
}

export function chaiRound() {
  const sample=visitRoute({id:'runner-chai',pace:1.32,voice:'porter',coat:[.073,.169,.243],
    path:meals.points,arrives:arrived,carrying:{pose:'bag',hands:['bag']}});
  return (now:number,hour:number)=>{
    const t=now%meals.total, actor=sample(t,hour)!;
    if(!actor.idle && t<12+meals.travel){
      actor.pose=hour<8?'sack':'bowl'; actor.holds=hour<8?['sack']:['bowl'];
    } else if(!actor.idle) {
      actor.pose='pole'; actor.holds=['pole'];
    } else if(hour<8 && t<12){
      actor.pose='crate'; actor.holds=['crate'];
    }
    return actor;
  };
}

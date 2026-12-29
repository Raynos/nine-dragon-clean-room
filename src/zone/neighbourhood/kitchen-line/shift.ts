import type { Live } from '../../../crowd/view';
import { people } from '../../../districts/kitchen-line/people';
import { TABLES } from '../../../districts/kitchen-line/where';
import { brings, planOf } from '../../people';
import { visitRoute, type Stop } from '../residents';
import type { Scenery } from '../scenery';
import { WINDOWS } from './jobs';
import { foot, site } from './places';
import { EMPTY, open } from './supper';
import { nightSeat, porterTime } from './table';

const [x,z]=TABLES[2], turn=x+2.1;
const seat=foot(x+.8*Math.cos(turn),z+.8*Math.sin(turn));
const atClock=foot(-194.58,-2.31);
const dining=(at:Stop['at'], wait:number):Stop=>({
  at,wait,facing:Math.atan2(x-at.x,z-at.z),pose:'bowl',hands:['bowl','sticks'],
});
const plan=planOf({stands:[],rounds:people.rounds.slice(0,2)},site).plan.residents;
const person=(id:string)=>plan.find(p=>p.id===site+'/'+id)!;
export const yan=person('carries-bowls'), shun=person('carries-water');

export function workers(street:Scenery) {
  const box = {pose:'crate',hands:['crate']} as const;
  const waiting:Stop = {at:atClock,wait:8,facing:.4,pose:'over'};
  const turnAt:Stop = {at:foot(-185.3,-1.41),wait:0,facing:1.4,pose:'over'};
  const inside:Stop = {at:foot(-183.46,-1.17),wait:0,facing:2.3,pose:'over'};
  const bearer = { id:'empty-stop/yan', voice:'porter', coat:[.08,.27,.21], pace:1.2,
    carrying:box, arrives:()=>true } satisfies Omit<Parameters<typeof visitRoute>[0],'path'>;
  const returnLids = visitRoute({...bearer, path:[
    waiting, turnAt, inside, dining(seat,16), inside, turnAt,
  ]});
  const waits=visitRoute({...bearer,path:[waiting]});
  const sits=visitRoute({...bearer,path:[dining(seat,8)]});
  const porter=visitRoute({...bearer,id:'empty-stop/late-porter',coat:[.43,.195,.079],path:[dining(nightSeat,8)]});
  const customer=visitRoute({...bearer,id:'empty-stop/relief',coat:[.21,.19,.28],path:[waiting]});
  const diners:Live[]=[];
  const sit = (p:Live) => {
    p.doing='sit';
    p.job='sit';
    Object.assign(p,{seat:.31});
  };
  return (time:number, hour:number) => {
    diners.length=0;
    if (!open()) return diners;
    const q=street.life.read(EMPTY), job=street.life.read(WINDOWS);
    const waitingForFood = q?.step==='late' || (job?.step==='late' && !job.result);
    if (hour>=18 && hour<21) {
      // Yan leaves the crate round at six. Until the blank stop gets a
      // supper he waits by the clock. The relay takes him back with lids.
      const fed=q?.step==='supper' || q?.choice==='table';
      const route = waitingForFood ? waits : q?.choice==='relay' ? returnLids : fed ? sits : waits;
      const p = route(time,hour)!;
      p.who.seed = yan.seed;
      p.who.role = yan.role;
      if (p.pose==='bowl') sit(p); else p.job=null;
      diners.push(p);
    } else if (waitingForFood) diners.push(customer(time,hour)!);
    if (q?.choice==='table' && porterTime(hour)) {
      const p=porter(time,hour)!;
      sit(p);
      diners.push(p);
    }
    return diners;
  };
}

export function afterSix(street:Scenery) {
  const now=workers(street), { visit, game }=street.o;
  street.onEnd(brings(game.scene, {
    on:site, wakes:24, mute:true,
    box:{min:foot(-195,-4), max:foot(-182,-.95)},
    now:()=>now(visit.city.clock.now,visit.hour),
  }));
}

import type { Live } from '../../../crowd/view';
import type { Vec } from '../../../core/hook';
import { east } from '../../../districts/west-market/where';
import { brings } from '../../people';
import { unlit } from '../../public/away';
import { signalsHoist } from '../../public/circuit';
import { visitRoute } from '../residents';
import type { Scenery } from '../scenery';
import { BASKET } from './basket';
import { copper } from './copper';
import { frames } from './frames';
import { grips, weighing } from './grips';
import { onStair, TOWEL } from './jobs';
import { backAtScale, chaiRound, pakAway, pakRound, rad, toBowl, witnessRound } from './rounds';
import { road, stops } from './stops';

const shelf='west-market';
const district=(p:Vec)=>p.z<174.4?shelf:p.x<-217.4?'porters-row':'rope-street';
const arrive=()=>true;
export const roofing=road(86.68,-13.63,16.6);
export const watching=road(1.665,-7.24);
// He vacates the pan for the entire weighing. Returning to the stone as
// the courier walks to the bench also puts him at the start of the bell run.
function watch(who:Live & {idle:boolean},step:string,elapsed:number,since:number){
  who.holds=[];who.pose='tells';
  const back=step==='wrap';
  if(!back && step!=='left' && step!=='short' && step!=='right' && step!=='long')return;
  const a=toBowl[0],dx=watching.x-a.x,dz=watching.z-a.z;
  const t=back?1-since/.69:elapsed/.69;
  const f=Math.max(0,Math.min(t,1));
  who.pos.x=a.x+dx*f;who.pos.z=a.z+dz*f;
  if(t>0 && t<1){
    who.doing='walk';who.pose=null;who.idle=false;
    const speed=(back?-1:1)/.69;
    who.vel.x=dx*speed;who.vel.z=dz*speed;
    who.facing=Math.atan2(who.vel.x,who.vel.z);
  }else if(f>0)who.facing=rad(east(0)+82);
}
export function people(street: Scenery) {
  const sort=copper(street), pair=frames(street);
  const pak=pakRound(), chai=chaiRound(), race=witnessRound(), kit=grips(street), {visit,game}=street.o;
  const port=visitRoute({id:'one-shoe',voice:'porter',pace:1,coat:[.198,.117,.061],arrives:arrive,
    path:[{at:roofing,pose:'hears',wait:5,facing:rad(east(87.5))}]});
  const porter: Live = { ...port(0,0)!, job:'sit', seat:.44 };
  const buyer=visitRoute({id:'copper-buyer',voice:'shop',pace:1,coat:[.064,.181,.174],arrives:arrive,
    path:[{at:{...stops.copper,x:stops.copper.x-1.47},pose:'winds',wait:9,facing:Math.PI/2},
      {at:{...stops.copper,x:stops.copper.x-1.44,z:stops.copper.z+.61},pose:'over',wait:7,facing:1.91}]});
  const box={min:{x:-239,y:110,z:43},max:{x:-192,y:268,z:207}};
  for(const id of [shelf,'porters-row','rope-street','the-arches']){
    const nearby:Live[]=[];
    street.onEnd(brings(game.scene,{
      on:id,box,wakes:26,
      now(){
        nearby.length=0;
        const {hour}=visit, time=visit.city.clock.now;
        const show=(who:Live|null)=>{
          if(who && street.o.near(who.pos,27))nearby.push(who);
        };
        if(id==='the-arches'){
          show(sort(hour>=5 && hour<22?buyer(time,hour):null));
          return nearby;
        }
        if(id===shelf && street.o.near(roofing,27)){
          porter.pose=hour<12?'hears':'tells';
          show(porter);
        }
        const cut=unlit(visit,shelf);
        if(id===shelf){kit.clear();pair.hide();}
        const task=street.life.read(BASKET);
        const atWork=!!task && !task.result;
        if(hour>=5 && hour<22 || cut || atWork){
          const actor=pak(hour,signalsHoist(),cut);
          // Each district samples the same moving resident before the
          // crowd draws. The final sample must preserve his chosen grip.
          actor.inHands=undefined;
          if(cut && !pakAway(hour))kit.lit(actor,'pak');
          if(district(actor.pos)===id)show(actor);
        }
        const row=street.life.read(TOWEL);
        // When Chai has the other end the two grips belong to one live
        // Standing. His crowd body stays out of the whole market.
        if(onStair(street.life,time)) return nearby;
        if(row && !row.result){
          if(id==='porters-row'){
            const who=chai(0,6);
            who.inHands=undefined;
            Object.assign(who.pos,stops.towel);
            who.pos.z-=1.124;who.pos.x+=.32;
            who.facing=-.126; who.pose='points';who.holds=[];
            show(who);
          }
        }else if(id===shelf && (atWork || hour>=4.5 && hour<21 || cut)){
          const posted=task?.load==='brass' && !task.result;
          const after=task?.choice==='public'?time-task.updated:undefined;
          const who=posted ? race(task.step==='threat'?time-task.updated:15,hour)
            : after!==undefined && after<backAtScale ? race(0,hour,after)
            : chai(atWork?0:after===undefined?time:after-backAtScale,hour);
          who.inHands=undefined;
          if(atWork && !posted)watch(who,task.step,time-task.at,time-task.updated);
          if(cut)kit.lit(who,'chai');
          else if(who.pose==='pole'){who.inHands=pair.carry;who.holds=[];}
          else kit.stone(who,weighing(street,time));
          show(who);
        }
        return nearby;
      },
    }));
  }
}

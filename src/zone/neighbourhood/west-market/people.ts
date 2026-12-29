import type { Live } from '../../../crowd/view';
import type { Vec } from '../../../core/hook';
import { east } from '../../../districts/west-market/where';
import { brings } from '../../people';
import { unlit } from '../../public/away';
import { signalsHoist } from '../../public/circuit';
import { visitRoute } from '../residents';
import type { Scenery } from '../scenery';
import { BASKET } from './basket';
import { POLE, TOWEL } from './jobs';
import { chaiRound, pakRound, rad } from './rounds';
import { road, stops } from './stops';

const shelf='west-market';
const district=(p:Vec)=>p.z<174.4?shelf:p.x<-217.4?'porters-row':'rope-street';
const arrive=()=>true;
export const roofing=road(86.68,-13.63,16.6);
export function people(street: Scenery) {
  const pak=pakRound(), chai=chaiRound(), {visit,game}=street.o;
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
          if(hour>=5 && hour<22)show(buyer(time,hour));
          return nearby;
        }
        if(id===shelf && street.o.near(roofing,27)){
          porter.pose=hour<12?'hears':'tells';
          show(porter);
        }
        const cut=unlit(visit,shelf);
        const task=street.life.read(BASKET);
        const atWork=!!task && !task.result;
        if(hour>=5 && hour<22 || cut || atWork){
          const actor=pak(hour,signalsHoist(),cut);
          if(district(actor.pos)===id)show(actor);
        }
        const row=street.life.read(TOWEL), load=street.life.read(POLE);
        // When Chai has the other end the two grips belong to one live
        // Standing. His crowd body stays out of the whole market.
        if(row?.result==='won' && !load?.result) return nearby;
        if(row && !row.result){
          if(id==='porters-row'){
            const who=chai(0,6);
            Object.assign(who.pos,stops.towel);
            who.pos.z-=1.124;who.pos.x+=.32;
            who.facing=-.126; who.pose='points';who.holds=[];
            show(who);
          }
        }else if(id===shelf && (atWork || hour>=4.5 && hour<21 || cut)){
          const who=chai(atWork?0:time,hour);
          if(atWork){who.pose='tells'; who.holds=[];}
          show(who);
        }
        return nearby;
      },
    }));
  }
}

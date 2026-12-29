import type { Mark } from '../../../../pages/one/types';
import { POLE } from '../../../foes/bosses/bodies';
import { REST, type LukView, type YardWork } from '../../../foes/bosses/luk-view';
import type { Shape } from '../../../look/parts/shape';
import { BRASS, WOOD, can, turned } from '../../../look/things/make';
import type { Zone } from '../../open';
import { Props } from '../../stories/props';
import { streetLife } from '../../street-life';
import { BASKET } from './basket';
import { blue, dark, ink, lead, pale, red, rice } from './reed';

const span=42;
export function workAt(time:number): YardWork {
  const t=time%span;
  return t<13?'check':t<17?'price':t<29?'sit':'check';
}

function counter(s:Shape){
  const {out,back,stool,up}=REST;
  for(const x of [-.185,.185])for(const z of [-.152,.152]){
    s.box([x-.033,-.051,z-back-.033],[x+.033,stool-.032,z-back+.033],WOOD);
    s.box([x-.036,.044,z-back-.035],[x+.036,.082,z-back+.035],ink);
  }
  s.box([-.251,stool-.055,-back-.208],[.251,stool,-back+.208],dark,{bevel:.012});
  s.box([-.211,stool,-back-.174],[.187,stool+.012,-back+.199],blue);
  for(const x of [-.51,.51]){
    // A leather saddle each side of the centre line takes the yoke.
    s.box([x-.117,-.051,out-.139],[x+.115,.091,out+.142],dark);
    s.box([x-.038,.072,out-.042],[x+.038,up-.049,out+.042],WOOD);
    s.box([x-.047,up-.071,out-.048],[x+.047,up-POLE.thick/2,out+.048],ink);
    for(const k of [-1,1]){
      const z=out+k*.048;
      s.tube([[x,up-.045,z],[x,up+.022,z]],.016,BRASS,6);
    }
    s.tube([[x,.329,out],[x*.556,.71,out]],.031,WOOD,6);
  }
  s.box([-.608,.706,out-.159],[.607,.759,out+.167],WOOD,{bevel:.009});
  s.box([-.371,.609,out+.113],[.374,.724,out+.152],red);
  for(let i=0;i<5;i++){
    const x=i*.051-.107;
    s.box([x,.622,out+.151],[x+.02,.692+(i%3)*.009,out+.159],rice);
  }
  // The pan, and three weights stored upside down to keep water out.
  turned(s,[-.218,.762,out],[[.031,0],[.102,.011],[.148,.068],[.141,.083],[.059,.035],[0,.026]],BRASS,10);
  for(let i=0;i<3;i++){
    const x=.089+i*.113, h=.044+i*.022;
    can(s,[x,.76,out+.026],.046,h,lead,7);
    can(s,[x,.757+h,out+.026],.041,.016,pale,7);
  }
}

export function trading(o:Zone,mark:Mark){
  const props=new Props(o.game), life=streetLife(o.visit);
  const rack=props.add(counter,mark.at,mark.facing);
  rack.name='market/luk-scale';
  let called=-1;
  return {
    update(view:LukView|null,active:boolean){
      rack.visible=!!view && active && o.calm && !o.film && o.near(mark.at,40);
      const time=o.visit.city.clock.now, work=rack.visible?workAt(time):null;
      if(view){
        view.work=work;
        // The measured, grounded fighter can be several centimetres
        // above his map mark. Align both cradles with his actual feet.
        if(work){
          const f=view.body.foe;
          rack.position.copy(f.pos);rack.rotation.y=f.facing;
        }
      }
      const cycle=Math.floor(time/span);
      if(work!=='price' || called===cycle || !o.near(mark.at,7))return;
      called=cycle;
      const choice=life.read(BASKET)?.choice;
      o.mmo.note({type:'say',text:choice==='public'?'Luk · Ten bowls carried. Ten paid. Read it on the brass.'
        :choice==='low'?'Luk · Two tokens on the handles? Send it down to Fook.'
        :cycle%2?'Luk · Nine and a spoonful. Weigh the sack dry.':'Luk · Check the lashings. One cracked pole costs a day’s rice.'});
    },
    stop(){props.stop();},
  };
}

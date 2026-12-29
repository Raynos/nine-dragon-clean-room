import cityHours from '../../../../story/city-hours.json';
import type { Vec } from '../../../core/hook';
import { AT } from '../../../districts/drowned-market/where';
import { stands } from '../../city/now';
import type { Offer, Running, Zone } from '../../open';
import { settle, take, turn, type Life, type Ticket, type Work } from '../work';
import { banks } from './boat';
import { Crossing } from './crossing';
import { ferry } from './ferry';
import { sandal } from './sandal';
import { posts, stops } from './stops';

/** On the mission's ground the hall belongs to the singer, including
 * during a replay. The old bank contract still works on its own shore. */
export const trading=(o:Zone)=>o.visit.quests.done(cityHours.singer) && !o.visit.quests.on(cityHours.singer);

export function pilot(o:Zone,life:Life): Running {
  let live=true,boat:Crossing|undefined,key='',due=0;
  let echo: {at:Vec; age:number; left:number}|undefined;
  // The use prompt must travel with the deck through a whole hold.
  const deck={x:0,y:0,z:0};
  const now=()=>o.visit.city.clock.now;
  const say=(text:string)=>o.mmo.note({type:'say',text});
  const clear=()=>live && !!boat?.ready && trading(o);
  const here=(at:Vec,reach:number)=>o.near(at,reach) && Math.abs(o.game.hero.pos.y-at.y)<.41;
  const pulse=(shape:number[])=>{ if(o.input.device==='touch')globalThis.navigator?.vibrate?.(shape); };
  function record(work:Work,t:Ticket,i:number){
    const result=take(life,work,t,i,now());
    if(!result)return;
    say(result.reply);
    if(!result.changed)return;
    if(work===sandal && t.step.startsWith('knock')){
      o.game.sound('table_tap',posts[i]);
      echo={at:posts[i],age:0,left:2};
      pulse([18,172,27,140,31]);
    }else o.game.sound('quest_step',o.game.hero.pos);
    if(life.read(work.id)?.result){
      settle(life,work,k=>o.haul.gives(o.visit.earner.errand(k),work.name,work.id));
      if(o.mmo.followed===work.id)o.mmo.follows?.(null);
    }
    o.soon();
  }
  function card(work:Work,t:Ticket,valid:()=>boolean){
    o.menu(shut=>({
      id:work.id,title:work.name,back:shut,
      rows:()=>[
        {text:t.hint},
        ...t.acts.map((a,i)=>({act:a.label,do:()=>{shut();if(valid())record(work,t,i);}})),
        {act:'Leave it for now',do:shut},
      ],
    }));
  }
  function show(id:string,at?:Vec,word?:string,act?:()=>void,hold?:number,first=false) {
    if(key===id)return;
    key=id;
    const list:Offer[]=at && word && act ? [{
      id:'drum/'+key,at,word,hold,first,reach:1.92,waits:5,
      press(){if(key===id && clear())act();},
    }]:[];
    o.offers(list);
  }
  const stop=()=>{
    show('');echo=undefined;
    boat?.end();boat=undefined;
  };
  function watch(q:Crossing) {
    const tale=turn(life,sandal,now()),job=turn(life,ferry,now());
    if(q.on){
      const p=q.ride.cars[0].pose;
      deck.x=p.x;deck.y=p.y;deck.z=p.z;
      const i=q.bend;
      if(i>=0){
        const owner=q.mate;
        return show('hold/'+i,deck,
          i?'Brace at the second bend':'Brace at the white bend',
          ()=>{if(q.mate===owner && q.brace(i))pulse([23]);},.32,true);
      }
      const from=q.bank;
      if(from===null)return show('');
      const t=from===0 && tale?.step==='cross'?tale:
        job?.step==='help' || (from===0 && job?.step==='cast')?job:null;
      const work=t && (t===tale?sandal:ferry);
      const word=t?.word??(from?'Return to the east stair':'Pole to the west stair');
      return show([from,t?.id,t?.step,t?.occurrence].join('/'),deck,word,()=>{
        if(t && work)q.start(from,work,t);
        else q.start(from);
      });
    }
    for(const [w,t] of [[sandal,tale],[ferry,job]] as const) {
      if(!t?.manual || ['cross','cast','help'].includes(t.step))continue;
      const knocking=t.step.startsWith('knock');
      const post=knocking?posts.findIndex(p=>here(p,1.22)):-1;
      if(knocking && post<0)continue;
      const p=knocking?posts[post]:stops[t.at as keyof typeof stops];
      const active=()=>clear() && !q.on && here(p,knocking?1.22:1.37) &&
        (t.step!=='tie'||q.bank===1);
      if(!active())continue;
      const name=[t.id,t.occurrence,t.step,post].join('/');
      const word=knocking?t.acts[post].label:t.word;
      return show(name,p,word,()=>{
        if(!active())return;
        if(!t.started)card(w,t,active);
        else record(w,t,Math.max(0,post));
      },t.hold);
    }
    for(let i=0;i<2;i++)if(here(banks[i],1.8) && q.bank===1-i)
      return show('call/'+i,banks[i],'Call Tin’s skiff',()=>{if(q.call(i))o.game.sound('lever',banks[i]);});
    show('');
  }
  return {
    tick(dt){
      if(!live)return;
      if((due-=dt)<=0){
        due=.33;
        const present=trading(o) && o.game?.rides && stands('drowned-market') && o.near(AT,boat?68:51);
        if(boat && !present)stop();
        if(!boat && present)boat=new Crossing(o,life);
      }
      if(!boat)return;
      boat.tick(dt,record);
      if(!clear()){echo=undefined;return show('');}
      if(echo){
        echo.age+=dt;
        if(echo.age>.19){
          o.game.sound('step_wood',echo.at);echo.age=0;
          if(--echo.left<=0)echo=undefined;
        }
      }
      watch(boat);
    },
    end(){live=false;stop();},
  };
}

import type { Game } from '../game/game';
import type { Offer } from './chapter';
import { BACKROOMS, insideRoom, local, type Room } from '../places/stack/backrooms';

const lines={
  minute:['pang.winders','pang.minute'],print:['ho.darkroom','ho.negative'],
  wish:['yee.wish','yee.love'],stars:['fong.ceiling','fong.stars'],mint:['chow.green','chow.mint'],
} as const;
const rewards={
  minute:'A brass minute hand',print:'A silver print',wish:'A paper wish',stars:'A tin star',mint:'A sprig of mint',
};
export const ROOM_FLAGS=[...BACKROOMS.flatMap(r=>['heard-'+r.id,'room-'+r.id]),'red-lamp','for-shan','for-ling','left-tap','right-tap'];
export class Visits {
  private lastUsed=-Infinity;
  private finished=new Map<string,number>();
  constructor(private g:Game){}
  age(id:string){return this.g.time-(this.finished.get(id)??-Infinity);}
  solved(r:Room){return this.g.log.flag('room-'+r.id);}
  get souvenirs(){
    return BACKROOMS.filter(r=>this.solved(r)).map(r=>r.title+' · '+rewards[r.id]);
  }
  private complete(r:Room){
    const {g}=this;
    if(this.solved(r))return;
    g.log.raise('room-'+r.id); this.finished.set(r.id,g.time);
    g.bark(lines[r.id][1]); g.earn(11); g.save.gear.parts+=2;
    g.say(r.title+' · '+rewards[r.id]+' · 11 coins and 2 parts',2.7);
  }
  offer(add:Offer){
    const {g}=this,{log}=g, r=insideRoom(g.hero.pos);
    if(!r || this.solved(r))return;
    const {id,depth:d}=r;
    if(!log.flag('heard-'+id)){
      log.raise('heard-'+id); g.bark(lines[id][0]); g.say(r.title+' · Hidden room',3.2);
    }
    if(g.time-this.lastUsed<.49)return;
    const use=(x:number,z:number,text:string,hold:number,act:()=>void,reach=1.27)=>{
      add(local(r,x,z),reach,text,()=>{this.lastUsed=g.time;act();},{hold});
    };
    const finish=()=>this.complete(r);
    switch(id){
      case 'minute':{
        for (const [i,x] of [-1.32,0,1.32].entries()) {
          use(x,d-1.2,i===0?'Wind the brass clock':i===1?'Wind the station dial':'Wind the small green clock',.52,
            i===2?finish:()=>g.say('One beat a second. Try the clock that ticks twice.',3.2),1.1);
        }
        break;
      }
      case 'print':
        if(!log.flag('red-lamp'))use(1.57,1.74,'Switch on the darkroom light',0,()=>log.raise('red-lamp'));
        else use(-1,d-1.31,'Hold the print under the developer',1.84,finish);
        break;
      case 'wish':
        for(const s of [-1,1]){
          const name=s<0?'Shan':'Ling';
          use(s*1.42,d*.56,'Light a lantern for '+name,.78,()=>{
            log.raise(s<0?'for-shan':'for-ling'); finish();
          });
        }
        break;
      case 'stars':
        use(-.07,1.221,'Draw the blackout curtain',.97,finish,1.02);
        break;
      case 'mint':
        for(const s of [-1,1]){
          const key=s<0?'left-tap':'right-tap';
          if(log.flag(key))continue;
          use(1.21*s,s<0?1.87:d-1.14,s<0?'Draw warm water from the main':'Open the garden drip line',.636,()=>{
            log.raise(key);
            if(log.flag('left-tap')&&log.flag('right-tap'))finish();
            else g.say(s<0?'Open the far drip line.':'The pipe needs warm water.',3);
          });
        }
    }
  }
}

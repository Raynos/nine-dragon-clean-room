import { Ride } from '../../../core/rides';
import type { Zone } from '../../open';
import type { Visit } from '../../visit';
import type { Life, Ticket, Work } from '../work';
import { banks, moor, ports, skiff } from './boat';
import { FERRY } from './ferry';
import { SANDAL } from './sandal';

const byVisit=new WeakMap<Visit,Crossing>();
export const aboard=(v:Visit)=>byVisit.get(v);
const speed=2.6, leg=52, starts=15;

/** An empty boat crosses too. The distant view, a cold entrance and a
 * loaded hall use the same departure bell. Each leg includes time to
 * push off, slow to a stop, load, and put the pole away. */
export function duty(time:number){
  const n=Math.floor(time/leg),from=n%2;
  return { from, elapsed: time-n*leg-starts };
}

export const bends = [[5,18],[28,41]] as const;
type RecordEnd=(w:Work,t:Ticket,index:number)=>void;
export interface Mate { work:Work; ticket:Ticket; from:number; braced:number; }

/** Only complete trips get credit. A passenger may step off at any
 * time. The floor under the water leads safely to both call posts. */
export class Crossing {
  readonly ride: Ride;
  mate?: Mate;
  private leave: number;
  private rest = 0;
  private live=true;
  private readonly visit:Visit;
  private readonly life:Life;
  private readonly o:Zone;

  constructor(o:Zone,life:Life){
    this.o=o;this.life=life;
    const { game,visit }=o;this.visit=visit;
    const now=visit.city.clock.now, {from,elapsed}=duty(now);
    const waiting=this.wants();
    const boat=this.ride=new Ride(game.fight.phys,skiff(()=>speed),waiting??from);
    game.rides.rides.push(boat);byVisit.set(visit,this);
    const nearest=boat.track.nearest(game.hero.pos),span=boat.track.length;
    // A traveller loading on the deck may finish the crossing. Any
    // unfinished fare still waits at its last confirmed boarding check.
    if(nearest.off<.91 && Math.abs(game.hero.pos.y-ports[0].y)<.13) {
      if(nearest.s<1 || nearest.s>span-1)
        boat.load({...boat.save(),at:moor(nearest.s<span/2?0:1)});
      else boat.place(nearest.s,waiting??(nearest.s<span/2?0:1));
    }else if(waiting===undefined && elapsed>0){
      const distance=elapsed*speed;
      if(distance<span)boat.place(from?span-distance:distance,1-from);
      else boat.load({...boat.save(),at:moor(1-from)});
    }
    this.leave=Math.floor(now/leg)-(elapsed<0?1:0);
  }

  private wants(){
    const s=this.life.read(SANDAL),f=this.life.read(FERRY);
    if(s?.step==='tie' || f?.step==='unload' && !f.result)return 1;
    if(s?.step==='cross' || !f?.result && (f?.step==='cast'||f?.step==='home'))return 0;
  }
  get direction(){
    return this.ride.to===null ? Number(this.ride.at===1) : 1-this.ride.to;
  }
  get distance(){
    return this.direction?this.ride.track.length-this.ride.s:this.ride.s;
  }
  get on(){return this.ride.aboard!==null;}
  get bank(){return this.ride.to===null?this.ride.at:null;}
  get bend(){
    const m=this.mate;
    if(!m || m.work.id!==FERRY || m.ticket.step!=='cast' || this.bank!==null)return -1;
    return bends.findIndex(([first,last],i)=>this.distance>=first && this.distance<=last && !(m.braced&(1<<i)));
  }
  get ready(){return this.live && this.o.calm && !this.o.film && this.o.game.hero.grounded && !this.o.game.hero.how;}
  brace(index:number){
    if(!this.mate || !this.on || !this.ready || index<0 || index!==this.bend)return false;
    this.mate.braced|=1<<index;
    this.o.game.sound('cloth',this.ride.cars[0].pose);
    return true;
  }
  /** A bell at either landing brings the empty boat back. */
  call(i:number){
    if(!this.ready || this.on || this.bank!==1-i || !this.o.near(banks[i],1.9))return false;
    return this.ride.send(moor(i));
  }
  start(from:number,work?:Work,ticket?:Ticket){
    if(!this.ready || !this.on || this.bank!==from || this.mate)return false;
    if(work && ticket){
      const s=this.life.read(work.id);
      if(!s || s.result || s.occurrence!==ticket.occurrence || s.step!==ticket.step ||
        ticket.id!==work.id || !['cross','cast','help'].includes(ticket.step) ||
        (ticket.step!=='help' && from!==0))return false;
    }
    if(!this.ride.send(moor(1-from)))return false;
    if(work&&ticket)this.mate={work,ticket,from,braced:0};
    this.o.game.sound('lever',this.ride.cars[0].pose);
    return true;
  }
  tick(dt:number,record:RecordEnd){
    const boat=this.ride;
    boat.dwell({least:2});
    const m=this.mate;
    if(m){
      if(!this.on || this.o.film || !this.o.calm) this.mate=undefined;
      else if(this.bank===1-m.from){
        this.mate=undefined;
        const failed=m.ticket.step==='cast' && m.braced!==3;
        record(m.work,m.ticket,failed?1:m.ticket.step==='help'?1-m.from:0);
      }
    }
    if(this.bank===null){this.rest=11;return;}
    const now=this.visit.city.clock.now, {from,elapsed}=duty(now),service=Math.floor(now/leg);
    const waiting=this.wants();
    this.rest=Math.max(0,this.rest-dt);
    if(this.on || this.rest || this.o.near(banks[this.bank],3.2))return;
    if(waiting!==undefined){
      if(waiting!==this.bank)boat.send(moor(waiting));
    }else if(service>this.leave && elapsed>=0) {
      this.leave=service;
      if(this.bank===from)boat.send(moor(1-from));
    }
  }
  end(){
    if(!this.live)return;
    this.live=false;this.mate=undefined;
    if(aboard(this.visit)===this)byVisit.delete(this.visit);
    this.ride.retire(this.o.game.rides);
  }
}

// Wai follows the person walking the strip. The cart path and the bright
// outer rail are separate. No camp, attack, movement or damage rule changes.
import type { Vec } from '../../../core/hook';
import { FLOOR, FROM, FRONT } from '../../../districts/hum-street/where';
import { brings } from '../../people';
import { visitRoute } from '../residents';
import type { Scenery } from '../scenery';
import { take, turn } from '../work';
import { district } from './gauge';
import { NET, net } from './jobs';
import { at } from './stops';

export const first = 15.25, step = .74, count = 10, last = first + count*step;
const close = (a: number,b: number) => Math.abs(a-b) < .001;
export class Escort {
  s = first;
  following = false;
  left = 0;
  constructor(print = 0) { this.s += Math.max(0, Math.min(count, print))*step; }
  get passed() { return Math.floor((this.s-first+.0001)/step); }
  get safe() { return close(this.s,last); }

  walk(dt: number, pos: Vec, grounded: boolean): void {
    if (dt <= 0) return;
    const side = FRONT-pos.x, leader = pos.z-FROM;
    // Wait on the last dry patch if the player runs off, fights or jumps.
    this.following = grounded && Math.abs(pos.y-FLOOR)<.42 && side>.39 && side<2.25 &&
      leader > this.s + .53 && leader < this.s+3.44 && !this.safe;
    this.left = this.following ? 0 : this.left + dt;
    if (this.following) this.s = Math.min(last, leader-.52, this.s+Math.min(.16,dt)*1.94);
  }
}

export function lead(street: Scenery): void {
  const { o,life } = street;
  const waiting = (where: number) => at(where,1.12,.019);
  const person = visitRoute({ id:'wai', voice:'shop', coat:[.123,.217,.334], pace:1.94,
    path:[{ at:waiting(first), pose:'hears', facing:.3, wait:3 }], arrives:()=>true });
  const customer = person(0,0)!;
  const coiler = visitRoute({ id:'net-hand', voice:'porter', coat:[.182,.136,.118], pace:.88,
    path:[{at:at(23.94,-.734,.02),wait:2,pose:'winds',facing:-1.56}],arrives:()=>true })(0,0)!;
  let trip = new Escort(), called = 0, moving = false, before = -1, warned = false;
  street.each(now => {
    if (now === before) return;
    const dt = before < 0 ? 0 : Math.max(0,now-before);
    before = now;
    const job = life.read(NET);
    if (!job || job.result) { moving = false; return; }
    if (job.occurrence !== called) {
      called = job.occurrence;
      trip = new Escort(job.progress);
      warned = false;
    }
    if (job.step !== 'walk') { moving = false; return; }
    const hero = o.game.hero;
    const was = trip.s;
    trip.walk(dt,hero.pos,o.calm && hero.grounded && !hero.dead);
    moving = trip.s > was;
    if (trip.safe) {
      const t = turn(life,net,now);
      const result = t?.step==='walk' && take(life,net,t,0,now);
      if (result && result.changed) {
        o.game.sound('table_tap',hero.pos);
        o.mmo.note({type:'say',text:result.reply}); o.soon();
      }
    } else if (trip.passed > (job.progress ?? 0)) {
      if(life.advance(NET,called,{ step:'walk', progress:trip.passed })) o.soon();
    }
    if (moving) warned = false;
    else if (!warned && trip.left>2 && o.calm && hero.grounded && o.near(waiting(trip.s),12)) {
      warned = true;
      o.mmo.note({type:'say', text:'“Back here, by the white soles. Take a few steps towards the cable drum. Wait till I catch you.”'});
    }
  });
  const here = [coiler,customer];
  street.onEnd(brings(o.game.scene, {
    on:district, box:{min:at(15,2.1),max:at(24.3,-.95,2)}, wakes:27, mute:true,
    now(){
      const job = life.read(NET), now = o.visit.city.clock.now;
      const walked = job && job.step!=='walk';
      const end = !!job?.result;
      const home = end && now-job.updated>=net.again!;
      const gone = end && !home && now-job.updated>27;
      coiler.pose = end&&!home ? job.choice==='slack'?'over':'hears' : 'winds';
      customer.pos.z = FROM + (home || !job ? first : walked ? last : trip.s);
      customer.pos.x = FRONT - (walked&&!home ? .74 : 1.12);
      customer.vel.z = moving ? 1.94 : 0;
      customer.facing = moving ? 0 : walked&&!home ? Math.PI*.42 : .19;
      customer.idle = !moving;
      customer.doing = moving?'walk':'stand';
      customer.pose = moving?null:walked&&!home?'points':trip.left>2?'old':'hears';
      here.length = gone ? 1 : 2;
      if (!gone) here[1] = customer;
      return here;
    },
  }));
}

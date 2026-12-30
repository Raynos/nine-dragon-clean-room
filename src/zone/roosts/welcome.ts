import type { Vec } from '../../core/hook';
import type { Zone } from '../open';
import { streetLife } from '../street-life';
import { Loft, type Disturbance, type Roost } from './flight';
import { Ring } from './call';
import { Palm } from './hand';

// An address stamped on a brass ring. He can meet the same racing
// pigeon at any of the four stops. The save never owns a pose or a timer.
const ring = 'secret/engine-row/nineteen';

export class Welcome {
  readonly flock: Loft;
  private readonly palm: Palm;
  private readonly ring: Ring;
  private readonly air: Disturbance;
  private known: boolean;
  private waiting = 0;
  private offered = false;
  private holding = 0;
  private release = 0;
  private prompt = '';
  constructor(private readonly o: Zone, readonly site: Roost) {
    this.flock = new Loft(site);
    this.palm = new Palm(o.game.him);
    this.ring = new Ring(o.audio);
    this.known = streetLife(o.visit).read(ring)?.result === 'won';
    this.air = { at:{...site.at}, speed:0, alarm:0, visible:to=>this.clear(to) };
  }

  private clear(to: Vec): boolean {
    const p=this.o.game.hero.pos, y=p.y+1.45;
    const a=to.x-p.x, b=to.y+.15-y, c=to.z-p.z, d=Math.hypot(a,b,c);
    return d < .21 || !this.o.fight.phys.cast(p.x,y,p.z,a/d,b/d,c/d,d-.16);
  }
  private still(): boolean {
    const {game, fight, calm, busy, step} = this.o, {hero} = game;
    if (!calm || busy && step<3 || !hero.grounded || hero.st!=='move' || hero.busy || hero.pose ||
        fight.fighter.act || game.him.anim.closing>=0 || Math.hypot(hero.vel.x,hero.vel.z)>.24) return false;
    const {pos,facing} = hero, {at} = this.site, x=at.x-pos.x, z=at.z-pos.z, d=Math.hypot(x,z);
    if (d>1.91 || d<.26 || Math.abs(at.y-pos.y-1.2)>.31) return false;
    return x*Math.sin(facing)+z*Math.cos(facing) > d*.62 && this.clear(at);
  }
  private ask(word: string): void {
    if (word===this.prompt) return;
    this.prompt=word;
    if (!word) return this.o.offers([]);
    this.o.offers([{
      id:'roost/nineteen', at:this.site.at, reach:2.45, word, waits:3, shut:false,
      press:()=>{
        if (this.prompt!==word) return;
        if (this.offered) return this.stop();
        if (!this.still() || this.flock.birds[0]!.state!=='rest') return;
        this.offered=true;
        this.holding=0;
        this.ask('');
        const {pos,facing}=this.o.game.hero;
        this.palm.offer(pos,facing,this.o.game.armed);
      },
    }]);
  }
  private stop(): void {
    const lead=this.flock.birds[0]!;
    if (this.offered && lead.state==='hand') {
      if (!this.o.audio) this.o.game.sound('cage-wings',{...lead.at});
      this.release=.18;
    } else this.palm.release();
    this.offered=false;
    this.waiting=0;
    this.ask('');
  }
  private remember(): void {
    const life=streetLife(this.o.visit);
    if (life.start(ring,{occurrence:1,step:'read'}) && life.finish(ring,1,{result:'won'})) {
      this.o.mmo.note({type:'say',text:'Stamped on the brass ring. “19 • SANG • ENGINE ROW”'});
      this.o.soon();
    }
    this.known=true;
  }
  tick(dt:number): void {
    const {game,fight}=this.o, {hero}=game, {pos:p,vel:v}=hero, lead=this.flock.birds[0]!;
    this.air.at.x=p.x;
    this.air.at.y=p.y+1.24;
    this.air.at.z=p.z;
    // The walk controller keeps a negative vertical speed into the floor.
    this.air.speed=Math.hypot(v.x,hero.grounded ? 0 : v.y,v.z);
    this.air.alarm=fight.fighter.act ? 6 : hero.st==='glide' ? 4.1 : 0;

    if (this.release>0 && (this.release-=dt)<=0) this.palm.release();
    if (this.offered && ((this.holding+=dt)>14 || !this.still())) this.stop();
    this.palm.tick(dt);
    if (this.palm.raised && this.offered && lead.state==='rest' && lead.invite()) {
      if (!this.o.audio) game.sound('cage-wings',{...lead.at});
    }
    const hand=this.offered && lead.state==='hand' ? this.palm.where() : undefined;
    const first=this.flock.tick(dt,this.air,hand);
    this.ring.tick(dt,lead,this.air);
    if (first) {
      if (this.offered) this.stop();
      if (this.o.audio) this.o.audio.play('wings',{pos:first,volume:.31,pitch:.94,spread:1.2});
      else game.sound('wings',first);
    }
    if (this.offered) {
      if (lead.aboard) {
        if (!this.known) this.remember();
        this.ask('Let it fly');
      }
    } else {
      this.waiting = lead.state==='rest' && this.still() ? this.waiting+dt : 0;
      this.ask(this.waiting<(this.known ? .2 : .54) ? '' : this.known ? 'Call Nineteen' : 'Offer your hand');
    }
  }

  /** The last pose during the draw can come after the fixed ticks. */
  follow(): boolean {
    const lead=this.flock.birds[0]!;
    if (this.offered && lead.aboard) Object.assign(lead.at,this.palm.where());
    return this.flock.birds.some(b=>b.state!=='rest' || b.spread>0);
  }
  end(): void {
    this.ask('');
    this.offered=false;
    this.palm.end();
  }
}

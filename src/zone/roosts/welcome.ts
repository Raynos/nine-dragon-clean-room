import type { Vec } from '../../core/hook';
import type { Zone } from '../open';
import { weather } from '../city/now';
import { Drift } from './drift';
import { streetLife } from '../street-life';
import { ease, Loft, type Disturbance, type Roost } from './flight';
import { Ring } from './call';
import { Palm } from './hand';
import { fed, knows, ring } from './ring';

export class Welcome {
  readonly flock: Loft;
  readonly drift=new Drift();
  private readonly ground=(p:Vec,d:number):number|null=>{
    const hit=this.o.fight.phys.cast(p.x,p.y,p.z,0,-1,0,d);
    return hit ? p.y-hit.t : null;
  };
  private readonly palm: Palm;
  private readonly ring: Ring;
  private readonly air: Disturbance;
  private known: boolean;
  private waiting = 0;
  private offered = false;
  private holding = 0;
  private attention = 0;
  private free = false;
  private readonly quiet = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  private readonly lens = { vista:true, boom:1, rise:0, gaze:null as number|null };
  private release = 0;
  private prompt = '';
  constructor(private readonly o: Zone, readonly site: Roost) {
    this.flock = new Loft(site);
    this.palm = new Palm(o.game.him);
    this.ring = new Ring(o.audio);
    this.known = knows(o.visit);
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
        this.free=false;
        this.holding=0;
        this.ask('');
        const {pos,facing}=this.o.game.hero;
        const eye=this.o.game.camera?.position;
        const right=!!eye && (eye.x-pos.x)*Math.cos(facing)-(eye.z-pos.z)*Math.sin(facing)<0;
        this.palm.offer(pos,facing,this.o.game.armed,right);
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
    // A bird that took seed from him at home will stand her ground
    // through the rush. A blade or a canopy can still startle her.
    if (this.known && !this.air.trust && this.air.speed>.2) this.air.trust=fed(this.o.visit);
    this.air.alarm=fight.fighter.act ? 6 : hero.st==='glide' ? 4.1 : 0;

    if (this.release>0 && (this.release-=dt)<=0) this.palm.release();
    if (this.offered && ((this.holding+=dt)>14 || !this.still())) this.stop();
    if (this.offered && game.cam?.handsOff < .06) this.free=true;
    this.attention=Math.min(1,Math.max(0,this.attention + (this.offered ? dt/1.13 : -dt/.72)));
    if (this.offered) {
      const d=Math.hypot(p.x-this.site.at.x,p.z-this.site.at.z);
      this.palm.aim(p,game.eyeLevel ? game.cam.yaw+Math.PI : hero.facing,d,game.eyeLevel);
    }
    this.palm.tick(dt);
    if (this.palm.raised && this.offered && lead.state==='rest' && lead.invite()) {
      if (!this.o.audio) game.sound('cage-wings',{...lead.at});
    }
    const hand=this.offered && lead.state==='hand' ? this.palm.where() : undefined;
    const first=this.flock.tick(dt,this.air,hand);
    this.ring.tick(dt,lead,this.air);
    if (first) {
      this.drift.start(first,this.flock.birds);
      if (this.offered) this.stop();
      if (this.o.audio) this.o.audio.play('wings',{pos:first,volume:.31,pitch:.94,spread:1.2});
      else game.sound('wings',first);
    }
    if(this.drift.live) {
      const sky=weather(), wet=sky?.wet ?? sky?.now ?? 0;
      this.drift.tick(dt,p,this.air.speed,wet && sky?.dry(this.site.at) ? 0 : wet,this.ground);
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

  // Ease down to the level of the animal. The player still owns yaw
  // throughout. A glance takes over the nod until the next encounter.
  get shot() {
    if (!this.attention) return;
    const q = this.quiet ? 0 : ease(this.attention), tall=this.o.game.camera?.aspect<1;
    this.lens.boom=1-(tall ? .57 : .62)*q;
    this.lens.rise=-(tall ? .38 : .16)*q;
    this.lens.gaze=this.free || this.quiet ? null : -.38*q;
    return this.lens;
  }
  /** The last pose during the draw can come after the fixed ticks. */
  follow(): boolean {
    const lead=this.flock.birds[0]!;
    if (this.offered && lead.aboard) Object.assign(lead.at,this.palm.where());
    return this.drift.moving || this.flock.birds.some(b=>b.state!=='rest' || b.spread>0);
  }
  end(): void {
    this.ask('');
    this.offered=false;
    this.palm.end();
  }
}

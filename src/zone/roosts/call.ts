import type { AudioEngine } from '../../audio/engine';
import type { Disturbance, Homing } from './flight';
import { ease } from './flight';

// Use the actual stroke rather than a clock started at the interaction.
// Interrupting the hop cancels its remaining sounds. The rail answers
// once at the returning feet, never at a landing on the glove.
export class Ring {
  private last: Homing['state'] = 'rest';
  private beat = -1;
  private claps = 0;
  private stay = 0;
  private call = 0;
  constructor(private readonly ear?: Pick<AudioEngine,'play'>) {}

  tick(dt:number, b:Homing, air:Disturbance):void {
    const pos=b.at, now=b.state;
    if (this.last!==now) {
      if (now==='rest' && (this.last==='back'||this.last==='out')
          && Math.hypot(pos.x-air.at.x,pos.y-air.at.y,pos.z-air.at.z)<6.7) {
        this.ear?.play('pigeon-feet',{pos});
      }
      this.last=now;
      this.claps=0;
      this.beat=-1;
    }
    if ((now==='hand' || now==='back') && b.spread>.38) {
      const beat=Math.floor((b.phase+.2)/(2*Math.PI));
      if (this.beat!==beat && this.claps<3) {
        this.ear?.play('pigeon-clap',{pos:{...pos},volume:[.89,.66,.36][this.claps]});
        this.beat=beat;
        this.claps++;
      }
    }

    const perched = b.aboard || now==='rest' && air.speed<.25 &&
      Math.hypot(pos.x-air.at.x,pos.y-air.at.y,pos.z-air.at.z)<3.1;
    if (!perched) {
      this.call=this.stay=b.throat=0;
      return;
    }
    this.stay+=dt;
    const wait=b.aboard ? .19 : 2.8;
    if (this.stay>=wait && this.stay-dt<wait) {
      this.call=.65;
      this.ear?.play('pigeon-coo',{pos:{...pos},volume:b.aboard ? .93 : .63});
    }
    if (this.call>0) {
      this.call=Math.max(0,this.call-dt);
      const age=.65-this.call;
      b.throat=ease(age/.072)*ease(this.call/.19)*(.8+.2*Math.cos(77*age));
    }
  }
}

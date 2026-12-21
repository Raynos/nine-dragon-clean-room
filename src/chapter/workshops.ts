import type { AudioEngine } from '../audio/engine';
import type { WorkSound } from '../audio/work-sounds';
import type { Vec } from '../core/hook';
import type { Game } from '../game/game';
import { point, world, type District } from '../ground/atlas';
import { vec } from '../ground/city';
import { MARKS } from '../places/stack/counters';
import { FISH_PUMP } from '../places/stack/fish-pump';

// A source is fixed to its own window, counter or pipe. Walking round a
// corner should let the listener tell a nearby landing from one overhead.
interface Source {
  district: District;
  sound: WorkSound;
  at: Vec;
  range: number;
  volume: number;
  rest: number;
  pitch: number;
}
const rise=(p:Vec,height=1):Vec=>({...p,y:p.y+height});
const above=(id:string,height?:number)=>rise(vec(point(id).at),height);
const street=(x:number,y:number,z:number)=>vec(world([x,y,z]));
const sources:Source[]=[
  { district:'square',sound:'stitch',at:street(-92.4,4.9,-33.3),range:17,volume:.61,rest:1.96,pitch:.94 },
  { district:'square',sound:'stitch',at:street(-88.3,4.9,-33.3),range:17,volume:.55,rest:2.45,pitch:1.14 },
  { district:'square',sound:'stitch',at:street(-85.3,8.1,-33.3),range:18,volume:.62,rest:2.18,pitch:1 },
  { district:'square',sound:'crank',at:street(-75.74,1.1,-31.21),range:14,volume:.71,rest:3.05,pitch:.87 },
  { district:'square',sound:'bowls',at:above('qiao'),range:23,volume:.62,rest:4.2,pitch:.96 },
  { district:'station',sound:'shutter',at:rise(vec(world(MARKS.pang)),2),range:26,volume:.73,rest:6.6,pitch:1.02 },
  { district:'market',sound:'bubbles',at:FISH_PUMP.gauge,range:17,volume:.54,rest:1.16,pitch:.91 },
  { district:'steps',sound:'hammer',at:rise(vec(world(MARKS.fei)),.78),range:27,volume:.48,rest:3.44,pitch:1.01 },
  { district:'ward',sound:'bur',at:above('clinic',1.4),range:38,volume:.68,rest:4.95,pitch:.9 },
  { district:'vein',sound:'pipe',at:above('return-line'),range:26,volume:.52,rest:3.12,pitch:1.07 },
  { district:'vein',sound:'pipe',at:above('joint'),range:22,volume:.63,rest:2.44,pitch:.88 },
  { district:'vein',sound:'pipe',at:above('ma',1.9),range:42,volume:.72,rest:2.24,pitch:.98 },
];

function strength(g:Game,s:Source) {
  const c=g.chapter!;
  switch(s.sound) {
    case 'stitch':return c.blackout.state.flatsOn ? 1 : 0;
    case 'crank':return c.blackout.state.last==='crew' ? 0 : 1;
    case 'shutter':return c.station.jam ? 1.34 : .85;
    case 'bubbles':return c.fishPump.state.oxygen;
    case 'hammer':return c.stepsFire.state.phase==='idle'?1:0;
    case 'bur':return c.battery.state.theatreLit && !g.log.isDone('the-surgeon') ? 1 : 0;
    case 'pipe':return c.surge.state.phase==='active' ? 1.22 : 1;
    case 'bowls':return g.log.flag('shot') && !g.log.flag('bounty') ? 0 : 1;
  }
}

/** Each machine finishes a short phrase before resting. No burst on
 * resuming a tab and no accumulated work on entering a new district. */
export class Workshops {
  private check=0;
  private due=sources.map(()=>0);
  private played=sources.map(()=>0);
  update(g:Game,audio:Pick<AudioEngine,'work'>):void {
    const now=g.time;
    if (now<this.check || !g.chapter || !g.connections) return;
    this.check=now+.08;
    if (g.framed || g.fight.fighter.down || g.riding) return;
    const h=g.hero.pos;
    for (let i=0;i<sources.length;i++) {
      const s=sources[i];
      if (!g.connections.isOpen(s.district)) continue;
      const p=s.at;
      const d=Math.hypot(h.x-p.x,(h.y+1.48-p.y)*1.46,h.z-p.z);
      if (d>=s.range) { this.due[i]=0;continue; }
      if (!this.due[i]) this.due[i]=now+.17+(i*.371)%1.06;
      if (this.due[i]>now) continue;
      const level=strength(g,s);
      if (!level) {this.due[i]=0;continue;}
      const n=this.played[i]++;
      // Short pause to move the cloth back under the foot, ragged on
      // a hand crank. The pressure main beats faster toward the yard.
      const cadence=s.sound==='pipe' ? .46+.54*d/s.range : 1;
      const rest=n%4===3 && s.sound==='stitch' ? 1.93 : 0;
      this.due[i]=now+s.rest*cadence*(1+.12*Math.sin(n*7.3+i))+rest;
      const gain=level*s.volume*Math.min(1,3.5*(1-d/s.range))*(g.fight.fighting?.22:1);
      audio.work(s.sound,p,gain,s.pitch*(1+.033*Math.sin(i*2+n)));
    }
  }
}

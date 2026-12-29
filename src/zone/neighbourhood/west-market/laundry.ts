import { Vector3 } from 'three/webgpu';
import { BRASS, WOOD, wire } from '../../../look/things/make';
import type { Paint, Shape } from '../../../look/parts/shape';
import type { Scenery } from '../scenery';
import { handsOf } from './carry';
import { TOWEL } from './jobs';
import { basket, blue, dark, ink, pale, red, rice } from './reed';
import { stops } from './stops';

function cloth(s: Shape, x: number, top: number, tint: Paint, checks = false): void {
  const h = top - .709;
  s.box([x-.166,h,.014],[x+.162,top,.05],tint,{bevel:.009});
  s.box([x-.148,h+.164,-.043],[x+.124,top,.014],tint);
  for (let i=0;i<2;i++) {
    const y = h+.053+i*.064;
    s.box([x-.167,y,.049],[x+.161,y+.033,.057],checks ? red : dark);
    if(checks) {
      const u = x-.095+i*.131;
      s.box([u,h,.048],[u+.044,top,.055],red);
      s.box([u,h+.161,-.049],[u+.044,top,-.04],red);
    }
    const a=x-.061+i*.104;
    s.box([a,top-.05,.014],[a+.024,top+.052,.065],pale);
    s.box([a-.004,top,.051],[a+.028,top+.014,.069],BRASS);
  }
}

export function laundry(street: Scenery) {
  const id='porters-row', p=stops.hook;
  const span = stops.towel.x-p.x;
  const origin = {x:p.x, y:p.y-.05, z:p.z+.897};
  const read = () => street.life.read(TOWEL);
  const taken = () => {
    const job = read();
    return !!job?.result || job?.load === 'checks';
  };
  const held = () => handsOf(street.o.visit)?.work.id===TOWEL;
  street.add(id,origin,s=>{
    for(const x of [-1.42,span+.43]){
      s.box([x-.04,0,-.041],[x+.04,2.24,.041],WOOD);
      s.box([x-.127,.006,-.123],[x+.124,.156,.136],ink);
      s.box([x-.071,1.966,-.061],[x+.072,2.135,.061],dark);
    }
    wire(s,[-1.42,2.06,0],[span+.43,2.06,0],.237,.015,dark,9);
    for(const [x,tint] of [[-1.043,blue],[-.547,rice],[.587,dark],[1.2,pale],[2.03,red],[3.47,rice],[4.03,blue]] as const){
      const f=(x+1.42)/(span+1.85);
      cloth(s,x,2.06-.948*f*(1-f),tint);
    }
    for (const x of [0,span]) {
      for(const side of [-.224,.224]) {
        const u = x+side;
        s.box([u-.042,0,-.268],[u+.043,.743,-.184],WOOD);
        s.tube([[u,.728,-.296],[u,.687,-.131],[u,.728,.032]],.024,BRASS,6);
      }
      s.box([x-.318,.625,-.312],[x+.315,.694,.08],WOOD);
      s.box([x-.235,.008,-.652],[x+.258,.024,-.491],rice);
    }
  }).name='market/towel-line';
  const checks=street.add(id,origin,s=>cloth(s,0,0,rice,true),{face:180,change(g){
    const job = read();
    if (taken() && !job?.result) return false;
    g.position.x=p.x+(job?.result?0:span);
    g.position.y=origin.y+(job?.result?1.911:2.004);
  }});
  checks.name='market/checks';
  const group = street.add(id,origin,s=>basket(s,[0,0,0],'rice'),{change(g){
    if(held() || read()?.result)return false;
    g.position.set(p.x+(taken()?span:0),origin.y+.694,origin.z-.125);
  }});
  group.name='market/waiting';
  const other = new Vector3();
  street.add(id,stops.hook, s=>basket(s,[0,-.131,0],'rice'),{ change(g){
    if (!held() || street.o.film) return false;
    const { him } = street.o.game;
    if(!him.group.visible)return false;
    him.sockets.gripL.getWorldPosition(g.position);
    him.sockets.gripR.getWorldPosition(other);
    g.position.add(other).multiplyScalar(.5);
    g.rotation.y=street.o.game.hero.facing;
  }}).name='market/rice-in-arms';
  street.add(id,stops.hook,s=>cloth(s,0,0,rice,true),{change(g){
    if (!held() || !taken() || street.o.film || !street.o.game.him.group.visible) return false;
    const { him } = street.o.game;
    him.sockets.gripL.getWorldPosition(g.position);
    g.rotation.y=street.o.game.hero.facing;
  }}).name='market/checks-in-hand';
}

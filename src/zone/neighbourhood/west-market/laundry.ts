import { Vector3 } from 'three/webgpu';
import { BRASS, WOOD, wire } from '../../../look/things/make';
import type { Paint, Shape, V3 } from '../../../look/parts/shape';
import type { Scenery } from '../scenery';
import { handsOf } from './carry';
import { TOWEL } from './jobs';
import { basket, blue, dark, ink, pale, red, rice } from './reed';
import { stops } from './stops';

// Follow the two faces around the rope, then turn the front hem back
// on itself. The same red weave comes down over the lip of the basket.
function cloth(s: Shape, x: number, top: number, tint: Paint, checks = false, folded = false): void {
  const width = folded ? .234 : .329, drop = folded ? .387 : .709;
  const warp = [-.5,-.32,-.19,.16,.29,.5];
  const weft = [0,.09,.14,.19,.24,1];
  const point = (i:number, j:number, side:number): V3 => {
    const u=warp[i], v=weft[j];
    const swing = Math.sin(i*2.4+x)*.019;
    const lean = (1-v)*(.017*Math.sin(11*x)-u*.022);
    const length = side>0 ? drop : folded ? .095 : drop-.16;
    const dy = (1-v)*(length+.023*Math.sin(1.8*i+x));
    const away = side*(.023+.017*(1-v))+swing*(1-v);
    return [x+u*width+lean,top-dy,away];
  };
  for(let i=0;i<warp.length-1;i++) {
    const stripe = checks && (i===1 || i===3);
    for(const side of [-1,1])for(let j=0;j<weft.length-1;j++) {
      const band=j===1 || j===3;
      const dye=band && stripe ? dark : stripe || (checks && band) ? red : band ? dark : tint;
      const a=point(i,j,side), b=point(i+1,j,side), c=point(i+1,j+1,side), d=point(i,j+1,side);
      s.quad(a,b,c,d,dye);
      s.quad(b,a,d,c,dye);
    }
    const t=weft.length-1;
    s.quad(point(i,t,1),point(i+1,t,1),point(i+1,t,-1),point(i,t,-1),stripe?red:tint);
  }
  if (!folded) for (const offset of [-.067,.064]) {
    const a=x+offset;
    s.box([a-.014,top-.05,-.031],[a+.014,top+.052,.031],pale);
    s.box([a-.017,top,-.036],[a+.017,top+.014,.036],BRASS);
  }
}

export function laundry(street: Scenery) {
  const id='porters-row', p=stops.hook;
  const span = stops.towel.x-p.x;
  const topAt = (x:number) => 2.076-.237*Math.sin(Math.PI*(x+1.42)/(span+1.85));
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
      cloth(s,x,topAt(x),tint);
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
    g.position.y=origin.y+topAt(job?.result?0:span);
  }});
  checks.name='market/checks';
  const group = street.add(id,origin,s=>basket(s,[0,0,0],'rice'),{change(g){
    if(held() || read()?.result)return false;
    g.position.set(p.x+(taken()?span:0),origin.y+.694,origin.z-.125);
  }});
  group.name='market/waiting';
  const other = new Vector3();
  const carried = street.add(id,stops.hook, s=>basket(s,[0,-.131,0],'rice'),{ change(g){
    if (!held() || street.o.film) return false;
    const { him } = street.o.game;
    if(!him.group.visible)return false;
    him.sockets.gripL.getWorldPosition(g.position);
    him.sockets.gripR.getWorldPosition(other);
    g.position.add(other).multiplyScalar(.5);
    g.rotation.y=street.o.game.hero.facing;
  }});
  carried.name='market/rice-in-arms';
  street.add(id,stops.hook,s=>cloth(s,0,0,rice,true,true),{change(g){
    if (!taken() || read()?.result) return false;
    // The checked towel stays on the waiting load across an interruption.
    const from = held() ? carried : group;
    if (!from.visible) return false;
    g.position.copy(from.position);
    g.rotation.copy(from.rotation);
    g.translateY(from === carried ? .119 : .25);
    g.translateZ(.207);
  }}).name='market/checks-in-hand';
}

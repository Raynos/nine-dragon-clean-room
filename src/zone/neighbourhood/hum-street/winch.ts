import type { Shape } from '../../../look/parts/shape';
import { BRASS, ENAMEL, WOOD } from '../../../look/things/make';
import type { Scenery } from '../scenery';
import { count, first, lead, step } from './escort';
import { copper, district, face, ink, lacquer, paper, pin, red } from './gauge';
import { NET, net } from './jobs';
import { at } from './stops';

function frame(s: Shape): void {
  // Boot soles lead the eye along the dead side of the board. Cleats and
  // sockets on the outside keep their electrical yellow and sealed red.
  for(let n=0;n<=count;n++){
    const x = first+step*n, z = 1.31+(n%2?.086:-.086);
    s.at([x,.018,z],n%2?9:-9,()=>{
      s.box([-.121,0,-.061],[-.05,.003,.061],paper,{skip:'y'});
      s.box([-.019,0,-.063],[.108,.003,.058],paper,{skip:'y'});
      for(const j of [-1,0,1])s.box([.104,0,.041*j-.017],[j?.135:.15,.003,.041*j+.014],paper,{skip:'y'});
    });
  }
  // The cantilever clamps to the outside of the deck, with a cradle at the
  // bottom. Nothing on the grappling beam projects into either swing.
  for(const x of [23.64,24.86]){
    s.tube([[x,-.48,3.37],[x,-.48,3.84],[x,1.03,4.64],[x,1.03,3.61]],.051,lacquer,6);
    s.box([x-.07,.9,3.54],[x+.07,1.132,3.85],BRASS);
    s.tube([[x,1.1,3.76],[x,4.6,3.76],[x,4.75,4.24],[x,4.68,4.91]],.038,lacquer,6);
    s.tube([[x,4.63,4.91],[x,4.78,3.35],[24.25,4.741,3.243]],.019,copper,6);
    s.tube([[x,4.8,4.1],[x,1.076,4.1]],.012,BRASS,5);
    s.box([x-.058,1.035,3.79],[x+.057,1.18,4.85],WOOD);
  }
  for(const z of [3.91,4.35,4.81])s.box([23.52,1.115,z-.044],[24.951,1.184,z+.043],WOOD);
  // Hand wheel and two catches on the near side of the rail.
  s.box([23.333,1.177,3.28],[23.809,1.757,3.53],lacquer);
  for(const y of [1.216,1.638])s.tube([[23.351,y,3.26],[23.79,y,3.26]],.022,BRASS,6,true);
  s.tube([[23.53,1.427,3.32],[23.53,1.427,3.04]],.055,BRASS,8,true);
  s.tube(Array.from({length:15},(_,i)=>[23.53+.161*Math.sin(i*Math.PI/7),1.427+.161*Math.cos(i*Math.PI/7),3.12] as const),.018,red,5);
  for(const angle of [0,2.094,4.189]){
    s.tube([[23.53,1.427,3.12],[23.53+.161*Math.sin(angle),1.427+.161*Math.cos(angle),3.12]],.011,ink,5);
  }
  s.tube([[23.49,1.627,3.37],[23.49,3.89,3.44],[23.64,4.6,3.76]],.019,pin,5);
}

function trawl(s: Shape): void {
  for(let j=0;j<=6;j++){
    const y=-j*.475;
    s.tube([[-.6,y,0],[0,y-.055,-.058],[.6,y,0]],j&&j<6?.012:.023,j===6?ENAMEL:pin,5);
  }
  for(let j=0;j<=6;j++){
    const x=(j-3)*.192;
    const line=Array.from({length:7},(_,n)=>[x+(n%2?.038:-.038),-.475*n,-.045+.072*Math.abs(x)] as const);
    s.tube(line,.011,j%2?ink:copper,5);
  }
  for (const x of [-.566,.55])s.box([x-.064,-2.864,-.061],[x+.064,-2.604,.059],red);
  s.box([-.146,-2.855,-.086],[.146,-2.679,.011],paper);
}

export function winch(street: Scenery): void {
  lead(street);
  street.add(district,at(0,0),frame,{face,range:45}).name='dry strip';
  street.add(district,at(24.25,4.106,4.181),trawl,{face,range:36,change(g,t){
    const q = street.life.read(NET), hand = street.hand(NET);
    const waiting = !q || q.result && t-q.updated>=net.again!;
    const speed = q?.load==='felt' ? 2 : 1;
    const lifting = q ? Math.min(1, Math.max(0,t-q.at)*speed/4.4) : 0;
    let depth = waiting ? .92 : 1-.792*lifting;
    if (!waiting && q?.result) depth = q.choice==='pinned'?.208:1;
    else if(hand)depth = hand.tool.kind==='dial'?.29-.082*hand.fraction:.208+.792*hand.fraction;
    g.scale.y=depth;
    g.rotation.x=(waiting?.02:.065)*Math.sin(t*1.84)*depth;
  }}).name='haul net';
}

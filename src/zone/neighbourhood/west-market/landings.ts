import { TO } from '../../../districts/rope-street/where';
import type { Paint, Shape, V3 } from '../../../look/parts/shape';
import { BRASS, WOOD, can, painted, turned } from '../../../look/things/make';
import type { Scenery } from '../scenery';
import { handsOf } from './carry';
import { POLE } from './jobs';
import { dark, pale, red, rice } from './reed';
import { stair } from './stops';

// The even turns are only 1.85 m deep. Put the rail gear outboard.
// On the rock side every blind corner has its own wall and tail rope.
const rust=painted([.62,.13,.067],{wet:.29,grime:.96});
const iron=painted([.09,.17,.161],{wet:.67,grime:.84});
const old:Paint={scan:'wood-planks',tint:[1.41,1.25,.98],grime:.61,wet:.31};
const canvas:Paint={scan:'plaster-pink',tint:[.32,.73,.76],grime:.52,wet:.5};
const glass:Paint={scan:'plain',tint:[1.32,.84,.29],glow:.41};
export const origin=stair(0,0,241.2);

function lamp(s:Shape,x:number,y:number,z:number){
  s.tube([[x,y+.177,z-.16],[x,y+.201,z],[x,y+.126,z]],.014,iron,5);
  turned(s,[x,y+.039,z],[[.119,0],[.057,.072],[.023,.088],[0,.089]],iron,7);
  can(s,[x,y-.067,z],.063,.113,glass,7);
  can(s,[x,y-.093,z],.086,.026,iron,7);
  for(const k of [-1,1])s.tube([[x+k*.054,y-.088,z+.034],[x+k*.068,y+.042,z+.034]],.008,dark,4);
}

// The bench folds against the wall. Its U cut takes the head of a
// shutter without trapping the lower porter's fingers against the rock.
function bench(s:Shape){
  for(const x of [-1.089,.54,1.088]){
    s.box([x-.058,.019,-.031],[x+.058,1.391,.036],iron);
    s.tube([[x,.153,.027],[x,.491,.147]],.024,rust,6);
    s.tube([[x-.086,.477,.079],[x+.086,.477,.079]],.042,BRASS,6);
  }
  for(let i=0;i<4;i++){
    const y=.488+i*.21;
    s.box([-1.212,y,.033],[i>=2?.615:1.213,y+.204,.083],i%2?old:WOOD);
    if(i>=2)s.box([.885,y,.033],[1.211,y+.204,.083],old);
  }
  s.box([-1.26,.431,-.021],[1.235,.472,.166],old);
  for(const x of [.603,.894])s.box([x-.024,.899,.061],[x+.024,1.309,.103],rust);
  s.box([.593,.876,.065],[.921,.919,.102],BRASS);
  for(const x of [-1.01,-.861,.244])s.box([x-.028,.617,.078],[x+.03,1.257,.098],rust);
  s.tube([[-1.26,1.341,.027],[-.72,1.171,.099],[.093,1.343,.058]],.014,pale,5);
  lamp(s,-1.027,1.566,.128);
}

function line(s:Shape){
  // A rope from the return edge, laid back in the hooks after the lift.
  for(const x of [-.683,.683]){
    s.box([x-.047,-.332,-.067],[x+.044,.138,.064],iron);
    s.tube([[x,.043,0],[x-.03,.334,.156],[x,.431,.244]],.029,iron,6);
  }
  s.tube([[-.701,.386,.226],[.701,.389,.224]],.031,old,6);
  for(let i=0;i<5;i++){
    const p:V3[]=[];
    for(let j=0;j<=10;j++){
      const angle=j*Math.PI/5;
      p.push([.114*Math.cos(angle)+.166+i*.036,.139+.294*Math.sin(angle),.253+.018*i]);
    }
    s.tube(p,.017,i%2?dark:pale,5);
  }
  s.tube([[.179,.368,.264],[-.129,.183,.25],[-.142,-.403,.22],[-.228,-1.081,.301]],.019,pale,5);
  s.tube([[-.23,-1.124,.305],[-.222,-1.031,.294]],.025,red,6);
}

function scar(s:Shape){
  s.tube([[0,1.1,-.937],[0,1.101,-.174],[0,1.104,.393]],.041,rice,6);
  s.tube([[0,1.102,.375],[0,1.104,.519]],.048,rust,7);
  for(let i=0;i<7;i++){
    const z=.09*i-.543;
    s.tube([[0,1.099,z],[0,1.1,z+.038]],.045,i%2?old:dark,5);
  }
  // Two ends of the split shirt are still tied under the scrape.
  for(const sign of [-1,1]){
    const z=-.239+.046*sign;
    s.tube([[.039,1.111,z],[.056,.852,z-.03],[.091,.761,z+.086*sign]],.018,rice,4);
  }
}

function drying(s:Shape){
  for(const x of [-.855,.855]){
    s.tube([[x,-.196,-.018],[x,.29,.025],[x,.36,.426]],.017,iron,5);
    s.box([x-.029,-.149,-.02],[x+.029,.061,.041],rust);
  }
  s.tube([[-.855,.361,.414],[0,.251,.429],[.855,.361,.414]],.012,dark,5);
  for(let i=0;i<4;i++){
    const x=-.77+i*.39,y=.271+.09*Math.abs(x),z=.422+i%2*.043;
    const p=i===1?canvas:old;
    s.quad([x+.029,y-.58,z+.066],[x+.301,y-.534,z+.061],[x+.32,y,z],[x,y+.011,z],p);
    s.quad([x+.301,y-.534,z+.052],[x+.029,y-.58,z+.057],[x,y+.011,z-.009],[x+.32,y,z-.009],p);
    s.tube([[x+.061,y-.049,z+.027],[x+.044,y+.045,z+.003]],.02,WOOD,5);
    s.tube([[x+.039,y-.536,z+.068],[x+.302,y-.491,z+.065]],.012,i===2?red:rice,4);
  }
}

export function steps(s:Shape){
  s.at([0,0,0],TO.south,()=>{
    const at=(a:number,b:number,y:number,draw:(s:Shape)=>void,angle=0)=>
      s.at([a,y-origin.y,b],angle,()=>draw(s));
    // The call at each turn names a feature you can see on the approach.
    at(-10.382,.724,247.09,bench);
    at(-.674,3.881,244.17,line,90);
    at(-10.565,6.103,241.25,line);
    at(-.696,3.443,238.33,scar);
    at(-10.209,6.104,235.41,drying);
    for(const [i,a,y] of [[1,-14.601,247.09],[3,-14.106,241.25],[5,-13.853,235.41]]){
      at(a,3.407,y,()=>{
        for(let j=0;j<3;j++){
          const h=.069+j*.21;
          s.box([-2.201,h,-.044],[2.19,h+.204,.034],j===1?rust:WOOD);
        }
        for(const x of [-1.948,-.59,.609,1.956])
          s.box([x-.046,0,.032],[x+.047,.728,.061],iron);
        for(let j=0;j<i;j++){
          const x=-.18*i+.36*j;
          s.box([x,1.104,-.03],[x+.186,1.473,.043],old);
          s.tube([[x+.031,1.208,.046],[x+.152,1.293,.043]],.028,red,5);
        }
        lamp(s,1.526,1.583,.14);
      },90);
    }
    // Hose guards on the six sloping centre rails. They wrap the old top
    // rods, including the parts visible underneath the staircase from town.
    for(let i=0;i<6;i++){
      const east=i%2===1;
      const y=250-i*17.5/6-origin.y, b=east?3.256:3.596;
      const p=(u:number):V3=>[east?-7.34+4.24*u:-3.1-4.24*u,y+1.012-2.745*u,b];
      s.tube([p(.117),p(.926)],.042,i===0?rust:iron,6);
      for(const u of [.145,.817,.873])s.tube([p(u),p(u+.018)],.05,u===.873?BRASS:old,6);
      if(i===0)for(let j=0;j<3;j++){
        const [ax,ay]=p(.16+j*.24),[bx,by]=p(.39+j*.24);
        const z=b+.045;
        s.quad([bx,by-.59,z],[ax,ay-.59,z],[ax,ay-.381,z],[bx,by-.381,z],rust);
        s.quad([ax,ay-.59,b],[bx,by-.59,b],[bx,by-.381,b],[ax,ay-.381,b],rust);
        s.tube([[ax,ay-.39,z],[bx,by-.39,z]],.014,WOOD,4);
        s.tube([[ax,ay-.57,z],[ax,ay-.407,z]],.021,BRASS,5);
      }
    }
  });
}

// The upper carriage rests in the jaws when the shutter is on its
// forks. Its handle comes out to meet the porters as the weight passes.
export function latch(street:Scenery){
  const pin=stair(-.445,3.88,244.17);
  street.add('rope-street',pin,s=>{
    s.box([-.024,-.038,-.038],[.029,.037,.367],iron);
    s.tube([[0,0,.31],[0,0,.544]],.039,rust,6);
    s.tube([[0,0,.514],[0,0,.556]],.043,rice,6);
  },{face:TO.south,range:21,change(g,time){
    g.position.y=244.557;
    const entry=street.life.read(POLE);
    const raised=entry && !entry.result && ['go1','lift2','go2'].includes(entry.step);
    const holding=handsOf(street.o.visit)?.work.id===POLE;
    const t=entry?Math.max(0,Math.min(1,(time-entry.updated)/.52)):0;
    g.rotation.x=raised?-.31-.773*(holding?t:1):.16;
  }}).name='market/turn-catch';
}

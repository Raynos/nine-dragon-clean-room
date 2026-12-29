// The talkback is entirely separate from the Street Wire and playable radio.
// Both ends of the line use the city clock, even after walking out and back in.
import type { Shape, V3 } from '../../../look/parts/shape';
import { BRASS, ENAMEL, WOOD, wire } from '../../../look/things/make';
import { LANDING } from '../../../districts/hum-street/where';
import { stands } from '../../city/now';
import { unlit } from '../../public/away';
import { visitors } from '../residents';
import type { Scenery } from '../scenery';
import { bend, copper, district, ink, lacquer, paper, pickup, pin, red, testSet } from './gauge';
import { rack, shadow } from './rack';
import { dryStrip, winch } from './winch';
import { at, stops } from './stops';
import { FAN } from './voice';

function returnLead(s: Shape): void {
  // Lash the pair to the outside, beneath the deck all the way to the short grate.
  for (const i of [0,1]) {
    const z=3.749+i*.038, y=-.23-i*.06;
    const line: V3[] = [[11.65,1.51,3.59],[11.65,1.41,z],[11.65,y,z]];
    for(const x of [10.4,6.3,2,0]){
      const a=line[line.length-1]!;
      line.push([(a[0]+x)/2,y-.091,z+.04],[x,y,z]);
    }
    line.push([-.18,y,3.166],[-2.23,y,3.166],[-2.23,1.11,3.097+i*.054]);
    s.tube(line,.019,i?ink:copper,6);
    wire(s,[-2.23,1.154,3.145+i*.028],[-3.947,1.362,3.664+i*.031],.36,.014,i?ink:copper);
    s.tube([[11.26+i*.69,-.353,3.581],[11.26+i*.69,-.407,3.788],[11.26+i*.69,.01,3.788]],.025,lacquer,5);
  }
  for(const x of [10.4,6.3,2,0]) {
    s.tube([[x,-.09,3.58],[x,-.094,3.839],[x,-.336,3.84],[x,-.332,3.56]],.018,BRASS,6);
    s.box([x-.051,-.295,3.694],[x+.05,-.191,3.756],lacquer);
  }
  s.box([-2.588,1.025,2.921],[-1.877,1.114,3.188],WOOD,{bevel:.012});
  for(const x of [-2.377,-2.079]){
    s.box([x-.11,1.111,2.937],[x+.106,1.163,3.18],BRASS,{bevel:.012});
    for(let i=0;i<5;i++) s.box([x-.071,1.16,2.958+.04*i],[x+.072,1.169,2.977+.04*i],i%2?ink:pin);
  }
  // A perforated metal monitor by the first battery. The apprentices can
  // feed it from the outer rail or leave the small hand loop closed.
  s.box([-.47,1.035,.405],[-.05,1.446,.556],lacquer,{bevel:.025});
  for(let i=0;i<6;i++) s.box([-.405,1.093+.049*i,.553],[-.116,1.119+.049*i,.564],ink);
  s.tube([[-.24,1.1,.478],[-.24,-.18,.478],[-.24,-.187,3.186]],.014,ink,5);
}

// Keep the plugs at hand height. Mount the moving gauges above the heads
// of the apprentices, so the silent reply is legible from the grating.
const RISE = .64;
function box(s: Shape): void {
  // Existing shield post and the turning rail carry the case.
  s.box([-.493,-.39,-.097],[.462,.329,.048],WOOD,{bevel:.019});
  s.box([-.448,-.33,.045],[.423,.294,.068],lacquer);
  for(const x of [-.381,.341]){
    s.box([x-.021,-.74,-.082],[x+.021,.335,-.036],BRASS);
    s.tube([[x,-.442,-.035],[x,-.53,-.26]],.024,BRASS,6);
    s.tube([[x,.244,.061],[x,.244,.089]],.021,pin,6,true);
  }
  for (const x of [-.376,.334]) {
    s.box([x-.022,.31,-.077],[x+.022,.827,-.026],BRASS);
    s.tube([[x,.263,.056],[x,.303,.114],[x,RISE+.02,.114],[x,RISE+.02,.064]],.017,copper,6);
  }
  s.box([-.423,RISE-.154,-.08],[.381,RISE+.189,.048],WOOD,{bevel:.018});
  s.box([-.399,RISE-.131,.043],[.363,RISE+.161,.068],lacquer);
  for(const x of [-.177,.156]) {
    s.at([0,RISE,0],0,()=>{
      s.box([x-.141,-.099,.067],[x+.142,.134,.091],paper);
      for (let j=-2;j<=2;j++)s.tube([[x+j*.046,.082,.093],[x+j*.046,.11,.093]],.005,ink,4);
      s.tube([[x,-.067,.091],[x,-.067,.123]],.019,pin,8,true);
    });
    for(let k=0;k<4;k++)s.box([x-.114,-.097+.046*k,.064],[x+.117,-.08+.046*k,.078],ink);
    s.tube([[x,-.219,.066],[x,-.219,.146]],.061,BRASS,9,true);
    s.tube([[x,-.219,.142],[x,-.219,.157]],.038,ink,8,true);
  }
}

function answers(street: Scenery): void {
  const where=at(-3.984,3.924,1.523);
  for (const [i,x] of [-.177,.156].entries()) {
    street.add(district,at(-4.091,3.924+x,1.456+RISE),s=>{
      s.tube([[0,-.012,0],[0,.156,0]],.011,red,5,true);
    },{face:180,range:19,change(g,t){ g.rotation.z=.6-bend(t+8-i*1.72)*1.19; }}).name='reply '+i;
  }
  street.add(district,where,s=>{
    // Join both terminals to the two brass buttons on the teaching strip.
    for(const x of [-.177,.156]){
      s.tube([[x,-.219,.151],[x,-.219,.222],[x,.379,.141],[x,.439,.034]],.018,red,7);
      s.tube([[x,.439,.011],[x,.439,.081]],.042,BRASS,9,true);
    }
    s.box([-.342,.311,-.042],[.318,.566,.017],ENAMEL);
    s.tube([[-.101,.442,.031],[.012,.442,.031],[.071,.478,.031],[.041,.512,.031]],.017,ink,6);
  },{face:180,change:()=>street.life.read(FAN)?.choice==='bench'}).name='open lesson';
  street.add(district,where,s=>{
    wire(s,[-.177,-.219,.157],[.156,-.219,.157],.325,.021,copper,10);
    for(const x of [-.186,.151])s.tube([[x,-.218,.141],[x,-.218,.209]],.035,ink,8,true);
    // Felt above the dials damps the case without hiding either needle.
    s.box([-.36,.174,.062],[.337,.252,.123],ink,{bevel:.014});
  },{face:180,change:()=>street.life.read(FAN)?.choice==='private'}).name='practice loop';

  let last=-1;
  street.each(t=>{
    const n=t%8, knock=n<.13?0:n>=.5&&n<.63?1:n>=1.08&&n<1.24?2:-1;
    const stamp=3*Math.floor(t/8)+knock;
    if(knock<0 || stamp===last) return;
    last=stamp;
    const {o}=street;
    if(!o.calm || !stands(district) || !o.near(stops.speaker,4.8) || street.hand(FAN))return;
    const voice=street.life.read(FAN)?.choice;
    if(voice==='private')return;
    o.game.sound(knock===2&&voice==='bench'?'lever':'table_tap',stops.speaker);
  });
}

function lesson(street: Scenery): void {
  const call=()=>street.life.read(FAN);
  const landing=(s:number,z:number)=>at(s,z,LANDING.up+.022);
  const rehearsal=(now:number,hour:number)=>{
    const job=call();
    // Keep an accepted handoff reachable after closing, and leave time
    // for the last reply before the pair head home.
    return hour>=6 && hour<23 || !!job && (!job.result || now-job.updated<15);
  };
  const pen=landing(-4.695,4.42);
  visitors(street,district,[
    { id:'hei', voice:'bun', coat:[.074,.236,.242], pace:.83, arrives:rehearsal,
      carrying:{pose:'bag',hands:['bag']},
      path:[
        {at:pen,wait:13,facing:.6,pose:'tells'},
        {at:landing(-4.73,4.94),wait:3,facing:-2.41,pose:'hears'},
        {at:landing(-4.4,4.91),wait:4,facing:1.81,pose:'strap'},
        {at:landing(-4.44,4.44),wait:2,facing:.37,pose:'hears'},
      ] },
    { id:'kit', voice:'tiles', coat:[.337,.118,.068], pace:.9, arrives:rehearsal,
      path:[
        {at:landing(-4.771,3.017),wait:9,facing:-.71,pose:'hears'},
        {at:landing(-4.931,2.49),wait:5,facing:-2.12,pose:'tells'},
      ] },
    { id:'talkback-listener', voice:'shop', coat:[.229,.165,.311], pace:.94,
      arrives:(_,h)=>call()?.choice==='bench' && h>=9 && h<20 && !unlit(street.o.visit),
      path:[
        {at:landing(-6.46,2.54),wait:12,facing:-.532,pose:'hears'},
        {at:landing(-6.83,2.21),wait:4,facing:1.83,pose:'tells'},
      ] },
  ]);
}

export function show(street: Scenery): void {
  testSet(street, s => {
    returnLead(s); rack(s); dryStrip(s);
    // Same local frame and seats as the two independently moving needles.
    s.at([-3.984,1.523,3.924],-90,()=>box(s));
  });
  shadow(street);
  winch(street);
  pickup(street);
  answers(street);
  lesson(street);
}

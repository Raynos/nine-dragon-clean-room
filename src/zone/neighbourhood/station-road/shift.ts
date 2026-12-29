import type { Vec } from '../../../core/hook';
import type { RGB } from '../../../town/clothes';
import type { Live } from '../../../crowd/view';
import { trainAt } from '../../../districts/kitchen-line/empty-stop-rail';
import { brings } from '../../people';
import { visitRoute, type Stop } from '../residents';
import type { Scenery } from '../scenery';
import { STUB } from './stub';

const step = (x:number,y:number,z:number,wait:number,facing:number,pose:Stop['pose'], hands?: Stop['hands']):Stop =>
  ({at:{x,y,z},wait,facing,pose,hands});
const east = 'station-road', bridge = 'station-road-bridge', mill = 'moon-yard';
const lap: RGB = [.196,.276,.31], sister: RGB = [.51,.094,.037];

export const checks = [
  step(182.62,250.12,14.126,11,-2.56,'tells'),
  step(182.793,250.12,13.872,4,2.18,'winds'),
  step(182.244,250.12,12.951,2,2.79,'calls'),
];
export const route = [
  step(178.687,250.02,4.391,14,1.13,'pastes'),
  step(178.51,250.02,4.097,2,-.31,'fold'),
  step(178.89,250.02,3.846,4,.19,'over'),
];
export const cut = [
  step(188.154,256.98,142.195,12,-1.51,'winds'),
  step(188.419,256.98,142.648,3,-2.16,'pockets'),
  step(188.717,256.98,143.235,3,2.43,'hears'),
];
export const signing = [step(210.012,250.24,91.829,4,-1.35,'haggles'),
  step(210.012,250.24,91.829,3,-1.35,'tells')];

const here = () => true;
export function people(street: Scenery) {
  const { game, visit }=street.o;
  const kai=visitRoute({id:'checker-kai',coat:[.052,.207,.162],voice:'porter',pace:.91,path:checks,arrives:here});
  const paste=visitRoute({id:'paster-lap',coat:lap,voice:'porter',pace:.82,path:route,arrives:here});
  const cakes=visitRoute({id:'ka-yan',coat:sister,voice:'shop',pace:.78,path:cut,arrives:here});
  const sign=visitRoute({id:'paper-aunt',coat:[.192,.07,.231],voice:'granny',pace:1,path:signing,arrives:here});
  const meet=visitRoute({id:'paster-lap',coat:lap,voice:'porter',pace:.76,arrives:here,
    path:[step(195.19,250.03,132.772,5,1.67,'tells'),step(195.19,250.03,132.772,6,1.67,'hears')]});
  const share=visitRoute({id:'ka-yan',coat:sister,voice:'shop',pace:.71,arrives:here,
    path:[step(196.931,250.03,132.419,6,-1.37,'hears'),step(196.931,250.03,132.419,5,-1.37,'laughs')]});
  const ride=visitRoute({id:'clinic-worker',coat:[.749,.735,.64],voice:'shop',pace:.94,arrives:here,
    path:[step(195.19,250.03,132.772,5,1.67,'bag',['bag']),step(195.19,250.03,132.772,3,2.55,'strap',['bag'])]});

  // The checker and two workers have one roster. Both ends can be streamed
  // at once. Moving supper elsewhere must not leave doubles above the rail.
  function group(on:string,min:Vec,max:Vec,staff:(add:(actor: Live|null)=>void,t:number,h:number,meeting:boolean)=>void) {
    const list:Live[]=[];
    street.onEnd(brings(game.scene,{on,box:{min,max},wakes:29,now(){
      const t=visit.city.clock.now,h=visit.hour;
      list.length=0;
      staff(v=>{ if (v && street.o.near(v.pos,30)) list.push(v); },t,h,
        street.life.read(STUB)?.choice==='hatch' && h>=20 && h<21);
      return list;
    }}));
  }
  const needle = (x:number,y:number,z:number):Vec=>({x,y,z});
  group(east,needle(178,250,3),needle(184,251,15),(add,t,h,meeting)=>{
    const task=street.life.read(STUB);
    const check=kai(t,h)!;
    const wind=trainAt(game.hero)?.wash(182)??0;
    if(check.idle && Math.abs(wind)>.12){
      check.pose='calls';
      check.facing=wind>0 ? -2.43 : 2.61;
    }
    if(h>=5 && h<23 || task?.step==='clock' || !task) add(check);
    if(!meeting && (h>=6 && h<20.1 || task?.step==='clock')) add(paste(t,h));
  });
  group('station-road-south',needle(209,250,91),needle(211,251,93),(add,t,h)=>{
    if(h>=8 && h<19 || street.life.read(STUB)?.step==='hands')add(sign(t,h));
  });
  group(mill,needle(187,256,142),needle(189,258,144),(add,t,h,meeting)=>{
    if(!meeting && (h>=8 && h<21 || street.life.read(STUB)?.step==='tin'))add(cakes(t,h));
  });
  group(bridge,needle(195,250,132),needle(198,251,134),(add,t,h,meeting)=>{
    if(meeting){ add(meet(t,h)); add(share(t,h)); }
    else if(h>=20 && h<21 && street.life.read(STUB)?.choice==='punch')add(ride(t,h));
  });
}

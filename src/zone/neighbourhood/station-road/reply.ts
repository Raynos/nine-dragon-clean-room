import { Vector3 } from 'three/webgpu';
import type { Bend } from '../../../crowd/poses';
import type { Live } from '../../../crowd/view';
import { brings } from '../../people';
import { visitRoute, type Stop } from '../residents';
import type { Scenery } from '../scenery';
import { pale, red, ticket } from './metal';
import { STUB } from './stub';

const on='station-road-south';
const speaker=(x:number,z:number,facing:number):Stop=>
  ({at:{x,y:250.24,z},wait:6,facing,pose:'hears'});
// On either side of the spot on the curb. From the road the right hand
// clears Ren's shoulder. Both people stand on the higher paving.
export const pair=[speaker(210.2,90.85,-.65),speaker(210.55,93.15,-2.51)] as const;
const lift=(v:number)=>{
  const u=Math.min(1,Math.max(0,v));
  return u*u*(3-2*u);
};
const peak=(t:number,at:number)=>lift(1-Math.abs(t-at)/.212);
export function signal(t:number) {
  t%=6;
  const spread=lift((t-.41)/.53)*(1-lift((t-1.91)/.52));
  const wrist=lift((t-1.93)/.53)*(1-lift((t-3.72)/.49));
  const tap=peak(t,2.77)+peak(t,3.44);
  const answer=lift((t-3.86)/.49)*(1-lift((t-5.32)/.58));
  return {spread,wrist,tap,answer};
}

const reachAt=new Vector3(),elbow=new Vector3();
function reach(d:Parameters<Bend>[0],side:'L'|'R',x:number,y:number,z:number) {
  const k=(d.rig.m.H+d.rig.m.sole)/1.66;
  reachAt.set(x*k,y*k,z*k);
  d.reach('arm'+side,'fore'+side,'hand'+side,reachAt,elbow.set(side==='L'?.66:-.66,-1,-.2));
}
export function signs(time:()=>number):[Bend,Bend] {
  // Two open hands for ten. Bring the left wrist across, tap twice
  // with the right, then let the other neighbour show the printed time.
  return [d=>{
    const {spread:s,wrist:w,tap:p}=signal(time()), calm=1-s-w;
    reach(d,'L',.194*calm+.417*s+.015*w,.86*calm+1.473*s+1.15*w,.202*calm+.278*s+.34*w);
    reach(d,'R',-.18*calm-.42*s-.104*w+.073*p,.891*calm+1.5*s+1.422*w-.202*p,
      .221*calm+.292*s+.341*w);
  },d=>{
    const {answer:a}=signal(time());
    reach(d,'R',-.18+.11*a,1.01+.37*a,.222+.174*a);
    reach(d,'L',.14-.03*a,.94+.108*a,.283);
  }];
}

export function exchange(street:Scenery) {
  const {visit,game}=street.o;
  const says=visitRoute({id:'paper-aunt',coat:[.192,.07,.231],voice:'granny',pace:1,path:[pair[0]],arrives:()=>true});
  const replies=visitRoute({id:'late-neighbour',coat:[.048,.254,.271],voice:'shop',pace:1,path:[pair[1]],arrives:()=>true});
  const actors:Live[]=[], [count,show]=signs(()=>visit.city.clock.now);
  let held=-1, live=true;
  street.onEnd(()=>{ live=false; });
  const paper=street.add(on,pair[1].at,s=>{
    ticket(s,.085,.02,0,-1,pale);
    for(const x of [.056,.081])s.box([x,-.017,-.003],[x+.013,.025,.014],red);
  },{range:17,change:(_,t)=>held===t&&!street.o.film});
  paper.name='the second half';
  const hand: NonNullable<Live['inHands']>=({group,doll})=>{
    if(!live||street.o.film||!street.o.near(pair[1].at,17))return;
    paper.position.copy(doll.wp[doll.rig.id.handR]).multiply(group.scale)
      .applyQuaternion(group.quaternion).add(group.position);
    paper.rotation.set(-.23,group.rotation.y+.29,.132);
    held=visit.city.clock.now;
    paper.visible=true;
  };
  street.onEnd(brings(game.scene,{on,box:{min:{x:209,y:250,z:90},max:{x:211,y:252,z:94}},wakes:24,now(){
    actors.length=0;
    const t=visit.city.clock.now,h=visit.hour,task=street.life.read(STUB);
    if(street.o.film || (h<8||h>=19)&&task?.step!=='hands')return actors;
    const first=says(t,h)!,second=replies(t,h)!;
    if(!street.o.near(first.pos,22))return actors;
    if(task?.step==='hands' || Math.floor(t/6)%4===0){
      first.pose=count;
      second.pose=show;
    }else{
      first.pose='talk';
      second.pose='hears';
    }
    second.inHands=hand;
    actors.push(first,second);
    return actors;
  }}));
}

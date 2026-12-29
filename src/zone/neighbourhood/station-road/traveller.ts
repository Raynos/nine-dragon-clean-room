// The lost passenger waits west of the queue until the ticket has a
// destination. Restoring a mid-walk save uses the same city-clock instant.
import { Quaternion } from 'three/webgpu';
import type { Live } from '../../../crowd/view';
import type { Shape } from '../../../look/parts/shape';
import type { RGB } from '../../../town/clothes';
import { brings } from '../../people';
import type { StreetEntry } from '../../street-life';
import { visitRoute, type Stop } from '../residents';
import type { Scenery } from '../scenery';
import { passenger, SLIP, slip } from './jobs';
import { ink, pale, red, sheet } from './metal';

const wait=(x:number,z:number,facing:number,pose:Stop['pose']):Stop=>
  ({at:{x,y:250.10,z},wait:0,facing,pose});
const line=wait(185.21,21.46,-.91,'hears');
const point=wait(182.27,20.75,-1.07,'tells');
const trips = [
  {name:'needle',pace:1.18,coat:[.148,.307,.291],stops:[wait(182.07,17.35,1.65,'fold')]},
  {name:'spring',pace:1.45,coat:[.83,.343,.057],stops:[
    wait(181.18,16.85,0,'hears'),wait(179.6,10.48,0,'hears'),wait(178.56,5.331,2.26,'up')]},
  {name:'binding',pace:1.1,coat:[.304,.175,.344],stops:[
    wait(184.7,22.88,0,'hears'),wait(186.91,23.77,1.44,'pastes')]},
] satisfies {name:string;pace:number;coat:RGB;stops:Stop[]}[];

const seconds=(a:Stop,b:Stop,pace:number)=>Math.hypot(a.at.x-b.at.x,a.at.z-b.at.z)/pace;
function journey({name,pace,coat,stops}: typeof trips[number]) {
  const path=[line,point,...stops], back=path.slice(1,-1).reverse();
  const first=seconds(line,point,pace);
  const walk=path.slice(1).reduce((n,p,i)=>n+seconds(path[i],p,pace),0);
  const stay=8;
  const move=visitRoute({
    id:'station-'+name,voice:'shop',child:name==='spring',coat,pace,arrives:()=>true,
    path:[...path.slice(0,-1),{...path[path.length-1],wait:stay},...back,{...line,wait:1}],
  });
  let occurrence=0, start=0;
  return (entry:Readonly<StreetEntry>|undefined,now:number,hour:number):Live|null=>{
    if(!entry)return move(0,hour);
    const age=Math.max(0,now-entry.at);
    if(entry.step==='match'&&!entry.result){
      const actor=move(Math.min(first,age),hour)!;
      // At a route vertex the next leg has not begun yet.
      if(age>=first){ actor.pose=point.pose; actor.facing=point.facing; }
      return actor;
    }
    if(!entry.result){
      occurrence=entry.occurrence;
      start=Math.max(entry.at+first,entry.updated);
      return move(Math.min(walk,age,first+Math.max(0,now-start)),hour);
    }
    // If the player ran ahead, finish walking before showing the stamp.
    // A later load at the counter can start at the signed stop.
    const arrived=Math.max(entry.updated,occurrence===entry.occurrence?start+walk-first:entry.at+walk);
    const t=walk+now-arrived;
    if(t>=walk*2+stay)return null;
    return move(Math.max(0,Math.min(age,t)),hour);
  };
}

export function platform(){
  const paths=trips.map(journey);
  return (row:Readonly<StreetEntry>|undefined,now:number,hour:number)=>{
    const next=row?.result && !row.pending && !row.news && now>=row.updated+slip.again!;
    const n=row?(row.occurrence+(next?1:0)):1;
    const index=passenger(n);
    return {index,actor:paths[index](next?undefined:row,now,hour)};
  };
}

// The hand covers the lower corner, leaving the stamp visible from either
// shoulder. Keep the folds in the one street material even under a cut.
function paper(s:Shape,n:number) {
  s.box([-.118,-.027,-.004],[.023,.172,.004],pale);
  s.box([-.115,.136,-.006],[.02,.149,.006],red);
  s.box([-.112,-.012,-.006],[-.046,.001,.006],ink);
  if(n===0){
    for(const y of [.045,.085])s.box([-.091,y,-.006],[-.011,y+.018,.006],ink);
  }else if(n===1){
    s.tube([[-.047,.036,-.008],[-.047,.036,.008]],.013,red,8,true);
    for(const z of [-.008,.008])s.tube([[-.047,.036,z],[-.017,.11,z]],.008,ink,4);
  }else{
    for(const x of [-.09,-.055,-.02])s.box([x,.023,-.006],[x+.016,.118,.006],ink);
  }
}

function folded(s:Shape){
  // Cut the four slopes from the same old timetable. The torn red stripe
  // runs round two sides only. A returning fold makes the brim.
  for(const f of [0,180])s.at([0,0,0],f,()=>{
    s.quad([-.145,-.027,.104],[.145,-.027,.104],[.044,.135,.002],[-.044,.135,.002],pale);
    s.quad([.145,-.027,.104],[.145,-.027,-.104],[.044,.135,-.002],[.044,.135,.002],sheet);
    s.box([-.15,-.041,.088],[.15,.01,.117],sheet);
    s.box([-.142,-.018,.117],[.102,-.007,.119],red);
    s.box([.127,-.04,-.088],[.15,-.004,.088],pale);
  });
  s.box([-.044,.129,-.005],[.044,.135,.005],ink);
}

export function traveller(street:Scenery) {
  const {visit,game}=street.o, on='station-road', route=platform(), here:Live[]=[];
  const prop=(name:string,draw:(s:Shape)=>void)=>{
    const p=street.add(on,point.at,draw,{range:34,change:()=>!street.o.film});
    p.name=name;
    p.children[0].visible=false;
    return p;
  };
  const hat=prop('folded timetable',folded),hand=new Quaternion();
  const tickets=trips.map((job,n)=>prop('stamp '+job.name,s=>paper(s,n)));
  const grips=tickets.map((ticket,i):NonNullable<Live['inHands']>=>({group,doll})=>{
    const {id,m,restPos,restQ}=doll.rig;
    ticket.position.copy(doll.wp[id.handR]).multiply(group.scale).applyQuaternion(group.quaternion).add(group.position);
    ticket.rotation.set(-.25,group.rotation.y+.28,.13);
    ticket.children[0].visible=true;
    if(i!==1)return;
    const h=id.head;
    hand.copy(doll.wq[h]).multiply(hat.quaternion.copy(restQ[h]).invert());
    hat.position.set(0,m.H+m.sole+.007*m.hk-restPos[h].y,.004-restPos[h].z)
      .applyQuaternion(hand).add(doll.wp[h]).multiply(group.scale).applyQuaternion(group.quaternion).add(group.position);
    hat.quaternion.copy(group.quaternion).multiply(hand);
    hat.children[0].visible=true;
  });

  const hide=()=>{
    for(const t of tickets)t.children[0].visible=false;
    hat.children[0].visible=false;
  };
  street.onEnd(brings(game.scene,{
    on,box:{min:{x:178,y:250,z:5},max:{x:187,y:252,z:24}},wakes:26,
    now(){
      here.length=0;
      hide();
      const {actor,index}=route(street.life.read(SLIP),visit.city.clock.now,visit.hour);
      if(actor&&street.o.near(actor.pos,26)){
        actor.inHands=grips[index];
        here.push(actor);
      }
      return here;
    },
  }));
}

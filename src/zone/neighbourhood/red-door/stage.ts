// The wings are clipped to the make-up mirror's awning and to the robe
// stand. The gap between them stays open. A narrow wicket folds down on
// the end of the stand, outside both of tonight's costumes.
import { card } from '../../../districts/red-door/card';
import { ALONG } from '../../../look/street/where';
import type { Shape } from '../../../look/parts/shape';
import { BRASS, plain } from '../../../look/things/make';
import type { Scenery } from '../scenery';
import { AUDIENCE } from './audience';
import { fallen, leaving } from './conditions';
import { stops, terrace } from './stops';
import { blue, board, braid, hinge, ink, lacquer, leaf, lid, metal, old, oval, paper, puppet, red, soot, tin, umbrella } from './woodwork';

const face = ALONG.turn, yaw = face*Math.PI/180;
// The first cloth used to hang behind the mirror's solid valance.
// Bring the hand out beyond the post. Both lamps already reach this paper.
const wings = [[9.49,1.485,2.515],[10.83,1.366,2.55]] as const;
const silk = plain([.69,.44,.24],{glow:.135,grime:.18});
export function shutter(s:Shape) {
  for (let i=0;i<7;i++) {
    const x=-.31+i*.09;
    s.box([x,-.339,-.014],[x+.048,.332,.011],i%2 ? blue : leaf);
    s.box([x+.048,-.327,-.023],[x+.092,.333,-.002],i%2 ? leaf : blue);
  }
  for (const k of [-1,1]) s.box([k*.32-.013,-.351,-.022],[k*.32+.013,.335,.012],old);
  s.box([-.318,.263,.012],[.32,.283,.019],braid);
  s.tube([[-.31,-.346,.018],[.306,-.346,.018]],.016,BRASS,6);
}
function greens(s: Shape) {
  lacquer(s,[-.29,.915,-.33],[.29,.983,.04]);
  s.box([-.226,.984,-.212],[.227,1.003,.027],old);
  for(const k of [-1,1]) {
    s.tube([[k*.237,.67,-.29],[k*.235,.91,.01]],.016,metal,5);
    s.tube([[k*.244,.92,-.258],[k*.244,1.489,-.258]],.021,old,5);
  }
  for (let i=0;i<5;i++) {
    const x=-.18+i*.047;
    s.tube([[x,1.017,-.008],[x+.018,1.029,-.14],[x+.06,1.045,-.194]],.013,paper,6);
    s.tube([[x+.028,1.034,-.146],[x+.025,1.079,-.211]],.024,leaf,5);
  }
  s.box([.124,1.006,-.205],[.137,1.092,-.043],tin);
  s.tube([[.132,1.077,-.045],[.133,1.078,.041]],.016,old,6);
  s.box([-.287,1.438,-.24],[.281,1.487,-.18],soot);
  for (let i=0;i<4;i++) {
    const x=-.247+i*.128;
    s.box([x,1.244+(i%2)*.046,-.224],[x+.102,1.462,-.218],i===2?red:paper);
    s.tube([[x+.044,1.459,-.242],[x+.044,1.459,-.181]],.013,BRASS,5);
  }
}
function frames(s:Shape) {
  for (const [i,[u,q,h]] of wings.entries()) {
    s.at([u,h,q],0,()=>{
      board(s,.715,.785,silk);
      for (const k of [-1,1]) {
        hinge(s,.321*k,-.16,.058);
        if(i===0) {
          s.tube([[.288*k,.384,0],[.288*k,.454,-.06],[.288*k,.454,-q-.005]],.016,metal,6);
        } else {
          s.tube([[.303*k,-.379,-.015],[.303*k,-.418,-.62],[.303*k,.305,-.62],[.303*k,.321,-1.368]],.021,metal,6);
        }
        s.tube([[.285*k,.379,.083],[.282*k,-.396,.08],[.283*k,-.438,.081]],.005,braid,4);
      }
      if(i) umbrella(s,.002,.049); else puppet(s,-.053,.01,.059,0);
    });
  }
  // The glass clears the last horizontal awning bar at 8.90. The lower
  // cheek is lashed back to the post through a short wood spacer.
  s.tube([[8.867,2.161,1.465],[9.154,2.161,1.48]],.021,old,6);
  for(const x of [8.91,9.096])s.tube([[x,2.19,1.49],[x,2.13,1.49],[x,2.13,1.44],[x,2.19,1.44],[x,2.19,1.49]],.007,braid,5);
  for(const y of [2.29,2.34])s.tube([[9.84,y,1.504],[10.175,y-.12,1.437],[10.48,y,1.387]],.006,braid,5);
  s.at([11.83,0,1.326],0,()=>greens(s));
}

export function ledger(s:Shape) {
  // The brass lip runs at y=1.10 and the existing grille at x=-.44.
  s.box([-.33,1.1,-.627],[.193,1.151,-.171],soot,{bevel:.014});
  s.box([-.316,1.151,-.611],[.176,1.187,-.18],paper);
  s.box([-.083,1.188,-.61],[-.071,1.194,-.18],red);
  for(let n=0;n<9;n++) {
    const z=-.217-n*.043;
    s.box([-.29,1.187,z],[-.099,1.19,z+.003],blue);
    s.box([-.052,1.187,z],[.152,1.19,z+.003],blue);
    if(n%3===1)s.box([.096,1.19,z-.036],[.126,1.193,z-.007],red);
  }
  s.tube([[.171,1.202,-.399],[-.151,1.202,-.57]],.008,soot,6);
  for(let i=0;i<8;i++) s.at([.142-i*.046,1.104+i*.003,.33+.01*Math.cos(i)],i*13-38,()=>{
    s.box([-.038,-.002,-.083],[.038,.002,.083],i%3?paper:red);
    s.box([-.023,.002,.017],[.027,.003,.049],ink);
    s.box([-.029,.002,.05],[.024,.003,.056],braid);
  });
  // The small open-ended drawer is on the seller's side. The same
  // numbers continue around both cheeks of the brass hatch.
  lacquer(s,[.496,.82,-.647],[.55,1.027,.653]);
  for(const z of [-.42,0,.42]) {
    s.box([.548,.844,z-.18],[.558,1.007,z+.18],soot);
    s.tube([[.561,.932,z-.062],[.593,.922,z-.054],[.593,.922,z+.054],[.561,.932,z+.062]],.009,BRASS,6);
  }
  s.tube([[-.37,1.102,.617],[-.37,1.208,.617]],.049,red,10);
  s.tube([[-.37,1.209,.617],[-.369,1.236,.617]],.052,BRASS,10);
}

export function theatre(street:Scenery) {
  const there = () => !fallen() && !leaving(street.o.visit.quests);
  street.add(card.id,stops.hall,ledger,{face,range:22,change:there}).name='Audience / sold chits';
  const here = terrace(9.5,.75);
  street.add(card.id,here,s=>s.at([-9.5,0,-.75],0,()=>frames(s)),{face,change:there}).name='Audience / wings';
  for (const [i,[u,q,h]] of wings.entries()) {
    const anchor = terrace(u,q+.105,h);
    street.add(card.id,anchor,shutter,{face,change(g,t) {
      if(!there())return false;
      const record=street.life.read(AUDIENCE), step=record?.step;
      const opening = i===0 ? step==='rib' : step==='shade';
      const wide = !!record && (i===0 ? step!=='rib' : step==='house'||step==='waiter');
      const hand = opening ? street.hand(AUDIENCE) : undefined;
      const spread = hand ? i ? hand.fraction : 1-Math.abs(hand.tick-1)*.5 :
        wide ? 1 : .13+.05*Math.sin(t*.76+i);
      g.scale.x=1-.86*spread;
      const slide=(1-g.scale.x)*.324*(i?1:-1);
      g.position.x=anchor.x+slide*Math.cos(yaw);
      g.position.z=anchor.z-slide*Math.sin(yaw);
      return true;
    }}).name='Audience / half '+i;
  }
  street.add(card.id,terrace(11.88,1.373,2.31),s=>{
    s.tube([[-.75,.306,-.63],[.49,.306,-.63],[.49,.306,-1.374]],.021,old,6);
    for(const k of [-1,0,1]) {
      const x=k*.416;
      s.tube([[x,.306,-.63],[x,.306,.002]],.014,metal,5);
      s.tube([[x,.306,.002],[x,.173,.003]],.008,braid,5);
      s.at([x,0,0],0,()=>lid(s,0,0,.004));
    }
  },{face,change:()=>there() && street.life.read(AUDIENCE)?.choice==='lids'}).name='Audience / upstairs';
}

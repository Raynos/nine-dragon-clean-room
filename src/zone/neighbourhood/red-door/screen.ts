import { card } from '../../../districts/station-road-north/card';
import type { Shape } from '../../../look/parts/shape';
import { BRASS } from '../../../look/things/make';
import type { Scenery } from '../scenery';
import { AUDIENCE } from './audience';
import { fallen, family, quiet } from './conditions';
import { station } from './stops';
import { board, braid, hinge, ink, lacquer, leaf, lid, light, old, oval, paper, puppet, red, soot, umbrella } from './woodwork';

export function rack(s:Shape) {
  for(const x of [-.79,.79]) {
    s.box([x-.023,.69,.048],[x+.023,1.988,.096],old);
    // The real rail starts .10 below the higher paving. Both turns of
    // cord go behind its 1.15 m top bar and over the batten.
    for(const y of [.985,1.013]) s.tube([
      [x-.03,y,.11],[x-.027,y,-.064],[x-.02,1.083,-.064],
      [x+.043,1.083,.11],[x+.043,y,.11],[x-.03,y,.11],
    ],.009,braid,5);
    s.tube([[x,1.03,.115],[x+.052,.946,.135],[x+.04,.875,.123]],.008,braid,5);
  }
  for(const y of [1.125,1.928]) lacquer(s,[-.928,y-.024,.071],[.928,y+.024,.135]);
  for(const x of [-.886,-.295,.295,.886]) {
    s.tube([[x,1.09,.157],[x,1.968,.157]],.014,BRASS,7);
    for(const y of [1.125,1.928])s.box([x-.021,y-.033,.13],[x+.021,y+.032,.17],BRASS);
  }
}

export function polished(s:Shape) {
  for(const k of [-1,0,1]) {
    const x=.59*k;
    s.tube([[x-.095,1.927,.144],[x,1.717,.152],[x+.096,1.927,.144]],.011,braid,6);
    lid(s,x,1.527,.178);
    // A single face takes three lids. The third still carries a dry drip.
    if(k) {
      oval(s,x,1.59,.2,.076,.028,ink);
      oval(s,x-k*.018,1.594,.202,.016,.018,paper);
      s.tube([[x-.07,1.634,.211],[x,1.655,.212],[x+.08,1.642,.211]],.007,ink,5);
      s.tube([[x-.065,1.438,.209],[x,1.397,.211],[x+.073,1.432,.209]],.009,red,6);
    } else {
      s.tube([[0,1.632,.206],[-.035,1.56,.242],[.043,1.56,.241]],.01,ink,6);
      oval(s,.032,1.42,.205,.083,.032,red);
    }
  }
}
export function cutout(s:Shape,n:number) {
  board(s,.568,.765,light);
  if(n===2) umbrella(s,0,.059);
  else puppet(s,n===0?-.039:.045,.012,.055,n);
  for(const y of [-.26,.27])hinge(s,-.279,y,.043);
  for(const side of [-1,1])s.box([side*.228-.006,-.31,-.052],[side*.228+.006,.31,-.034],leaf);
}
export function paperLink(s:Shape,n:number) {
  for(let i=0;i<n;i++) {
    const x=(i-(n-1)/2)*.208;
    s.tube([[x-.025,1.123,.14],[x,1.015,.14],[x+.025,1.123,.14]],.005,braid,5);
    s.box([x-.045,.933,.141],[x+.045,1.036,.156],paper);
    s.box([x-.032,.949,.157],[x+.029,.966,.159],red);
    for (let j=0;j<=i;j++) s.box([x-.027+j*.013,.98,.158],[x-.022+j*.013,1.01,.16],ink);
  }
}
export function receiving(street:Scenery) {
  const { at, face } = station;
  const order = () => street.life.read(AUDIENCE);
  const wantsLids = () => order()?.choice === 'lids';
  const story = () => street.o.visit.quests;
  const add = (draw:(s:Shape)=>void, tag:string, test:()=>boolean=()=>true) => {
    street.add(card.id,at,draw,{face, change:()=>fallen() && test()}).name='Audience / '+tag;
  };
  add(rack,'two knots');
  add(polished,'bright row',wantsLids);
  let seen: ReturnType<typeof family> | null = null;
  const home = () => {
    if (seen === null) seen = family(street.o.visit.streets);
    return seen;
  };
  for(const n of [1,4])add(s=>paperLink(s,n),'family '+n,()=>!!order()?.choice && home()===(n===1?'one':'four'));
  add(s=>{
    s.tube([[-.85,1.993,.17],[-.91,1.82,.221],[-.824,1.769,.222],[-.904,1.541,.224]],.027,soot,5);
  },'silence',()=>quiet(story()));
  for(const n of [0,1,2]) {
    const x=(n-1)*.59-.283, a=face*Math.PI/180;
    const here = { x:at.x+x*Math.cos(a)+.162*Math.sin(a), y:at.y+1.526, z:at.z-x*Math.sin(a)+.162*Math.cos(a) };
    street.add(card.id,here,s=>s.at([.283,0,0],0,()=>cutout(s,n)),{face,change(g,time){
      if(!fallen()||wantsLids()) return false;
      const record=order(), t=record?.result?'house':record?.step, hand=street.hand(AUDIENCE);
      const free = !t || n===1&&t==='rib' || n===2&&(t==='rib'||t==='shade');
      const moving = hand && (n===1&&t==='rib'||n===2&&t==='shade');
      const fan = n===1 ? Math.abs((hand?.tick ?? 3)-1)/2 : 1-(hand?.fraction ?? 0);
      g.rotation.y=a-(moving ? .65*fan : free ? .35+.053*Math.sin(time*1.9+n) : 0);
      return true;
    }}).name='Audience / leaf '+n;
  }
}

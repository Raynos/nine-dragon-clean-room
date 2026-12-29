import type { WorkSound } from '../../../audio/work-sounds';
import { card } from '../../../districts/red-door/card';
import type { Shape } from '../../../look/parts/shape';
import { inLane, LANE_TURN } from '../../../look/street/where';
import { BRASS } from '../../../look/things/make';
import { weather } from '../../city/now';
import type { Scenery } from '../scenery';
import { quiet } from './conditions';
import { p } from './stops';
import { board, braid, hinge, ink, lacquer, leaf, lid, light, metal, old, oval, paper, red, soot, tin } from './woodwork';

const cues: readonly WorkSound[] = ['bowCheck','bowls','tinRain'];
const axes = [[5.28,1.726],[6.96,1.985],[8.47,1.954]] as const;
export const doors = axes.map(([u,h])=>p(...inLane(u,.086,h)));
export const beats = 36;
const clamp = (t:number) => Math.max(0,Math.min(1,t));

// Each of the three kitchen wickets opens for one answer. When the rain
// is real it keeps the tin awake for longer. No closure can queue up a cue.
export function answer(time:number,hour:number,i:number,wet:boolean) {
  const duty = i===1 ? hour>=5&&hour<23 : i===2&&wet || hour>=14&&hour<22;
  const t=(time+beats-12*i)%beats;
  const open = duty ? clamp(Math.min(t, (wet&&i===2?11:8)-t)*1.45) : 0;
  const action = open===1 && t>=1.24 && t<2.6;
  return { open, action, order:Math.floor(time/beats), step:t-1.24 };
}
function box(s: Shape, i:number) {
  board(s,.76,.727,light);
  for(const y of [-.24,.247])hinge(s,-.344,y,.086);
  for(const side of [-1,1]) {
    s.box([side*.373-.024,-.368,-.092],[side*.373+.026,.367,.044],old);
    s.tube([[side*.371,.32,.04],[side*.371,.47,.207],[side*.371,.47,.222]],.013,metal,5);
  }
  s.box([-.44,.47,-.096],[.44,.496,.232],tin);
  for(let n=0;n<9;n++){
    const x=-.42+.096*n;
    s.tube([[x,.51,-.083],[x,.495,.217]],.016,metal,5);
  }
  lacquer(s,[-.414,-.396,-.079],[.415,-.358,.206]);
  if(i===0) {
    s.tube([[-.072,-.271,.071],[.027,.307,.071],[.066,.33,.071]],.015,soot,6);
    s.tube([[-.058,-.196,.045],[-.058,-.196,.076]],.094,ink,6,true);
    oval(s,-.058,-.196,.078,.07,.07,old,10);
    for(const y of [.163,.223]) s.tube([[-.074,y,.072],[.063,y,.072]],.011,BRASS,5);
    for(const x of [-.01,.01])s.tube([[-.058+x,-.197,.085],[.029+x,.276,.082]],.002,paper,4);
  } else if(i===1) {
    for(let k=0;k<5;k++) {
      const y=-.337+.052*k;
      s.box([-.173,y,.055],[.173,y+.032,.133],k%2?leaf:ink);
      s.box([-.197,y+.03,.05],[.197,y+.047,.145],paper);
    }
    oval(s,.154,.107,.048,.085,.094,red);
  } else {
    lid(s,0,-.104,.079);
    s.tube([[0,.31,.055],[0,.085,.08]],.006,braid,4);
  }
}
function motion(s:Shape,i:number) {
  if(i===0) {
    s.tube([[-.217,-.064,.09],[.012,-.038,.077],[.216,.014,.089]],.01,old,6);
    s.tube([[-.208,-.054,.091],[.212,.027,.089]],.004,ink,4);
  } else if(i===1) {
    s.box([-.19,-.057,.044],[.19,-.022,.132],leaf);
    s.box([-.202,-.021,.04],[.202,.006,.136],paper);
  } else {
    for(let k=0;k<5;k++) {
      const x=-.159+.074*k;
      s.tube([[x,.29-k*.025,.129],[x,.25-k*.025,.129]],.006,light,4);
    }
  }
}

export function windows(street:Scenery) {
  const o=street.o, face=LANE_TURN, rad=face*Math.PI/180;
  const muted=() => quiet(o.visit.quests);
  for (const [i,at] of doors.entries()) {
    const key=cues[i];
    let played=-1;
    const wet = () => (weather()?.now ?? 0)>.15;
    street.add(card.id,at,s=>box(s,i),{face,range:21}).name='Audience / case '+key;
    const [u,h]=axes[i], pivot=p(...inLane(u-.341,.25,h));
    street.add(card.id,pivot,s=>{
      for(let j=0;j<5;j++) {
        const x=j*.137;
        s.box([x,-.336,-.015],[x+.134,.336,.016],j%2?soot:old);
      }
      for(const y of [-.22,.22])s.box([0,y-.019,.017],[.678,y+.019,.037],red);
      s.tube([[.57,-.072,.036],[.57,-.062,.085],[.57,.05,.084],[.57,.061,.037]],.009,BRASS,5);
    },{face,range:21,change(g,time,hour) {
      const a=answer(time,hour,i,wet());
      g.rotation.y=rad-(muted()?0:a.open*1.07);
    }}).name='Audience / swinging '+key;
    street.add(card.id,at,s=>motion(s,i),{face,range:21,change(g,time,hour) {
      if(muted())return false;
      const a=answer(time,hour,i,wet());
      if(!a.open)return false;
      if(a.action&&played!==a.order) {
        played=a.order;
        if(o.calm&&!o.film&&o.near(at,13)) o.audio?.work(key,at,i===0?.59:.48);
      }
      const t=a.action?Math.min(1,a.step):0;
      const slide=i===0?.104*Math.sin(2*Math.PI*t):0;
      g.position.x=at.x+Math.cos(rad)*slide;
      g.position.z=at.z-Math.sin(rad)*slide;
      g.position.y=at.y+(i===1?.09*Math.abs(Math.sin(t*3*Math.PI)):i===2?-.146*((t*3)%1):0);
      return i!==2||a.action;
    }}).name='Audience / moving '+key;
  }
}

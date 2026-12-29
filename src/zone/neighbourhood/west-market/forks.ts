// A lane of worn boards at the actual ends of the steps. The flat brass
// marks show the next hand. A parked load lies across a pair of forks.
import type { Shape } from '../../../look/parts/shape';
import { BRASS, WOOD, can, plain } from '../../../look/things/make';
import { TO } from '../../../districts/rope-street/where';
import type { Scenery } from '../scenery';
import { handsOf } from './carry';
import { goods, objects, pole, POLE, TOWEL } from './jobs';
import { latch, origin, steps } from './landings';
import { blue, coal, dark, ink, pale, red, rice } from './reed';
import { turns } from './stops';

const old = plain([.092,.073,.054], { wet:.9 });
const landings = turns.filter((_,i) => !i || i%2);
export const slot = (index: number) => {
  const p = landings[index];
  // The broad landings have grates under their opened doors. Swing the
  // forks west, off the sill. The first turn also has a parcel stack.
  const a=index%2?-1.167:0, b=index===0?.636:index%2?.158:-.834;
  return { x:p.x+.9965*a-.083*b,y:p.y-.05,z:p.z+.083*a+.9965*b };
};

export type Load = typeof objects[number];
export function board(s: Shape, what: Load): void {
  // The ends are always the same distance apart. It is the straps through
  // them that pay out when one carrier is a step below the other.
  const yoke = what==='yoke', half=what === 'shutter' ? .303 : .076;
  if (what==='shutter') {
    for (let i=0; i<5; i++) {
      const x = -.302+i*.122;
      s.box([x,-.093,-.476],[x+.119,-.039,.476], i%2 ? blue : WOOD,{bevel:.006});
    }
  } else {
    s.tube([[0,-.059,-.5],[0,-.038,0],[0,-.059,.5]],yoke ? .039 : .064,yoke?pale:dark,7);
  }
  for (const k of [-1,1]) {
    const z=.397*k;
    s.box([-half,-.042,z-.039],[half,.01,z+.039],what==='shutter'?dark:BRASS);
    if(yoke) {
      s.tube([[0,-.05,z],[0,-.213,z]],.011,iron,5);
      can(s,[0,-.351,z],.068,.143,coal,7);
      for(const y of [-.37,-.23]) can(s,[0,y,z],.079,.026,red,7);
    }
    s.tube([[-half,-.011,z],[0,.059,z],[half,-.011,z]],.016,red,6);
  }
}
const iron = plain([.142,.103,.096],{wet:.69});

export function forks(street: Scenery) {
  street.add('rope-street',origin,s=>{
    steps(s);
    for(const i of landings.keys()) {
      const p=slot(i);
      s.at([p.x-origin.x,p.y-origin.y,p.z-origin.z],TO.north,()=>{
        for(const u of [-.33,.33]){
          s.box([u-.139,.001,-.504],[u+.139,.022,.521],old);
          s.box([u-.08,.019,-.265],[u+.08,.027,.254],dark);
        }
        for(let k=0;k<=i;k++){
          const z=-.314+k*.106;
          s.box([-.084,.008,z],[.08,.028,z+.045],k===i?rice:BRASS);
        }
      });
    }
  },{range:32}).name='market/six-turns';
  latch(street);
  const current=()=>{
    const task=street.life.read(POLE);
    if (handsOf(street.o.visit)?.work.id===POLE || !task && street.life.read(TOWEL)?.result!=='won') return;
    if(task?.result && street.o.visit.city.clock.now < task.updated+pole.again!)return;
    const i = !task || task.result ? 0 : Number(task.step.replace(/^(go|lift)/,''));
    if (!landings[i]) return;
    return {slot:slot(i),what:goods((task?.occurrence??0)+(task?.result||!task?1:0))};
  };
  const anchor=turns[5];
  street.add('rope-street',anchor,s=>{
    for(const z of [-.394,.394]) {
      s.box([-.232,.009,z-.076],[.238,.072,z+.076],dark);
      for(const x of [-.125,.125])s.box([x-.037,.07,z-.035],[x+.037,.741,z+.035],WOOD);
      s.box([-.18,.601,z-.052],[.18,.674,z+.052],pale);
    }
  },{range:23,change(g){
    const group=current();
    if(!group)return false;
    g.position.copy(group.slot);
    g.rotation.y=TO.east*Math.PI/180;
  }}).name='market/forks';
  for(const what of objects)street.add('rope-street',anchor,s=>board(s,what),{range:23,change(g){
    const group=current();
    if(what!==group?.what)return false;
    g.position.copy(group.slot);g.position.y+=.763;
    g.rotation.y=TO.east*Math.PI/180;
  }}).name='market/resting-'+what;
}

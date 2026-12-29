import { Quaternion, Vector3 } from 'three/webgpu';
import { at, STANDS, type Stand } from '../../../districts/kitchen-line/where';
import { BRASS, DARK, INOX, STEEL, WOOD, cloth } from '../../../look/things/make';
import type { Scenery } from '../scenery';
import { turn } from '../work';
import { LIDS, meals, windows } from './jobs';
import { lid } from './pier';
import { site } from './places';
import { EMPTY } from './supper';
import { cord, hot, jade, punch, red } from './ware';

function point(s:Stand, a:number, out:number, h:number) {
  const [x,y,z]=at(s,a,out,h);
  return {x,y,z};
}

// The washer works off the short end. Hang them by their handles facing
// north, so he can pick one off without reaching over the noodle stove.
const pins = [[1.59,.218],[1.585,.668],[1.186,.427]] as const;
const hanging = new Quaternion().setFromAxisAngle(new Vector3(0,0,1),-Math.PI/2)
  .multiply(new Quaternion().setFromAxisAngle(new Vector3(0,1,0),Math.PI/2));
const wash = STANDS[2]!, base = point(wash,0,0,0);
const yard = STANDS[3]!;
export function slide(value:number) {
  // The pair of runners sit in the .757 m between steamer and stove.
  return point(yard,-.176,.184+.59*Math.min(1,Math.abs(value-2)/2),1.13);
}

export function washer(street:Scenery) {
  const { life } = street, rack = {face:wash.turn,range:16};
  let mark = -1;
  street.add(site,base,s=>{
    for (const z of [.055,.858]) {
      s.box([1.264,.737,z-.036],[1.318,1.83,z+.036],WOOD);
      s.box([1.238,.742,z-.042],[1.35,.801,z+.042],STEEL);
      s.tube([[1.259,1.195,z],[1.263,1.109,z],[1.207,1.033,z]],.012,BRASS,5);
    }
    for(const y of [1.175,1.58,1.817]) s.box([1.264,y-.029,.016],[1.319,y+.029,.906],WOOD);
    for(const [h,z] of pins) {
      // Come over the steel rim first, then down between handle and lid.
      const top=h>1.4 ? 1.817 : 1.401;
      s.tube([[1.29,top,z],[1.417,top,z],[1.431,top-.028,z],[1.431,h-.034,z],
        [1.448,h-.039,z],[1.478,h-.032,z],[1.481,h-.009,z]],.009,INOX,6,true);
      s.tube([[1.315,top,z],[1.333,top,z]],.024,BRASS,7,true);
    }
    s.box([1.267,1.195,.401],[1.313,1.554,.454],WOOD);
    cloth(s,(u,v)=>[1.289+.062*Math.cos(v*3.15),1.836+.024*Math.sin(v*3.15)-.233*(Math.abs(v-.5)*2)**2+.011*Math.cos(19*u),.628+.233*u],6,9,jade);
    s.tube([[1.253,1.796,.726],[1.301,1.883,.733],[1.359,1.8,.744],[1.306,1.749,.74],[1.253,1.796,.726]],.01,cord,5);
  },{...rack,change(_g,t) {
    const ticket=turn(life,windows,t);
    mark=ticket?.step==='ticket' ? (ticket.occurrence-1)%meals.length : -1;
  }}).name='kitchen/wet hooks';
  street.add(site,base,s=>{
    pins.forEach(([h,z],i)=>s.at([1.353,h-.049,z],0,()=>lid(s,i),hanging));
  },{...rack,change:()=>life.read(EMPTY)?.result==='won' && !life.read(LIDS)}).name='kitchen/three lids';
  // Shun clips the current ticket to the bottom hook. The job owns the
  // interval, so an outstanding receipt cannot silently change the dish.
  for(const i of meals.keys()) street.add(site,base,s=>{
    s.at([1.4,1.028,.427],-90,()=>punch(s,[0,0,0],i));
    s.tube([[1.398,1.116,.427],[1.432,1.151,.427],[1.477,1.139,.427],[1.416,1.104,.427]],.009,red,5);
  },{...rack,change:()=>mark===i}).name='kitchen/washer mark '+i;

  const reach={face:yard.turn,range:14};
  street.add(site,point(yard,-.176,0,.74),s=>{
    for(const x of [-.132,.132]) {
      for(const z of [.034,.898]) s.box([x-.018,0,z-.017],[x+.018,.297,z+.017],WOOD);
      s.box([x-.024,.294,.01],[x+.024,.309,.938],STEEL);
      s.box([x-.016,.309,.018],[x+.016,.312,.928],BRASS);
    }
    s.tube([[-.16,.296,.927],[-.012,.296,.941],[.16,.296,.927]],.012,DARK,6);
  },reach).name='kitchen/yard runners';
  street.add(site,slide(0),s=>{
    s.box([-.161,-.078,-.139],[.161,-.063,.139],WOOD);
    for(const x of [-.15,.15]) s.box([x-.009,-.064,-.139],[x+.009,-.043,.139],BRASS);
    hot(s);
  },{...reach,change(g) {
    const work=life.read(EMPTY);
    if(work?.step!=='window' || work.result) return false;
    const p=slide(street.hand(EMPTY)?.value ?? 0);
    g.position.set(p.x,p.y,p.z);
  }}).name='kitchen/covered pass';
}

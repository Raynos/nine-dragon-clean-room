import { FOOT } from '../../../districts/kitchen-line/card';
import { TABLES } from '../../../districts/kitchen-line/where';
import { card as bridge } from '../../../districts/meal-rail/card';
import { BARE, BRASS, DARK, STEEL, WOOD, can, cloth, worn } from '../../../look/things/make';
import type { Scenery } from '../scenery';
import { site } from './places';
import { EMPTY } from './supper';
import { cord, hot, jade, red, returned, white } from './ware';

export function relay(street: Scenery) {
  const shelf={x:65.70,y:211.943,z:-3};
  const comes=()=>street.life.read(EMPTY)?.choice==='relay';
  street.add(bridge.id,shelf,s=>{
    returned(s,[0,0,0],4);
    s.tube([[-.102,.002,-.01],[-.054,.227,-.01],[.054,.227,-.01],[.102,.002,-.01]],.007,cord,6);
  },{range:14,change:comes}).name='kitchen/211 m return';
  street.add(bridge.id,shelf,s=>{
    cloth(s,(u,v)=>[(u-.5)*.234,.242-.039*Math.cos(u*6)-Math.abs(.5-v)*.042,(v-.5)*.235],5,5,white);
  },{range:14,change:(_g,_t,h)=>comes() && (h<5||h>=21)}).name='kitchen/night cloth';
}

export const porterTime=(h:number)=>h>=21 || h<4;
// Between stools, never across the sitter opposite the clamped leaf.
const [tx,tz] = TABLES[2], face = -58;
const along = (by:number) => ({x:tx+by*Math.cos(face*Math.PI/180),y:FOOT+.02,z:tz-by*Math.sin(face*Math.PI/180)});
export const nightSeat = along(1.11);
export function lastTable(street: Scenery) {
  const [x,z]=TABLES[2], at={x,y:FOOT,z}, choice=()=>street.life.read(EMPTY)?.choice;
  street.add(site,at,s=>{
    // The old stool still slides under this leaf. The hinges sit on
    // the edge of the .90 m round top, either side of the extra place.
    for (const k of [-1,1]) {
      const edge=.17*k;
      s.tube([[.376,.765,edge-.05],[.376,.765,edge+.05]],.027,BRASS,7,true);
      s.tube([[.115,.28,edge],[.386,.738,edge]],.023,STEEL,6);
      s.tube([[.358,.704,edge],[.428,.705,edge],[.432,.623,edge],[.382,.621,edge]],.011,DARK,5);
    }
  },{face,range:22}).name='kitchen/hinge';
  street.add(site,{...along(.382),y:FOOT+.783},s=>{
    for(const side of [-1,1]) worn(s,[.005,-.034,side<0?-.28:.005],[.379,.02,side<0?-.005:.28],WOOD,BARE,.01);
    for(const d of [-.17,.17]) s.box([.016,-.044,d-.017],[.279,-.029,d+.017],STEEL);
  },{face,range:21,change(g){g.rotation.z=choice()==='table'?0:-Math.PI/2;}}).name='kitchen/folding leaf';
  street.add(site,at,s=>{
    s.at([.559,.866,.054],0,()=>hot(s));
    for(const d of [-.029,.006])s.tube([[.45,.814,d-.117],[.692,.815,d-.137]],.009,BARE,5);
    can(s,[.626,.805,.189],.041,.085,jade,10,white);
  },{face,range:16,change:()=>choice()==='table'}).name='kitchen/night supper';
  street.add(site,nightSeat,s=>{
    for(const i of [-1,1]) for(const k of [-1,1]) {
      s.tube([[i*.163,-.02,k*.142],[i*.124,.331,k*.11]],.026,WOOD,6);
    }
    worn(s,[-.187,.318,-.168],[.187,.373,.168],red,BARE,.012);
  },{face,range:17,change:(_g,_t,h)=>choice()==='table' && porterTime(h)}).name='kitchen/extra stool';
  street.add(site,at,s=>{
    returned(s,[.216,.8,.052],4);
    s.tube([[.106,.801,.052],[.169,1.039,.052],[.274,1.039,.052],[.321,.801,.052]],.008,red,5);
  },{range:16,change:()=>choice()==='relay'}).name='kitchen/outbound';
  street.add(site,at,s=>{
    // His apron goes over the far stool once he clocks off. The straps
    // trail below the seat, with a broken stripe of flour on the pocket.
    const a=x+2.1;
    s.at([Math.cos(a)*.8,.426,Math.sin(a)*.8],90-180*a/Math.PI,()=>{
      cloth(s,(u,v)=>[(u-.5)*.338,.021+Math.sin(u*25)*.009-.286*Math.max(0,2*v-1),-.168+.39*Math.min(.98,2*v)],10,6,jade);
      s.box([-.092,-.185,.213],[.087,-.073,.224],red);
      s.tube([[-.09,-.085,.228],[-.064,-.1,.23],[.026,-.097,.23]],.004,white,4);
      s.tube([[-.16,.014,-.163],[-.21,-.088,-.188],[.092,-.188,-.156],[.15,.013,-.158]],.009,cord,5);
    });
  },{range:16,change:(_g,_t,h)=>choice()==='table' && porterTime(h)}).name='kitchen/apron';
}

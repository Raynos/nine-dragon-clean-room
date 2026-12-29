// Three hand-tied lengths. One on the hoist’s north upright, a second on
// the counter, and the last tied to the stop just outside the repair room.
import type { Shape } from '../../../look/parts/shape';
import { BRASS, WOOD, plain, wire } from '../../../look/things/make';
import { HOIST, east } from '../../../districts/west-market/where';
import type { Scenery } from '../scenery';
import { band, dark, dyed, ink, pale, red, rice } from './reed';
import { road, stops } from './stops';
import { SHOE } from './shoe';

const market='west-market';
const sole=plain([.041,.025,.022],{wet:.27});
function shoe(s:Shape,x:number,y:number,z:number){
  s.box([x-.063,y,z-.149],[x+.066,y+.031,z+.148],sole,{bevel:.012});
  s.box([x-.064,y+.028,z-.01],[x+.066,y+.102,z+.142],ink,{bevel:.025});
  s.tube([[x-.052,y+.026,z-.017],[x-.043,y+.083,z-.121],[x+.051,y+.081,z-.12],[x+.054,y+.028,z-.013]],.012,dark,5);
  for(let i=0;i<4;i++)s.box([x-.058,y+.093,z+.012+i*.029],[x+.057,y+.104,z+.021+i*.029],i===3?red:rice);
}
export function shoes(street:Scenery){
  street.add(market,road(HOIST.s+1.7,HOIST.q+1.7,-.05),s=>{
    band(s,[0,1.343,0],.102);
    wire(s,[.071,1.409,0],[.466,1.449,.03],.071,.012,dyed);
    s.box([.306,1.203,.025],[.458,1.452,.044],rice);
    s.box([.328,1.246,.042],[.439,1.327,.052],red);
  },{face:east(HOIST.s)}).name='market/first-binding';
  street.add(market,road(75.4,-6.9,-.05),s=>{
    s.tube([[.47,.954,0],[.47,1.641,0]],.05,dark,6);
    band(s,[.47,1.25,0],.052);
    wire(s,[.47,1.56,0],[.67,1.11,.112],.092,.011,red);
    s.box([.139,1.113,-.067],[.599,1.169,.158],pale);
  },{face:east(75.4)}).name='market/second-binding';
  street.add(market,road(75.952,-9.45,9.55),s=>{
    s.box([-.124,0,-.127],[.126,.072,.128],ink);
    s.tube([[0,0,0],[0,.891,0]],.063,WOOD,7);
    band(s,[0,.641,0],.067);
    // A balance on the back. A passer-by can line it up with the last
    // house from the roof edge, or see it coming down from the hatch.
    s.box([-.208,.331,-.067],[.214,.603,-.046],dyed);
    s.tube([[-.163,.561,-.069],[.176,.561,-.069]],.014,ink,4);
    for(const x of [-.12,.12])
      s.tube([[x-.027,.411,-.069],[x,.553,-.069],[x+.027,.411,-.069],[x-.027,.411,-.069]],.012,ink,4);
  },{face:east(75.4)}).name='market/third-binding';

  const seat=road(87.49,-13.65,16.55),face=east(87.5);
  street.add(market,seat,s=>{
    for(const x of [-1.018,.281])for(const z of [-.196,.197]){
      s.box([x-.039,.001,z-.043],[x+.039,.426,z+.041],dark);
      s.box([x-.046,.011,z-.045],[x+.048,.061,z+.045],BRASS);
    }
    for(const z of [-.188,0,.188])
      s.box([-1.192,.405,z-.091],[.4,.485,z+.091],WOOD,{bevel:.011});
    s.tube([[-1.089,.071,.17],[.29,.38,.169]],.029,red,5);
    shoe(s,-1.204,.003,.246);
    // An old oilcloth flap under the spare seat, dark right under the lap.
    s.box([-.31,.474,-.234],[.179,.499,.209],ink);
    for(let i=0;i<5;i++)s.box([i*.049-.139,.496,.116],[i*.049-.112,.503,.138],rice);
  },{face}).name='market/shoe-seat';
  street.add(market,road(88.79,-11.98,16.55),s=>{
    for (const k of [-.39,.39]){
      s.box([k-.041,.063,-.081],[k+.041,.967,.081],WOOD);
      s.box([k-.069,k > 0 ? .003 : .039,-.106],[k+.069,.129,.101],dark);
      s.tube([[k,.701,-.131],[k,.609,.05],[k,.83,.128]],.033,BRASS,6);
    }
    s.tube([[-.896,.663,.036],[.788,.669,.036]],.041,pale,7);
    s.box([-.464,.381,-.021],[.465,.483,.023],dark);
  },{face:east(88.79)}).name='market/empty-rack';
  const split=road(88.401,-11.938,16.55);
  const waiting={...stops.shoe,y:stops.shoe.y-.05};
  const spare=street.add(market,stops.shoe,s=>shoe(s,0,0,0),{change(g){
    const record=street.life.read(SHOE);
    if(record?.step==='rack'&&!record.result)return false;
    const fixed=record?.step==='seat'||!!record?.result;
    g.position.copy(fixed?split:waiting);
    g.rotation.y=(fixed?east(88.79):east(83.33))*Math.PI/180;
  }});
  spare.name='market/spare-shoe';
}

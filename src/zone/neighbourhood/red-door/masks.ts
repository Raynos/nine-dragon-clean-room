import { card as yard } from '../../../districts/mask-yard/card';
import { card as low } from '../../../districts/painters-yard/card';
import { stage, STAGE } from '../../../districts/painters-yard/where';
import type { Shape } from '../../../look/parts/shape';
import { BRASS } from '../../../look/things/make';
import { street as publicStreet } from '../../people';
import { unlit } from '../../public/away';
import type { Scenery } from '../scenery';
import { fallen } from './conditions';
import { cast, FIT, handLamp } from './jobs';
import { p } from './stops';
import { blue, board, braid, hoop, ink, lacquer, leaf, light, metal, old, oval, paper, red, soot, tin } from './woodwork';

const easel = p(137.25,192.05,1.8), facing=-90;
export function mask(s:Shape,i:number,shade=false) {
  const accent=shade?ink:[blue,red,leaf][i], field=shade?ink:paper;
  oval(s,0,0,0,.142,.158,field);
  if(i===0)s.quad([-.042,-.235,0],[.052,-.235,0],[.119,-.081,0],[-.11,-.083,0],accent);
  if(i===1)oval(s,0,.104,.002,.179,.118,accent);
  for(const k of [-1,1]) {
    if(i===2) oval(s,.133*k,-.034,.003,.078,.082,accent);
    if(shade)continue;
    oval(s,.063*k,.03,.006,.064,.047,ink);
    oval(s,.063*k,.03,.008,.04,.023,paper);
    oval(s,.062*k,.03,.01,.017,.02,ink);
    s.tube([[.011*k,.077,.013],[.09*k,.12,.013],[.136*k,.093,.015]],.014,accent,5);
    s.tube([[.11*k,-.015,.016],[.102*k,-.056,.016],[.073*k,-.066,.016]],.012,accent,5);
    oval(s,.071*k,.105,.03,.012,.011,light,8);
  }
  if(shade)return;
  s.tube([[0,.031,.015],[0,-.026,.049],[-.021,-.037,.031]],.013,braid,5);
  oval(s,0,-.102,.018,.053,.022,red);
  oval(s,0,-.095,.02,.031,.006,ink);
}
// The two eyes need to clear the conical hat even from a hand's
// length off the bench. The brush still reaches its low brass grip.
const lift=.91;
function stand(s:Shape) {
  // Two shallow baskets are already on either side of the centre pin.
  // Legs go down the gap and a tie wraps the pair.
  for(const z of [-.164,.128])s.box([-.038,0,z-.028],[.038,.536,z+.028],old);
  for(const k of [-1,1]) {
    s.tube([[k*.568,.449,-.165],[k*.552,.305,.15],[k*.322,.164,.208],[0,.23,.13]],.014,braid,5);
    s.box([.547*k-.022,.483,-.16],[.547*k+.022,1.652+lift,-.114],soot);
    s.tube([[k*.551,.515,.123],[k*.551,1.024,-.144]],.019,metal,6);
    s.tube([[k*.551,1.466,-.143],[k*.551,1.466,-.061]],.039,BRASS,6,true);
  }
  lacquer(s,[-.582,.436,-.201],[.582,.501,.189]);
  s.at([0,1.17+lift,-.125],0,()=>board(s,1.064,.93,paper));
  s.tube([[-.229,.505,.088],[-.229,1.214+lift,.088]],.025,metal,7);
  s.tube([[-.286,1.193+lift,.087],[-.17,1.193+lift,.087]],.026,old,6);
  s.tube([[.105,.496,.151],[.105,.851+lift,.151]],.019,metal,6);
  s.tube([[.04,.855+lift,.153],[.175,.855+lift,.153]],.021,BRASS,6);
  s.tube([[.105,.921,.151],[.105,1.17,.151]],.034,BRASS,7,true);
  for(let k=0;k<3;k++) {
    const x=.052+k*.128;
    s.tube([[x,.51,.073],[x,.61,.073]],.053,tin,9,true);
    s.tube([[x,.605,.073],[x,.612,.073]],.043,[red,leaf,ink][k],9,true);
  }
}
export function lamp(s:Shape) {
  lacquer(s,[.32,.502,.027],[.514,.553,.175]);
  s.box([.35,.555,.058],[.481,.724,.154],light,{bevel:.012});
  s.box([.33,.725,.043],[.5,.746,.169],metal,{bevel:.009});
  s.tube([[.337,.737,.084],[.324,.821,.084],[.412,.85,.084],[.512,.813,.084],[.495,.727,.084]],.009,BRASS,5);
  for (const x of [.346,.477])s.tube([[x,.536,.153],[x,.73,.153]],.007,old,5);
}
export function bench(street:Scenery) {
  // Once a mask moves onto the drying string the next blank and its
  // source of light should agree, even before someone accepts the job.
  const rehearsal=()=>{
    const record=street.life.read(FIT);
    return (record?.occurrence??1)+(record?.result?1:0);
  };
  const role=()=>cast(rehearsal());
  const cut=()=>handLamp(rehearsal(),publicStreet.event==='power'||unlit(street.o.visit,yard.id));
  const add=(draw:(s:Shape)=>void,tag:string,when:()=>boolean=()=>true)=>{
    street.add(yard.id,easel,draw,{face:facing,range:20,change:when}).name='Audience / '+tag;
  };
  add(stand,'workbench');
  add(lamp,'hand lamp',cut);
  add(s=>s.at([0,lift,0],0,()=>{
    s.tube([[-.56,1.572,-.139],[-.531,1.725,.088],[-.424,1.735,.088]],.011,metal,5);
    s.tube([[-.424,1.741,.088],[-.424,1.667,.088]],.059,light,9,true);
  }),'wall lamp',()=>!cut());
  const fan=(time:number)=>.038*Math.sin(time*1.43);
  const axis=p(easel.x-.111,easel.y+1.19+lift,easel.z-.229);
  for(let i=0;i<3;i++) {
    street.add(yard.id,easel,s=>s.at([.232,1.179+lift,-.074],0,()=>mask(s,i,true)),{
      face:facing,range:20,change(g,time){
        if(role()!==i)return false;
        g.position.y=easel.y+(cut()?.042:-.027);
        g.position.z=easel.z+fan(time)*(cut()?-1:1);
        return true;
      },
    }).name='Audience / shadow '+i;
    street.add(yard.id,axis,s=>mask(s,i),{face:facing,range:20,change(g,time){
      if(role()!==i)return false;
      g.position.z=axis.z+fan(time);
      return true;
    }}).name='Audience / fitting '+i;
  }
  street.add(yard.id,axis,s=>{
    for(const k of [-1,1])hoop(s,.063*k,.03,.042,.043,.006,BRASS);
    s.box([-.19,.032,.039],[.193,.041,.044],braid);
  },{face:facing,range:15,change(g,time) {
    const hand=street.hand(FIT);
    if(!hand||street.life.read(FIT)?.step!=='fit')return false;
    g.position.z=axis.z+fan(time);
    g.position.y=axis.y+(hand.tick-hand.tool.aim)*.041;
  }}).name='Audience / eye band';
  street.add(yard.id,axis,s=>{
    s.tube([[.071,.017,.032],[.142,-.065,.046]],.007,red,5);
    s.tube([[.11,-.027,.041],[.31,-.236,.05]],.011,old,6);
    s.tube([[.121,-.039,.04],[.161,-.086,.046]],.013,tin,6);
    s.tube([[.302,-.231,.049],[.334,-.331,.042]],.017,metal,5);
  },{face:facing,range:15,change(g,time){
    g.position.z=axis.z+fan(time);
  }}).name='Audience / eye brush';
  dry(street);
}

function dry(street:Scenery) {
  const cart=p(134.2,192.05,13.2);
  street.add(yard.id,cart,s=>{
    for (const x of [-.5,.5])s.tube([[x,.52,.09],[x,1.356,.09],[x,1.357,-.19],[x,.56,-.19]],.021,metal,5);
    lacquer(s,[-.62,1.285,-.188],[.626,1.388,.134]);
    s.tube([[-.486,1.361,.056],[-.486,1.99,.056],[.486,1.99,.056],[.486,1.36,.056]],.019,soot,6);
    s.tube([[-.489,1.931,.071],[0,1.872,.071],[.49,1.93,.071]],.009,braid,5);
  },{face:-80,change:()=>!fallen()}).name='Audience / dry case';
  const [x,z]=stage(-2.834,STAGE.deep-.04);
  for(const [district,at,face,lowDown] of [[yard.id,p(cart.x-.087,cart.y+1.672,cart.z+.015),-80,false],
    [low.id,p(x,65.83,z),STAGE.turn,true]] as const) {
    for(const [i,which] of ['boat','owl','crab'].entries())street.add(district,at,s=>{
      s.box([-.024,.12,-.027],[.024,.242,.02],braid);
      mask(s,i);
    },{face,range:22,change:()=>fallen()===lowDown&&street.life.read(FIT)?.choice===which}).name='Audience / dry '+which+(lowDown?' low':' high');
  }
}

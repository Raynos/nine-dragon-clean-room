import { card } from '../../../districts/painters-yard/card';
import { stage, STAGE, Y } from '../../../districts/painters-yard/where';
import type { Shape } from '../../../look/parts/shape';
import { BRASS } from '../../../look/things/make';
import type { Scenery } from '../scenery';
import { AUDIENCE } from './audience';
import { fallen, quiet } from './conditions';
import { LINES } from './jobs';
import { PROGRAMME } from './programme';
import { cutout, polished } from './screen';
import { p } from './stops';
import { paperSlip } from './wire';
import { blue, braid, hoop, ink, lacquer, leaf, metal, old, oval, paper, red, soot } from './woodwork';

const leafAt = p(96.8,64,23.36), sea = (s:number,q:number,y:number) => {
  const [x,z] = stage(s,q); return p(x,Y+y,z);
};
const trunk = p(94.85,64,26.36), canteen = p(92.8,64,13.252);

// Paint lost in strips at the rolled edge. The older performance was
// a ferry passing a pagoda. It takes both scraps to read that landscape.
function peeling(s:Shape,land:boolean) {
  const trim = land ? old : braid;
  s.box([-.544,-.118,land?-.118:-.265],[.545,.144,.001],old);
  for(let n=0;n<12;n++){
    const x=-.575+n*.094, y=.024*Math.sin(n*1.93), lo=y-.106-.17*Math.cos(n*.35)**2;
    const top=y+.161+Math.abs(.174*Math.sin(n*1.25));
    s.quad([x,lo,.001],[x+.095,lo+.038,.001],[x+.095,top,.001],[x,top-.03,.001],trim);
    s.quad([x,lo+.043,.003],[x+.095,lo+.066,.003],[x+.095,top-.02,.003],[x,top-.073,.003],land?blue:leaf);
  }
  if(land) {
    s.quad([-.426,-.041,.007],[.412,-.041,.007],[.336,.031,.007],[-.35,.031,.007],red);
    s.tube([[.015,-.086,.011],[.015,.217,.011]],.01,ink,5);
    s.quad([.039,.039,.013],[.203,.039,.013],[.076,.203,.013],[.038,.205,.013],paper);
    s.tube([[-.39,-.071,.012],[-.32,-.044,.014],[-.22,-.077,.014],[-.071,-.046,.013]],.006,paper,4);
  } else {
    for(const k of [0,1,2]){
      const w=.316-k*.062,y=k*.106-.092;
      s.quad([-.32*w,y-.042,.006],[.32*w,y-.042,.006],[.32*w,y+.07,.006],[-.32*w,y+.07,.006],red);
      s.tube([[-w,y+.04,.013],[0,y+.097,.013],[w,y+.04,.013]],.017,paper,5);
    }
    oval(s,.438,.056,.009,.063,.067,red);
  }
}

function seam(s: Shape) {
  peeling(s,true);
  for(const k of [-1,1])s.tube([[k*.583,-.241,-.192],[k*.583,.274,-.17],[k*.488,.304,.026]],.018,old,5);
}
function string(s: Shape) {
  for(const k of [-1,1])s.box([k*.241-.016,0,-.169],[k*.241+.016,1.702,-.133],old);
  s.tube([[-.273,1.68,-.154],[-.241,1.714,.006],[.232,1.714,.006],[.26,1.682,-.159]],.011,braid,5);
  s.tube([[-.241,.067,-.133],[0,.294,.034],[.241,.067,-.133]],.014,metal,5);
}
function caseOfProps(s: Shape) {
  lacquer(s,[-.503,.307,.021],[.503,.85,.148]);
  for (const k of [-1,1]) {
    s.box([k*.398-.024,.283,-.044],[k*.398+.024,.85,.16],metal);
    s.tube([[k*.402,.86,.137],[k*.402,1.12,-.026]],.015,braid,5);
  }
  s.box([-.492,.847,.025],[.492,.893,.165],old);
  s.box([-.478,.397,.148],[.477,.766,.155],soot);
  s.tube([[-.095,.773,.179],[-.071,.721,.199],[.063,.721,.199],[.094,.773,.177]],.009,BRASS,6);
}
function canteenRig(s: Shape) {
  for(const k of [-1,1]){
    const x=.907*k;
    s.tube([[x,.925,-.152],[x,2.014,-.161],[x,2.056,-.945]],.021,metal,6);
    s.box([x-.071,1.023,-.178],[x+.065,1.163,.045],old);
  }
  s.tube([[-.921,1.948,-.034],[.921,1.948,-.034]],.021,old,6);
  for(const x of [-.59,0,.59])s.tube([[x,1.948,-.033],[x,1.856,.082]],.012,braid,5);
}
export function painters(street:Scenery) {
  const line=()=>street.life.read(LINES);
  const show=()=>street.life.read(AUDIENCE)?.choice;
  const lowShow=()=>show()==='screen'||fallen()&&!!show();
  const lift=()=>line()?.step==='boat'||line()?.step==='hatch'||!!line()?.result;
  street.add(card.id,canteen,canteenRig,{change:lowShow}).name='Audience / low rig';
  for(let i=0;i<3;i++) {
    street.add(card.id,p(canteen.x+(i-1)*.59,canteen.y+1.504,canteen.z+.05),
      s=>cutout(s,i),{change(g,time){
        if(show()!=='screen')return false;
        g.rotation.x=quiet(street.o.visit.quests)?0:.088*Math.sin(time*1.83+i);
        return true;
      }}).name='Audience / low leaf '+i;
  }
  street.add(card.id,canteen,s=>s.at([0,0,-.091],0,()=>polished(s)),{
    change:()=>fallen()&&show()==='lids',
  }).name='Audience / low lids';

  const stall=p(97.2,64,13.276);
  street.add(card.id,stall,s=>{
    for (const k of [-1,1])s.tube([[k*.446,1.06,-.08],[k*.446,1.978,-.087],[k*.446,2.02,-.95]],.016,old,5);
    s.tube([[-.467,1.814,-.058],[.465,1.814,-.058]],.022,metal,5);
    s.tube([[-.386,1.826,.012],[-.432,1.764,.016],[-.416,1.087,.018]],.009,braid,5);
    hoop(s,-.416,1.035,.019,.051,.009,BRASS,10);
  },{range:27}).name='Audience / first cord';
  street.add(card.id,p(stall.x,65.807,stall.z),s=>{
    s.box([-.38,-.664,-.035],[.373,0,.005],blue);
    s.box([-.329,-.584,.006],[.326,-.339,.012],leaf);
    for(let i=0;i<3;i++)s.tube([[-.26+i*.083,-.445,.019],[-.279+i*.062,-.14,.021]],.012,i===1?red:old,5);
  },{change(g){g.scale.y=lift()?.18:1;}}).name='Audience / apron';

  street.add(card.id,sea(0,.1,.48),s=>{
    s.at([-2.515,2.186,.256],0,()=>peeling(s,false));
    s.tube([[-3.63,1.18,.078],[-3.24,1.602,.36],[-2.96,1.52,2.1],[-2.83,1.18,3.476]],.012,braid,6);
    s.at([-2.834,-.12,STAGE.deep-.14],0,()=>string(s));
  },{face:STAGE.turn}).name='Audience / old pagoda';
  street.add(card.id,sea(-2.834,STAGE.deep-.025,.893),s=>{
    s.tube([[-.246,0,-.18],[0,0,.032]],.021,metal,6);
    s.quad([-.189,-.087,.038],[.203,-.087,.038],[.257,.008,.038],[-.244,.007,.038],red);
    s.tube([[0,-.01,.044],[0,.233,.044]],.012,old,5);
    s.quad([.02,.02,.048],[.204,.02,.048],[.073,.207,.048],[.02,.22,.048],paper);
  },{face:STAGE.turn,change(g){
    const aim=street.hand(LINES)?.tick??0;
    g.rotation.z=line()?.step==='hatch'||line()?.result?0:(aim-2)*.37;
  }}).name='Audience / prow';

  street.add(card.id,leafAt,s=>{
    s.at([0,1.962,.099],0,()=>seam(s));
    s.tube([[.47,2.76,.044],[.48,2.36,.105],[.421,1.039,.113]],.012,braid,5);
    hoop(s,.421,.975,.112,.064,.01,BRASS,10);
  },{face:-95}).name='Audience / old boat';
  street.add(card.id,p(leafAt.x-.174,leafAt.y+2.432,leafAt.z+.466),s=>s.at([-.478,-.012,0],0,()=>{
    s.tube([[-.55,-.636,.031],[-.178,-.485,.012],[.382,-.044,.02],[.478,.012,.014]],.025,old,5);
    for (let i=0;i<6;i++){
      const x=-.427+i*.142;
      oval(s,x,-.475+i*.08,.018,.124,.059,leaf);
      oval(s,x+.033,-.414+i*.08,.022,.062,.048,blue);
    }
  }),{face:-95,change(g){
    const phase=line()?.step==='hatch' ? street.hand(LINES)?.fraction??0 : 0;
    g.rotation.z=line()?.result?-.71:-.71*(1-Math.min(1,Math.abs(phase*3-1)));
  }}).name='Audience / branches';

  street.add(card.id,trunk,caseOfProps,{face:-151}).name='Audience / prop trunk';
  street.add(card.id,trunk,s=>s.at([0,.561,.179],0,()=>paperSlip(s)),{
    face:-151,change:()=>fallen()&&!street.life.read(PROGRAMME)?.result,
  }).name='Audience / lower paper';
}

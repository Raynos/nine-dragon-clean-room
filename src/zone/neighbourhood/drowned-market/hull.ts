import { AT } from '../../../districts/drowned-market/where';
import type { Shape, V3 } from '../../../look/parts/shape';
import { BRASS, WOOD, can, plain, turned } from '../../../look/things/make';
import type { Scenery } from '../scenery';
import { bends, aboard } from './crossing';
import { FERRY, loads, loadOf } from './ferry';
import { bight, bone, coral, foam, green, lit, loop, pitch, timber, zinc } from './paint';

const id='drowned-market';
const swash=plain([.163,.435,.41],{wet:1,glow:.068});
const frames=[
  [-2.21,.331,.211],[-1.702,.718,.132],[-.582,.726,.061],[.56,.726,.061],
  [1.69,.718,.132],[2.19,.324,.277],
] as const;

export function hull(s:Shape){
  for(const side of [-1,1]){
    const lip:V3[]=[],line:V3[]=[];
    for(const [z,w,h] of frames){
      lip.push([side*w,h,z]);
      line.push([side*(w-.027),h*.5-.097,z]);
    }
    for(let i=1;i<frames.length;i++){
      const [a,l]=frames[i-1], [b,r]=frames[i];
      const low:V3=[side*(l-.103),-.247,a], high:V3=[side*(r-.103),-.247,b];
      s.quad(lip[i-1],lip[i],high,low,side>0?timber:green);
      s.quad(low,high,lip[i],lip[i-1],side<0?timber:green);
      if(side<0)s.quad(line[i-1],line[i],lip[i],lip[i-1],coral);
      else s.quad(lip[i-1],lip[i],line[i],line[i-1],green);
    }
    s.tube(lip,.024,bight,6);
    s.tube(line,.011,bone,5);
    for(const z of [-1.68,-1.467,-1.251,.76,.984,1.213]) {
      const h=.082+Math.max(0,Math.abs(z)-1)*.077;
      s.tube([[side*.671,-.111,z],[side*.739,h,z],[side*.712,h+.037,z]],.014,bone,5);
    }
    s.box([-.451,-.062,side*1.904-.228],[.451,.002,side*1.904+.228],timber);
    s.box([-.347,-.21,side*2.127-.041],[.347,.177,side*2.127+.041],timber);
    for(const x of [-.442,.439])
      s.box([x-.039,.001,side*1.27-.179],[x+.039,.349,side*1.27+.181],timber);
    for(const z of [-.103,.103])
      s.box([-.541,.31,side*1.27+z-.099],[.541,.366,side*1.27+z+.099],WOOD,{bevel:.01});
    for(const r of [.107,.141,.174])loop(s,[side*.089,.018,side*1.783],r,bight,.016);
  }
  for(let i=0;i<9;i++){
    const x=-.677+.151*i;
    s.box([x,-.135,-1.721],[x+.146,.002,1.729],i%3?timber:WOOD,{bevel:.006});
  }
  s.tube([[-.367,.016,-1.724],[-.469,.875,-1.726]],.026,BRASS,6);
  can(s,[-.469,.871,-1.726],.098,.23,pitch,8);
  can(s,[-.469,.879,-1.726],.102,.169,lit,8);
  for(const y of [.79,.97])loop(s,[-.469,y,-1.726],.101,BRASS,.012);
  for(const z of [-.683,.681]){
    s.box([-.621,.003,z-.043],[.628,.013,z+.045],bone);
    for(const x of [-.504,.504])s.box([x-.037,.011,z-.055],[x+.037,.017,z+.054],coral);
  }
}

function wake(s:Shape){
  for(const sign of [-1,1])for(let i=0;i<3;i++){
    const u=.696+i*.13;
    s.tube([[sign*u,0,.72-i*.33],[sign*(u+.087),0,-.61-i*.6],[sign*(u+.276),0,-1.619-i*.63]],
      .012-i*.002,i?swash:foam,4);
  }
}
function parcel(s:Shape,i:number){
  if(!i){
    for(let j=0;j<7;j++){
      const x=-.141+j*.043;
      s.box([x,0,-.136],[x+.034,.446+.021*(j%3),.133],j%2?timber:bight);
    }
  }else if(i===1) {
    s.box([-.157,0,-.149],[.143,.339,.137],zinc,{bevel:.024});
    s.box([-.121,.337,-.122],[.114,.427,.098],foam,{bevel:.027});
  }else{
    for(let j=0;j<5;j++)turned(s,[0,j*.068,0],[[.064,0],[.129,.047],[.142,.082],[.117,.087],[.079,.031],[0,.029]],j%2?bone:green,10);
  }
  for(const z of [-.078,.073])
    s.tube([[-.163,.011,z],[-.155,.481,z],[.153,.481,z],[.151,.011,z]],.012,coral,5);
}

export function boatView(street:Scenery) {
  const current=()=>aboard(street.o.visit);
  const hullGroup=street.add(id,AT,hull,{range:61,change(g){
    const q=current();if(!q)return false;
    const p=q.ride.cars[0].pose;
    g.position.copy(p);g.quaternion.copy(p.rot);
  }});
  hullGroup.name='drum/skiff';
  street.add(id,AT,wake,{range:54,change(g,t){
    const q=current();
    if(!q||q.ride.v<.12)return false;
    g.position.copy(hullGroup.position);g.position.y=AT.y+.029;
    g.rotation.y=q.ride.cars[0].pose.yaw+(q.direction?Math.PI:0);
    g.scale.x=1+.023*Math.sin(t*7);
    g.scale.z=Math.min(1,q.ride.v*.41);
  }}).name='drum/wake';
  for(const [i,load] of loads.entries()){
    street.add(id,AT,s=>parcel(s,i),{range:49,change(g,t){
      const q=current(),order=street.life.read(FERRY);
      if(!q||!order||order.result||loadOf(order.occurrence)!==load)return false;
      if(!q.mate && !['unload','home','help'].includes(order.step) && q.bank!==0)return false;
      const waiting=q.bend>=0;
      g.position.copy(hullGroup.position);g.quaternion.copy(hullGroup.quaternion);
      g.translateX(-.31);g.translateZ(1.27);g.translateY(.366);
      const since=Math.min(1,Math.max(0,(q.distance-(bends[q.bend]?.[0]??0))*.28));
      if(waiting)g.rotateZ(.29*Math.sin(t*5.4)*since);
    }}).name='drum/load-'+load.who;
  }
}

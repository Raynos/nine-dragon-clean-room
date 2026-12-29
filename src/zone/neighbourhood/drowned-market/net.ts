import { Vector3 } from 'three/webgpu';
import type { Shape } from '../../../look/parts/shape';
import { BRASS, plain } from '../../../look/things/make';
import jobs from '../../parts/jobs';
import type { Scenery } from '../scenery';
import { EEL, tank } from './eel';
import { bight, bone, coral, foam, green, lit, loop, pitch, seven, timber, zinc } from './paint';

const bank='market-bank', shadow=plain([.011,.029,.031],{wet:.87});

/** Dry the net inside out over a stool. One leg has taken the old knot. */
function mesh(s:Shape){
  s.box([-.237,.023,-.208],[.231,.071,.212],timber,{bevel:.013});
  for(const x of [-.162,.16]) for(const z of [-.161,.13])
    s.tube([[x,.065,z],[x*1.24,.53,z*1.11]],.032,timber,6);
  for(let i=0;i<9;i++){
    const x=-.219+i*.055;
    s.tube([[x,.158,-.241],[x,.554,-.163],[x,.491,.01],[x,.563,.161],[x+.026,.097+i*.016,.233]],
      .006,i%3?bight:bone,4);
    if(!(i%2))s.box([x-.017,.092+i*.016,.222],[x+.041,.131+i*.016,.249],zinc);
  }
  for(let i=0;i<6;i++) {
    const y=.199+i*.069;
    s.tube([[-.217,y,.246],[-.035,y-.024,.224],[.251,y+.042,.227]],.007,bight,4);
  }
  loop(s,[-.201,.511,.146],.047,coral,.014);
}

function frame(s:Shape){
  for(const x of [-.566,.566])for(const z of [-.207,.196])
    s.box([x-.042,0,z-.049],[x+.042,1.05,z+.049],timber,{bevel:.008});
  s.box([-.622,.356,-.257],[.622,.996,-.228],zinc);
  s.box([-.594,.36,-.214],[.594,.918,-.187],green);
  for(const y of [.301,.977]){
    s.box([-.638,y,-.254],[.638,y+.084,.259],zinc,{bevel:.008});
    s.tube([[-.613,y+.041,.27],[.643,y+.041,.27]],.013,BRASS,6);
  }
  s.box([-.595,.39,-.182],[.595,.413,.252],pitch);
  s.box([-.591,.917,-.205],[.59,.932,.218],foam);
  s.box([-.64,.49,.245],[-.496,.946,.272],pitch);
  seven(s,[-.599,.522,.277]);
  // The pocket is just behind the moving vane. Its opening is over the
  // same notch on the brass rail as the last streak of shadow.
  for(let i=-2;i<=2;i++) {
    const x=.151+i*.04;
    s.tube([[x,.771,.132],[x,.486,.093],[x,.493,-.089],[x,.761,-.104]],.006,bone,4);
  }
  loop(s,[.151,.777,0],.145,bone);
  for(let i=0;i<4;i++){
    const x=(i-1.5)*.302;
    s.box([x-.013,1.015,.271],[x+.013,1.075,.284],i===2?lit:bone);
  }
  s.at([-.994,0,.02],-13,()=>mesh(s));
}

export function net(street:Scenery){
  const {o}=street, rod=new Vector3(),up=new Vector3(0,1,0);
  const caught = () => {
    const j=o.visit.file.hero.get(jobs);
    const q=j.on[bank];
    return q?.id===EEL ? !q.needsPrep : (j.paid[EEL]??0)>o.visit.city.clock.now;
  };
  let edge=0, fish=0, then = -Infinity;
  function travel(time:number) {
    const dt=Math.max(0,time-then), aim=(street.hand(EEL)?.tick??(caught()?2:0))-1.5;
    then=time;
    edge+=(aim-edge)*(1-Math.exp(-dt*18));
    fish+=(edge-fish)*(1-Math.exp(-dt*10));
  }
  street.add(bank,tank,frame).name='drum/net-stool';
  const vane=street.add(bank,tank,s=>{
    s.box([-.154,.446,-.178],[.153,.923,-.151],shadow);
    s.box([-.154,.935,-.209],[.154,.958,.163],pitch);
    for(let i=-2;i<=2;i++){
      const x=i*.061;
      s.box([x-.017,.955,-.198],[x+.017,.972,.157],timber);
    }
    s.tube([[0,.94,.174],[0,1.142,.284]],.02,BRASS,6);
    s.tube([[-.076,1.142,.284],[.081,1.142,.284]],.026,coral,6);
  },{change(g,time){
    travel(time);
    g.position.x=tank.x+edge*.302;
    g.rotation.y=edge*.175;
  }});
  vane.name='drum/eel-shade';
  street.add(bank,tank,s=>{
    const path = (x:number)=>Math.sin((x+.05)*24)*.035;
    const xs=[-.217,-.157,-.084,0,.061,.109,.164];
    s.tube(xs.map(x=>[x,path(x),0]),.022,foam,6);
    for(const x of [-.113,-.052,.004,.051])
      s.tube([[x,path(x)-.013,0],[x+.01,path(x+.01),0]],.024,green,5);
    s.box([.14,path(.164)-.019,.013],[.159,path(.164)+.002,.024],pitch);
  },{range:19,change(g,time){
    if(caught())return false;
    const tick=fish;
    g.position.set(tank.x+tick*.266+.021*Math.sin(time*2.1),
      tank.y+.626+.047*Math.sin(time*1.41),tank.z+.04);
    g.rotation.z=.083*Math.sin(time*3.1);
    g.rotation.y=tick<0?0:Math.PI;
  }}).name='drum/one-eel';
  street.add(bank,tank,s=>{
    s.tube([[0,0,0],[0,1,0]],.009,bight,5);
    s.tube([[0,.043,0],[0,.164,0]],.019,coral,5);
  },{range:5,change(g){
    if(!street.hand(EEL) || o.film || !o.game.him?.group.visible)return false;
    o.game.him.sockets.gripR.getWorldPosition(g.position);
    vane.localToWorld(rod.set(0,1.142,.284));
    rod.sub(g.position);
    g.scale.y=rod.length();
    if(g.scale.y<.025)return false;
    g.quaternion.setFromUnitVectors(up,rod.normalize());
  }}).name='drum/net-cord';
}

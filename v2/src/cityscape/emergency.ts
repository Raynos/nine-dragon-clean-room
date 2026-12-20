import * as T from 'three/webgpu';
import type { LampField } from '../look/lamps';
import { ESCAPE } from '../places/stack/escape';
import { GAUGE } from '../places/stack/defense';
import { Fittings as Geo, lettering, metalwork } from './fixtures';

const jade=0x1b5553, iron=0x283439, gold=0xe6be64, tin=0x919d9b, red=0xbb3115, bronze=0x864e23;
function enamel(g:Geo){
  return metalwork(g,new T.MeshStandardMaterial({metalness:.46,roughness:.372,vertexColors:true,side:T.DoubleSide}));
}

// A broken wax seal on an emergency pedestal. Ma's left hand can still
// reach it. When taken, the red socket and cut tie stay on this landing.
export function emergencySeal(field?:LampField) {
  const root=new T.Group(), g=new Geo(), p=ESCAPE.seal;
  root.position.set(p.x+.681,p.y,p.z+.358);
  root.rotation.y=-Math.PI/2;
  g.hex(iron).drum(.237,.21,.118,10,0,.06);
  g.hex(jade).drum(.124,.071,.798,10,0,.51);
  for(const y of [.15,.761])g.hex(gold).drum(.134,.133,.028,10,0,y);
  for(const d of [-1,1]){
    g.hex(tin).drum(.014,.014,.682,6,.129*d,.445);
    g.hex(gold).drum(.027,.027,.047,8,.18*d,.135);
  }
  g.hex(iron).box(.514,.156,.393,0,.889);
  g.hex(red).box(.489,.055,.372,0,.947);
  g.hex(gold).box(.408,.016,.296,0,.978);
  g.hex(iron).box(.252,.017,.191,0,.979);
  g.at(0,.969,-.158,0,-.249);
  g.hex(jade).box(.491,.428,.055,0,.201);
  g.hex(tin).box(.417,.35,.039,0,.201,.035);
  for(let i=-5;i<=5;i++)g.hex(iron).box(.142,.007,.018,.081,.182+i*.018,.062);
  g.hex(red).box(.118,.151,.035,-.088,.214,.063);
  for(let i=0;i<4;i++)g.hex(gold).box(.077,.012,.019,-.088,.17+i*.023,.081);
  g.pop();
  g.hex(red).tube([new T.Vector3(-.22,.961,.036),new T.Vector3(-.288,.929,.123),new T.Vector3(-.264,.671,.239)],.014,6);
  const tag=new T.Mesh(new T.PlaneGeometry(.412,.088),lettering(640,140,c=>{
    c.fillStyle='#271a13'; c.fillRect(0,0,640,140); c.fillStyle='#ffcb6d'; c.font='bold 84px sans-serif'; c.textAlign='center'; c.fillText('九龍   M • 04',320,106);
  }));
  tag.position.set(0,.875,.199);
  const b=new Geo();
  b.hex(red).box(.211,.084,.19,0,.046);
  b.hex(gold).box(.218,.018,.198,0,.093);
  b.hex(jade).drum(.073,.04,.092,12,0,.148);
  b.hex(gold).sphere(.072,0,.203,0,12,8,1,.71,.91);
  for(const s of [-1,1])b.at(s*.042,.231,0,0,0,s*-.53).hex(gold).drum(.018,.008,.092,7).pop();
  b.hex(red).drum(.016,.011,.145,10,0,.2,0,'z');
  const stamp=enamel(b);
  const bulb=new T.Mesh(new T.SphereGeometry(.023,8,5), new T.MeshBasicMaterial());
  bulb.position.set(.189,.925,.198);
  root.add(enamel(g),tag,bulb,stamp);
  const glow=field?.add({x:root.position.x-.292,y:p.y+1.37,z:root.position.z+.122,r:1,g:.491,b:.117,power:0,radius:2.69});
  return {root,update(t:number,waiting:boolean,taken:boolean){
    root.visible=waiting||taken;
    stamp.visible=waiting;
    stamp.position.y=.983;
    stamp.rotation.y=-.214;
    bulb.material.color.setRGB(...(waiting?[.42,3.96,2.2]:[2,.018,.012]) as [number,number,number]);
    if(glow)glow.power=waiting?2.73+.28*Math.sin(3.12*t):0;
  }};
}

/** The ring hangs behind the relief handle. An independent striker and
 * disc move in opposite phases as the blow rings out across the yard. */
export function reliefGong(){
  const root=new T.Group(),frame=new Geo(),disc=new Geo();
  root.position.set(GAUGE.manual.x, GAUGE.manual.y,GAUGE.manual.z+.742);
  for(const d of [-1,1]){
    frame.hex(iron).drum(.04,.04,2.802,12,d*.56,1.403);
    frame.hex(jade).drum(.089,.084,.287,10,d*.56,.144);
    frame.hex(gold).sphere(.066,d*.56,2.811,0,10,6);
    frame.hex(red).drum(.012,.012,.41,6,d*.26,2.584);
    frame.hex(red).drum(.016,.016,.56,6,d*.60,2.528);
  }
  frame.hex(iron).drum(.051,.051,1.33,8,0,2.763,0,'x');
  disc.hex(bronze).drum(.476,.484,.075,46,0,0,0,'z');
  for(let j=0;j<13;j++) {
    const r=.08+.031*j;
    disc.hex(j%2?gold:bronze).drum(r,r-.009,.012,44,0,0,-.046,'z',false);
  }
  disc.hex(gold).drum(.156,.267,.136,28,0,0,-.105,'z');
  disc.hex(iron).drum(.118,.128,.018,24,0,0,-.18,'z');
  for(let i=0;i<16;i++){
    const a=i*Math.PI/8;
    disc.hex(gold).sphere(.023,.438*Math.sin(a),.438*Math.cos(a),-.041,8,4);
  }
  const bell=enamel(disc);bell.position.y=2.157;
  const stick=new Geo();
  stick.hex(tin).drum(.026,.026,.682,9,0,.341);
  stick.hex(red).drum(.077,.077,.186,12,0,.667,0,'z');
  const mallet=enamel(stick);mallet.position.set(0,1.478,-.458);
  root.add(enamel(frame),bell,mallet);
  return {root,strike(cd:number){
    const t=15-cd;
    bell.rotation.x=.206*Math.sin(22*t)*Math.exp(-t*2.61);
    mallet.rotation.x=.407*Math.exp(-t*3.18)*Math.cos(t*12)-.124;
  }};
}

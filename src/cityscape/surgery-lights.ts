import * as T from 'three/webgpu';
import { breakers } from '../places/stack/theatre';
import { SURGERY, type Surgery } from '../chapter/surgery';
import type { LampField } from '../look/lamps';
import { Fittings as Geo, lettering } from './fixtures';
import { enamel, surgeryHall } from './surgery-hall';

const teal=0x306e65, mint=0x8da99c, coal=0x28353c, brass=0x866339, steel=0xb9c4bf;
const up=new T.Vector3(0,1,0), Y=SURGERY.clinic.y;
const fade=(t:number)=>Math.max(0,Math.min(1,t));

function luminous(map:T.Texture,colour:number) {
  return new T.MeshBasicMaterial({map,color:colour,side:T.DoubleSide,fog:false,transparent:true,depthWrite:false,
    blending:T.AdditiveBlending});
}
function textures() {
  const gradient=(paint:(c:CanvasRenderingContext2D)=>void)=>lettering(256,256,paint).map!;
  const pool=gradient(c=>{
    const v=c.createRadialGradient(128,128,1,128,128,127);
    for(const [k,a] of [[0,1],[.43,.84],[.63,.56],[.666,.72],[.72,.31],[.95,.022],[1,0]])v.addColorStop(k,'rgba(255,255,255,'+a+')');
    c.fillStyle=v;c.fillRect(0,0,256,256);
  });
  const air=gradient(c=>{
    const v=c.createLinearGradient(0,0,0,256);
    for(const [k,a] of [[0,1],[.28,.42],[.78,.16],[1,0]])v.addColorStop(k,'rgba(255,255,255,'+a+')');
    c.fillStyle=v;c.fillRect(0,0,256,256);
  });
  const slip=gradient(c=>{
    c.fillStyle='white';c.beginPath();c.ellipse(128,155,34,64,0,0,2*Math.PI);c.fill();
    c.beginPath();c.ellipse(128,62,25,30,0,0,2*Math.PI);c.fill();
    c.fillStyle='#96543e';
    for(let i=0;i<6;i++)c.fillRect(92,106+i*17,72,5);
    c.strokeStyle='#74797c';c.lineWidth=3;c.beginPath();c.ellipse(128,128,81,121,0,0,Math.PI*2);c.stroke();
  });
  return {pool,air,slip};
}

type Beam=Surgery['state']['beams'][number];
function surgicalLight(k:number, tex:ReturnType<typeof textures>,field?:LampField){
  const lane=SURGERY.lanes[k],origin=lane.from;
  const group=new T.Group();
  const console=new Geo();
  const [x,z]=breakers[k];
  const breaker=new T.Group();
  breaker.position.set(x,Y,z);breaker.rotation.y=[Math.PI/2,-Math.PI/2,0][k];
  console.hex(coal).box(.681,.141,.543,0,.071);
  console.hex(mint).box(.26,.825,.194,0,.495);
  console.hex(teal).box(.642,.96,.357,0,1.083);
  console.hex(steel).box(.594,.914,.067,0,1.083,.177);
  console.hex(coal).box(.304,.372,.071,0,1.094,.224);
  console.hex(coal).box(.737,.214,.436,0,1.619);
  for(const u of [-.18,.18]) {
    console.hex(coal).box(.142,.253,.037,u,.794,.204);
    console.hex(brass).drum(.048,.037,.151,9,u,.812,.282,'z');
    for(let i=0;i<4;i++)console.hex(coal).box(.08,.023,.04,u*1.35,i*.061+1.052,.207);
  }
  const grip=new Geo();
  for(const u of [-.139,.139])grip.hex(brass).box(.041,.204,.05,u,.079,0);
  grip.hex(0x982817).drum(.048,.047,.383,10,0,.179,0,'x');
  const lever=enamel(grip);lever.position.set(0,1.093,.307);
  const title=new T.Mesh(new T.PlaneGeometry(.698,.201),lettering(512,148,c=>{
    c.fillStyle='#18403f';c.fillRect(0,0,512,148);c.fillStyle='#f2dbac';c.font='bold 80px sans-serif';
    c.textAlign='center';c.fillText(['01   WEST','02   EAST','03   REAR'][k],256,104);
  }));
  title.position.set(0,1.617,.227);
  const indicator=new T.Mesh(new T.BoxGeometry(.508,.078,.073),new T.MeshBasicMaterial());
  indicator.position.set(0,1.401,.231);
  breaker.add(enamel(console),title,indicator,lever);
  const housing=new Geo();
  housing.hex(steel).drum(.486,.191,.399,20,0,-.019);
  housing.hex(teal).drum(.491,.489,.119,24,0,-.227);
  housing.hex(coal).drum(.469,.474,.055,24,0,-.288);
  for(let j=0;j<9;j++){
    const a=j*2*Math.PI/9;
    housing.hex(steel).drum(.083,.106,.072,9,.331*Math.cos(a),-.313,.331*Math.sin(a));
  }
  const socket=enamel(housing);
  socket.position.copy(origin);
  const lamp=new T.Mesh(new T.CylinderGeometry(.417,.416,.025,20),new T.MeshBasicMaterial());
  lamp.position.y=-.344;socket.add(lamp);
  const aim=new T.Vector3(),pool=new T.Mesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),luminous(tex.pool,0xffefd0));
  // Open cone fades before reaching into the eyes of the near camera.
  const air=new T.Mesh(new T.CylinderGeometry(.272,2.12,1,22,1,true).translate(0,-.5,0),luminous(tex.air,0xfff0c7));
  // Keep the cone and reflection legible when the overheads cut out.
  pool.material.color.setRGB(2.41,2.08,1.53);
  air.material.opacity=.189;
  socket.add(air);
  const wire=new Geo();
  const a=new T.Vector3(x,Y+.098,z), b=new T.Vector3(origin.x,Y+.034,origin.z);
  wire.hex(coal).tube([a,b,new T.Vector3(b.x,Y+4.217,b.z)],.029,6);
  const glow=field?.add({x:origin.x,y:Y+1.88,z:origin.z,r:.99,g:.943,b:.742,power:0,radius:5.09});
  const stop=field?.add({x,y:Y+1.57,z,r:1,g:.042,b:.013,power:0,radius:3.7});
  group.add(breaker,socket,pool,enamel(wire));
  return {group,update(time:number,s:Beam,live:boolean,alert:boolean){
    const {from,to,fixed}=s, on=s.on||(!live&&fixed);
    aim.set(from.x-to.x,from.y-to.y,from.z-to.z);
    const length=aim.length(),intensity=fixed?.89:.79+.098*Math.sin(6*time+3*k);
    socket.quaternion.setFromUnitVectors(up,aim.normalize());
    lever.rotation.x=fixed?.29:Math.PI-.338;
    indicator.material.color.setRGB(fixed?.083:alert?3.4:live?2.13:.19,fixed?2.44:live?.19:.092,fixed?1.55:.02);
    lamp.material.color.setRGB(...(on?[3.8,3.52,2.5]:live?[1.72,.08,.012]:[.263,.24,.119]) as [number,number,number]);
    pool.visible=air.visible=on;
    air.scale.y=length;
    pool.position.set(to.x,Y+.024,to.z);
    pool.scale.set(5.275,1,5.34*length/4);
    pool.rotation.y=Math.atan2(aim.x,aim.z);
    pool.material.opacity=intensity;
    if(glow){glow.x=to.x;glow.z=to.z;glow.power=on?(live?52:14)*intensity:0;}
    if(stop)stop.power=live&&!fixed?(alert?11.8:4.65):0;
  }};
}

export class SurgeryLights {
  readonly group=new T.Group();
  private readonly room=surgeryHall();
  private readonly lamps;
  private readonly marks;
  private last=-1;
  private index=0;
  constructor(scene:T.Scene,private surgery:Surgery,field?:LampField){
    const tex=textures();
    this.lamps=SURGERY.lanes.map((_,i)=>surgicalLight(i,tex,field));
    this.room.root.position.y=Y;
    this.marks=Array.from({length:5},()=>{
      const print=new T.Mesh(new T.PlaneGeometry(.61,.699).rotateX(-Math.PI/2),luminous(tex.slip,0xffac73));
      const gloss=new T.Mesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),luminous(tex.pool,0xff6527));
      print.material.color.setRGB(3.44,1.76,.47);
      this.group.add(print,gloss);
      return {print,gloss,at:-Infinity};
    });
    this.group.add(this.room.root,...this.lamps.map(l=>l.group));
    this.group.visible=false;
    scene.add(this.group);
  }
  draw(eye:T.Vector3|{x:number;y:number;z:number},time:number){
    this.group.visible=Math.hypot(eye.x-42,eye.y-Y,eye.z+66)<49;
    if(!this.group.visible)return;
    const s=this.surgery.state,live=s.phase!=='idle'&&s.phase!=='cleared';
    this.room.supply(s.blackout,s.phase==='emergency');
    this.lamps.forEach((l,i)=>l.update(time,s.beams[i],live,i===s.route));
    const step=s.step;
    if(!step)this.last=-1;
    if(step&&s.mask&&this.last!==step.sequence){
      this.last=step.sequence;
      const m=this.marks[this.index++%this.marks.length],yaw=s.mask.facing, foot=step.sequence%2?.128:-.128;
      m.at=step.time;
      m.print.position.set(step.at.x+Math.cos(yaw)*foot,Y+.039,step.at.z-Math.sin(yaw)*foot);
      m.print.rotation.y=yaw;
      m.gloss.position.copy(m.print.position);
      m.gloss.rotation.y=yaw;
    }
    for(const {print,gloss,at} of this.marks){
      const age=time-at;
      print.visible=gloss.visible=live&&age>=0&&age<1.53;
      if(!print.visible)continue;
      print.material.opacity=fade(1.23-age*.827);
      gloss.material.opacity=.52*fade(1-age);
      gloss.scale.set(.71+age,1,1.47+age);
    }
  }
}

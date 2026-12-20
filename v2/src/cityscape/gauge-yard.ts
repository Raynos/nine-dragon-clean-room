import * as T from 'three/webgpu';
import type { Chapter } from '../chapter/chapter';
import type { ScenePlayer } from '../scene/player';
import type { Vec } from '../core/hook';
import type { LampField } from '../look/lamps';
import { GAUGE } from '../places/stack/defense';
import { faultPier } from './pier';
import { copyDesk } from './copy-desk';
import { Fittings as Geo, lettering, metalwork } from './fixtures';

const frame=0x364951, dark=0x202429, ochre=0xe7aa2d, fire=0xb83c20, metal=0xa2acad;
const geo=(g:Geo)=>metalwork(g,new T.MeshStandardMaterial({ vertexColors:true, metalness:.45, roughness:.48 }));
const clamp=(t:number)=>Math.max(0,Math.min(1,t));
const rise=(t:number)=>{t=clamp(t);return t*t*(3-2*t);};
const y=GAUGE.start.y;

function release(label:string,pos:Vec,id:number) {
  const root=new T.Group(), g=new Geo();
  g.hex(frame).box(.63,.145,.57,0,.075);
  g.hex(ochre).box(.246,.98,.218,0,.618);
  g.hex(frame).box(.62,.77,.346,0,1.025);
  g.hex(dark).box(.481,.512,.038,0,.961,.183);
  for(const side of [-1,1])g.hex(metal).box(.082,.543,.064,.286*side,1.081,.187);
  g.hex(dark).box(.66,.24,.06,0,1.477);
  g.hex(frame).drum(.129,.085,.211,12,0,1.674);
  const bulb=new T.Mesh(new T.SphereGeometry(.088,12,9),new T.MeshBasicMaterial());
  bulb.position.y=1.782;
  const sign=new T.Mesh(new T.PlaneGeometry(.626,.199),lettering(576,192,c=>{
    c.fillStyle='#ebb336';c.fillRect(0,0,576,192);c.fillStyle='#1d292c';
    c.font='bold 76px sans-serif';c.textAlign='center';c.fillText(label,288,122);
  }));
  sign.position.set(0,1.477,.045);
  const crank=new Geo();
  crank.hex(metal).drum(.047,.047,.259,12,0,0,0,'z');
  if(id===0){
    for(let i=0;i<4;i++){
      crank.at(0,0,.155,0,0,i*Math.PI/4);
      crank.hex(fire).box(.52,.025,.039);crank.pop();
    }
    crank.hex(fire).tube(Array.from({length:24},(_,i)=>new T.Vector3(.258*Math.sin(2*Math.PI*i/23),.258*Math.cos(2*Math.PI*i/23),.163)),.03,9);
  }else{
    crank.hex(ochre).box(.047,.23,.04,0,.104,.112);
    crank.hex(fire).drum(.044,.044,.32,10,0,.214,.112,'x');
  }
  const handle=geo(crank);handle.position.set(0,.965,.214);
  root.add(geo(g),sign,bulb,handle);
  root.position.set(pos.x,y,pos.z+(id===2?.802:.665));
  root.rotation.y=Math.PI;
  return {root, update(available:boolean,cd:number){
    bulb.material.color.setRGB(...(!available?[.32,.06,.02]:cd>0?[3,.38,.08]:[.22,3.7,1.73]) as [number,number,number]);
    handle.rotation.z=id===0?cd*.98:cd>0?Math.PI:0;
  }};
}

function shutter() {
  const at=GAUGE.shutter, g=new Geo(),gate=new Geo();
  for(const z of [-2.028,2.028]){
    g.hex(dark).box(.34,3.39,.165,0,1.693,z);
    g.hex(ochre).box(.37,3.23,.128,0,1.62,z);
  }
  g.hex(dark).box(.62,.36,4.34,0,3.19);
  g.hex(frame).drum(.3,.3,4.412,12,0,3.33,0,'z');
  for(let i=0;i<24;i++){
    gate.hex(i<2||i===22 ? ochre : i%2?frame:0x47595d).box(.12,.125,3.946,0,.06+i*.1225);
    gate.hex(metal).box(.144,.012,3.93,0,.123+i*.1225);
  }
  const root=geo(g), roll=geo(gate);
  root.add(roll);root.position.set(at.x,y,at.z);
  return {root,close(closed:boolean){
    roll.visible=closed;
  }};
}

export class GaugeYard {
  private readonly root=new T.Group();
  private readonly desk=copyDesk();
  private readonly pier=faultPier();
  private readonly east=shutter();
  private readonly controls=[release('RELIEF',GAUGE.manual,0),release('PURGE',GAUGE.pressure,1),release('SHUTTER',GAUGE.power,2)];
  private readonly flash;
  constructor(scene:T.Scene, private chapter:Chapter,field?:LampField){
    this.root.name='Gauge Yard • lower ring';
    this.pier.root.position.set(46,y,48);
    this.desk.root.position.set(38,y,46.989);
    this.root.add(this.pier.root,this.desk.root,this.east.root,...this.controls.map(c=>c.root));
    scene.add(this.root);
    this.flash=field?.add({x:46,y:y+3.1,z:50,r:1,g:.25,b:.028,power:0,radius:11});
    field?.add({x:38,y:y+2.14,z:47.7,r:.42,g:1,b:.81,power:3.7,radius:4.5});
  }
  draw(eye:Vec,run:ScenePlayer['main']){
    this.root.visible=Math.hypot(eye.x-43,eye.y-y-8,eye.z-50)<78;
    if(!this.root.visible)return;
    const {g,defense}=this.chapter, s=defense.state, live=s.phase==='warning'||s.phase==='fighting';
    const since=(id:string,end=false)=>{
      if (run?.data.id!=='last-tuesday')return -Infinity;
      const l=run.score.lines.find(line=>line.id===id)!;
      return run.t-(end?l.end:l.t);
    };
    const train=since('ma.ride',true)-1.21, blast=since('ma.early')+1.83;
    const open=g.log.flag('charge-fired') || blast>0;
    const slip=train>0 ? rise(train*4.82)-.77*rise((train-1.23)*1.4)+.051*Math.sin(train*49)*Math.exp(-train*.81) : 0;
    this.pier.strain(open?1.37:slip);
    if(this.flash)this.flash.power=blast>=0?64*Math.exp(-blast*2.89)*(1+.21*Math.sin(blast*13)):0;
    this.desk.update(g.time,s.phase==='copied'||g.log.flag('order-copied')?1:s.copy,live,s.interrupted||s.phase==='retry');
    this.east.close(s.shutter);
    for(const [i,c] of s.defenses.entries())this.controls[i].update(c.available,c.cooldown);
  }
}

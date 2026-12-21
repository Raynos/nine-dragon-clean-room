import * as T from 'three/webgpu';
import type { Chapter } from '../chapter/chapter';
import type { Vec } from '../core/hook';
import { SQUARE_Y as F } from '../ground/atlas';
import { Geo } from '../look/geo';
import type { Lamp, LampField } from '../look/lamps';
import { FEED_AREA } from '../look/street-light';
import type { AudioEngine } from '../audio/engine';
import { metalwork, lettering } from './fixtures';

const V = (x:number,y:number,z:number) => new T.Vector3(x,y,z);
const soot=0x272d31, enamel=0x405550, yellow=0xe1ac32;
function cabinet(): Geo {
  const g=new Geo().hex(soot).box(1.12,.22,.48,0,.11,0);
  g.hex(enamel).box(1.04,1.86,.44,0,1.12,0);
  g.hex(0x617168).box(.92,1.36,.047,0,1.02,.24);
  g.hex(yellow).box(1.05,.066,.47,0,1.73,0);
  for (let i=0;i<9;i++) g.hex(soot).box(.55,.023,.046,-.105,.47+.046*i,.268);
  for(const side of [-1,1]) {
    const x=.212*side;
    g.hex(soot).cyl(.148,.148,.06,12,x,1.43,.284,'z');
    g.hex(0xefdfbd).cyl(.128,.128,.015,12,x,1.43,.32,'z');
    g.hex(0x993825).tube([V(x,1.4,.342),V(x+side*.079,1.495,.342)],.009);
    g.hex(0x363337).box(.28,.22,.07,x,1.108,.303);
    g.hex(0x913217).box(.22,.081,.12,x,1.076,.373);
    g.hex(soot).tube([V(side*.36,2,0),V(side*.36,2.4,0),V(side*.58,2.6,-.05),V(side*.58,3.32,-.14)],.036);
  }
  g.hex(0xb4a279).box(1.18,.05,.58,0,2.075,0);
  return g;
}
function coil(): Geo {
  const g=new Geo();
  for (const x of [-.135,.135]) {
    g.hex(0x7d4030).cyl(.241,.241,.034,15,x,0,0,'x');
    g.hex(yellow).cyl(.142,.142,.049,15,x,0,0,'x');
    g.hex(soot).cyl(.059,.059,.06,10,x,0,0,'x');
  }
  for(let i=0;i<8;i++) g.hex(i%2?0xe78b1f:0xad5314).cyl(.204,.204,.028,14,-.111+.031*i,0,0,'x');
  g.hex(0xec8f28).tube([V(.12,.19,0),V(.1,.195,-.04),V(.14,.18,-.19),V(.186,.03,-.23),V(.237,-.118,-.237)],.017);
  return g;
}

/** The existing lamp pool supplies direct light. Only rebake a street-length
 * patch of reflected light on a circuit change, never on a warning flash. */
export class StreetPower {
  private readonly home = new T.Group();
  private readonly cable: T.Mesh;
  private readonly bridge: T.Mesh;
  private readonly pulse = new T.MeshBasicMaterial();
  private readonly food = new T.MeshBasicMaterial();
  private readonly flats = new T.MeshBasicMaterial();
  private previous = 3;
  private readonly circuits:{lamp:Lamp; full:number; bank:number}[]=[];
  constructor(scene:T.Scene, private readonly chapter:Chapter, private readonly audio:AudioEngine, private readonly field?:LampField) {
    const { feeder, spool, socket } = chapter.blackout;
    const m=new T.MeshStandardMaterial({ vertexColors:true, metalness:.25, roughness:.64 });
    scene.add(this.home);
    const board=metalwork(cabinet(),m); this.home.add(board);
    board.position.set(feeder.x,F,feeder.z-1.87);
    const label=lettering(512,94,c=>{
      c.fillStyle='#272322'; c.fillRect(0,0,512,94);
      c.fillStyle='#fed583'; c.font='bold 55px sans-serif'; c.textAlign='center';
      c.fillText('供電   /   FEED   08',256,67,484);
    });
    const sign=new T.Mesh(new T.PlaneGeometry(.92,.17),label);
    sign.position.set(0,1.897,.23); board.add(sign);
    const indicator=new T.BoxGeometry(.15,.045,.023);
    const lamp=(parent:T.Object3D,mat:T.Material,x:number,y:number,z:number)=>{
      const a=new T.Mesh(indicator,mat); a.position.set(x,y,z); parent.add(a); return a;
    };
    lamp(board,this.food,-.21,.927,.275); lamp(board,this.flats,.21,.927,.275);
    const crown=lamp(board,this.pulse,0,2.173,0); crown.scale.set(2,3.1,10);
    this.cable=metalwork(coil(),m); scene.add(this.cable);
    const dock=new Geo().hex(0x293433).box(.84,.84,.48,spool.x,F+.42,spool.z-.93);
    for (const x of [-.31,.31]) dock.hex(yellow).box(.05,.76,.51,spool.x+x,F+.41,spool.z-.93);
    dock.hex(enamel).box(.54,1.26,.34,socket.x,F+.63,socket.z-.68);
    dock.hex(yellow).box(.57,.06,.38,socket.x,F+1.23,socket.z-.68);
    dock.hex(soot).cyl(.155,.155,.18,12,socket.x,F+.87,socket.z-.5,'z');
    this.home.add(metalwork(dock,m));
    lamp(this.home,this.food,socket.x,F+1.118,socket.z-.5);
    this.bridge=metalwork(new Geo().hex(0xed921e).tube([
      V(socket.x,F+.87,socket.z-.4), V(-46,F+.25,-39.78),V(-45.5,F+.067,-39.55),
      V(-44.5,F+.064,-39.8),V(-44,F+.071,-40.34),V(-44,F+.97,-40.62)],.048), m);
    this.home.add(this.bridge);
    for(const l of field?.lamps??[]) {
      if (l.x < -110 || l.x > -24 || l.z < -47 || l.z > -22 || l.y < F || l.y > F+15) continue;
      const above=l.y>F+4.6 || (l.x < -85 && l.x > -94);
      this.circuits.push({lamp:l,full:l.power,bank:above?2:1});
    }
  }
  draw(eye:Vec,seconds:number) {
    const {blackout,g}=this.chapter, {stallsOn,flatsOn,phase}=blackout.state;
    const bits=+stallsOn+2*(+flatsOn);
    if(bits!==this.previous){
      for(const {lamp,full,bank} of this.circuits) lamp.power = bank&bits ? full : .016*full;
      this.field?.bake(FEED_AREA);
      this.audio.play(bits?'blackout_up':'blackout_down',{pos:blackout.feeder});
      this.previous=bits;
    }
    const h=g.hero, p=h.pos;
    this.home.visible=Math.abs(eye.y-F)<20 && Math.hypot(eye.x+55,eye.z+31)<60;
    this.food.color.setHex(stallsOn?0x79ffa6:0x4d1914);
    this.flats.color.setHex(flatsOn?0x79ffa6:0x4d1914);
    this.pulse.color.setHex(phase==='idle'?0x754129:Math.sin(seconds*9)>0?0xff5a21:0x71200c);
    this.bridge.visible=stallsOn&&!flatsOn;
    if(phase==='carry'){
      this.cable.visible=true;
      this.cable.position.set(p.x+Math.cos(h.facing)*.43,p.y+.79+.027*Math.cos(11*seconds),p.z-Math.sin(h.facing)*.43);
      this.cable.rotation.y=h.facing;
    }else{
      this.cable.visible=this.home.visible;
      this.cable.position.set(blackout.spool.x,F+1.081,blackout.spool.z-.93);
      this.cable.rotation.y=-.25;
    }
  }
}

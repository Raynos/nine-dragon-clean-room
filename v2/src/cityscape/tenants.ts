// At the head and the foot of the stair. Every tabletop belongs to a
// contact point in stair-hands.ts. The cobalt rim is the clue to the flat.
import { Workshop } from './workshop';
import * as T from 'three/webgpu';
import type { ScenePlayer } from '../scene/player';
import type { Chapter } from '../chapter/chapter';
import type { Vec } from '../core/hook';
import { SQUARE_Y as Y } from '../ground/atlas';
import { Fittings as Geo, lettering, metalwork } from './fixtures';

const iron=0x1b282b, bronze=0xbc8e45, steel=0x999688, blue=0x184178, silk=0xe3d9b9;
const red=0xb51c14, teal=0x195353, oak=0x713720;
const V=(x:number,y:number,z:number)=>new T.Vector3(x,y,z);
const at=(m:T.Object3D,x:number,y:number,z:number,az=0)=>{m.position.set(x,y,z);m.rotation.y=az;return m;};
function finish(g:Geo, metalness=.25) {
  return metalwork(g,new T.MeshStandardMaterial({vertexColors:true,metalness,roughness:.53,side:T.DoubleSide}));
}
function bowl(g: Geo, x: number, y: number, z: number, soup:boolean) {
  g.at(x,y,z);
  g.hex(blue).drum(.079,.081,.014,24,0,.009);
  g.hex(silk).drum(.071,.168,.128,24,0,.077,0,'y',false);
  g.hex(blue).drum(.165,.172,.016,24,0,.143,0,'y',false);
  g.hex(silk).drum(.17,.172,.007,24,0,.154,0,'y',false);
  for (let j=0;j<12;j++) {
    g.at(0,0,0,j*Math.PI/6).hex(blue).sphere(.014,0,.107,.141,8,5,.72,1,.27);
    for (const d of [-1,1]) g.hex(blue).sphere(.011,.019*d,.098,.135,6,5,.64,1,.26);
    g.pop();
  }
  g.hex(soup?0x9f5c20:silk).drum(.15,.15,.006,24,0,.117);
  if (soup) {
    for(let i=0;i<21;i++) {
      const a=i*2.39,r=.027+.102*(i%6)/6;
      g.at(Math.sin(a)*r,.119,Math.cos(a)*r,a).hex(i%3 ? 0x428140 : 0xd2ac6f).box(.028,.007,.013).pop();
    }
    for(const d of [-1,1])g.at(.124*d,0,-.046,d*.23,0,-d*.13).hex(oak).drum(.005,.006,.446,8,0,.009,0,'z').pop();
  }
  g.pop();
}
function keyring(g:Geo,x:number,y:number,z:number,az:number,stock:number){
  g.at(x,y,z,az);
  g.hex(steel).tube(Array.from({length:21},(_,k)=>V(.029*Math.cos(k*Math.PI/10),0,.029*Math.sin(k*Math.PI/10))),.0027,5);
  for(const side of [-1,1]){
    g.at(side*.019,.003,.012,.43*side);
    g.hex(side===1?bronze:stock).drum(.018,.018,.006,9,0,0,.021);
    g.hex(bronze).box(.013,.007,.065,0,0,.063);
    for(let j=0;j<3;j++)g.hex(bronze).box(.014,.006,.005,-.008,.001,.088-.01*j);
    g.pop();
  }
  g.hex(red).box(.055,.006,.022,.021,0,-.039);
  g.pop();
}
function gate() {
  const obj=new T.Group(), g=new Geo(), keys=new Geo();
  for(const dx of [-1,1]) for(const dz of [-1,1]){
    g.hex(iron).post(.033,.918,.033,.06+dx*.274,0,dz*.416);
    g.hex(steel).post(.038,.089,.038,.06+dx*.274,0,dz*.416);
  }
  g.hex(iron).box(.669,.073,.99,.06,.86);
  g.hex(teal).box(.687,.033,1.018,.06,.893);
  g.hex(steel).box(.7,.006,1.032,.06,.911);
  g.hex(0x214c43).box(.69,.006,1.02,.06,.917);
  for (const i of [-1,1]) {
    g.at(.068,.929,.322*i,-.061*i);
    g.hex(silk).box(.427,.016,.217);g.hex(0xb8b090).box(.441,.012,.225,.01,-.009);
    for(let j=0;j<7;j++)g.hex(0x665946).box(.26,.003,.003,-.04,.009,.076-.026*j);
    g.hex(red).drum(.032,.032,.003,15,.154,.011,.045);g.pop();
  }
  bowl(g,.06,.922,0,false);
  keyring(g,.037,1.047,-.044,-1.14,steel);
  keyring(g,-.048,1.048,.016,1.07,iron);
  keyring(keys,0,0,0,1.89,steel);
  const falling = finish(keys,.75);
  obj.add(finish(g),falling);at(obj,-87,Y,83);
  return {obj,falling};
}

function mark(sign:string) {
  const p=lettering(768,360,c=>{
    c.fillStyle='#e5c684';c.fillRect(0,0,768,360);
    c.strokeStyle='#39322a';c.lineWidth=4;c.strokeRect(8,9,753,342);
    c.font='bold 46px serif';c.fillStyle='#343431';c.fillText('工 務 處    18 梯   /   06 室',29,68);
    c.save();c.translate(315,234);c.rotate(-.064);c.textAlign='center';c.font='bold 223px monospace';
    c.fillStyle='#a02416';c.fillText(sign,0,16);c.restore();
    let s=37;
    for(let j=0;j<621;j++){s=(s*48271)%2147483647; const x=s%764; s=(s*48271)%2147483647;
      c.fillStyle=j%3?'#fff5d921':'#31230a20';c.fillRect(x,s%356,2+j%5,2+j%7);}
    c.fillStyle='#762f1c';c.fillRect(140,215,5,82);c.fillRect(265,194,3,77);c.fillRect(475,215,3,109);
    c.lineWidth=7;c.strokeStyle='#a82d17';c.strokeRect(562,118,155,154);
    c.fillStyle='#ac3018';c.font='bold 53px serif';c.fillText('查封',586,211);
    c.fillStyle='#29291d';c.font='bold 30px monospace';c.fillText('06 / NDC   ▌▌▌ ▐▐   ▌▌ ▌▌',31,335);
  });
  const m=new T.Mesh(new T.PlaneGeometry(1.46,.692),p);m.rotation.z=.037;
  return m;
}
function flat(){
  const obj=new T.Group(), g=new Geo();
  bowl(g,-.28,.004,.79,true);
  g.hex(iron).box(.031,.24,.037,.35,1.09,1.39);
  for (const k of [-1,1]) {
    g.at(-.84+.16*k,0,.81,k*.23);
    g.hex(iron).sphere(.121,0,.022,0,12,5,.21,.53,1.12);
    g.hex(0x5e4231).sphere(.103,0,.064,.027,12,6,.482,.61,1);
    g.hex(0x2a251c).sphere(.073,0,.085,.069,9,4,.235,.63,.94);
    g.pop();
  }
  obj.add(finish(g),at(mark('900'),0,2.25,1.39,Math.PI));
  at(obj,59,Y-20,76.2);return obj;
}

export class Tenants {
  private desk=gate();
  private flat=flat();
  private workshop:Workshop;
  constructor(scene:T.Scene,private c:Chapter) {this.workshop=new Workshop(scene);scene.add(this.desk.obj,this.flat);}
  draw(eye:Vec,film:ScenePlayer['main']) {
    this.workshop.draw(eye,this.c);
    const {g} = this.c;
    this.desk.obj.visible = this.desk.obj.position.distanceTo(eye as T.Vector3)<31 && (!g.log.flag('stair-orders') || film?.data.id === 'the-key-bowl');
    this.flat.visible = this.flat.position.distanceTo(eye as T.Vector3)<34;
    if (this.desk.obj.visible){
      const t=film?.data.id==='the-key-bowl'?film.t:0;
      const a=Math.max(0,Math.min(1,(t-.36)*5.6));
      this.desk.falling.visible=t>0;
      this.desk.falling.position.set(.03+.049*a,1.141-.083*a*a,.005);
      this.desk.falling.rotation.x=1.05*(1-a);
    }
  }
}

import * as T from 'three/webgpu';
import type { ScenePlayer } from '../scene/player';
import type { Chapter } from '../chapter/chapter';
import type { Vec } from '../core/hook';
import { SQUARE_Y } from '../ground/atlas';
import type { LampField } from '../look/lamps';
import { Fittings as Geo, lettering, metalwork } from './fixtures';

const Y = SQUARE_Y - 30, jade = 0x34706a, lead=0x2c4045, black=0x131b23, chrome=0xaab1a8;
const white=0xebe2c9, red=0xcd271a, old=0xa46f30, sea=0x98bfae;
const V=(x:number,y:number,z:number)=>new T.Vector3(x,y,z);
const clamp=(x:number)=>Math.min(1, Math.max(0,x));
const ease=(u:number)=>{const t=clamp(u);return t*t*(3-2*t);};
const built=(g:Geo)=>metalwork(g,new T.MeshStandardMaterial({vertexColors:true,metalness:.37,roughness:.42,side:T.DoubleSide}));
const at=(mesh:T.Object3D,x:number,y:number,z:number,ry=0)=>{mesh.position.set(x,y,z); mesh.rotation.y=ry; return mesh;};

// The surgical pad and the stool line up with the contacts in stair-hands.
function table(){
  const g=new Geo();
  g.at(-.09,0,.046);
  g.hex(lead).box(1.19,.082,.474,0,.056);
  g.hex(chrome).box(1.14,.041,.46,0,.112);
  g.hex(jade).box(.329,.626,.314,0,.461);
  for(let k=0;k<6;k++)g.hex(black).box(.31,.019,.291,0,.39+.038*k);
  g.hex(chrome).drum(.116,.113,.33,16,0,.723);
  g.hex(lead).box(1.35,.083,.489,0,.869);
  g.hex(sea).box(1.39,.051,.51,0,.913);
  g.hex(chrome).box(1.4,.017,.519,0,.944);
  g.hex(jade).box(1.345,.027,.48,0,.966);
  for (const s of [-1,1]) {
    g.hex(jade).drum(.033,.033,.46,12,s*.663,.95,0,'z');
    g.hex(chrome).box(.07,.06,.52,s*.61,.811);
    for (const z of [-.195,.195]) {
      g.hex(black).drum(.053,.053,.042,10,s*.54,.053,z,'z');
      g.hex(chrome).drum(.016,.016,.066,8,s*.54,.053,z,'z');
    }
  }
  // Scissor, forceps, alcohol, and a steel tray under the operating light.
  g.at(-.487,.984,0,-.05);g.hex(chrome).box(.305,.019,.344);g.hex(lead).box(.286,.018,.31,0,.006);
  for (const i of [-1,1]) {
    g.at(0,.024,i*.01,i*.134);
    g.hex(chrome).box(.216,.01,.013);
    g.hex(old).tube(Array.from({length:18},(_,j)=>V(.112+.028*Math.cos(j*Math.PI*2/17),0,i*.03+.023*Math.sin(j*Math.PI*2/17))),.005,6);
    g.pop();
  }
  g.hex(white).drum(.034,.033,.166,12,-.097,.096,-.106);
  g.hex(red).drum(.022,.021,.04,12,-.097,.197,-.106); g.pop(); g.pop();
  g.at(-.21,0,.54);
  g.hex(lead).drum(.18,.13,.07,18,0,.056);
  g.hex(chrome).drum(.039,.034,.36,12,0,.242);
  g.hex(black).drum(.179,.179,.048,18,0,.426);
  g.hex(jade).drum(.18,.17,.062,18,0,.468);
  g.pop();
  return built(g);
}
function lamp(field?: LampField){
  const g=new Geo(),root=new T.Group();
  const path=[V(-2.25,0,-2.32),V(-2.25,3.76,-2.32),V(-1.22,3.56,-.83),V(-.18,2.74,-.19),V(-.18,2.35,-.19)];
  g.hex(lead).drum(.32,.26,.16,16,-2.25,.093,-2.32);
  g.hex(chrome).tube(path,.038,10);
  for(const p of path) g.hex(jade).sphere(.126,p.x,p.y,p.z,14,8);
  g.hex(black).tube([V(-2.18,.72,-2.29),V(-2.13,3.53,-2.22),V(-1.2,3.34,-.87),V(-.24,2.74,-.19)],.013);
  g.at(-.18,2.19,-.19,0,-.16,.13);
  g.hex(jade).drum(.336,.238,.157,32,0,.099);
  g.hex(lead).drum(.34,.343,.061,32,0,.012);
  g.hex(chrome).drum(.33,.335,.023,32,0,-.033);
  g.hex(black).drum(.319,.312,.022,32,0,-.052);
  for(let i=0;i<12;i++) g.at(0,0,0,i*Math.PI/6).hex(lead).box(.053,.071,.018,0,.089,.286).pop();
  g.hex(jade).drum(.059,.088,.25,12,0,-.165);g.pop();
  const plate=new T.Group(), bulbs=new T.InstancedMesh(new T.CylinderGeometry(.073,.075,.009,12),new T.MeshBasicMaterial({color:0xfff5d6}),8);
  for(let i=0;i<8;i++)bulbs.setMatrixAt(i,new T.Matrix4().makeTranslation(.205*Math.sin(i*Math.PI/4),-.067,.205*Math.cos(i*Math.PI/4)));
  at(plate,-.18,2.19,-.19);plate.rotation.set(-.16,0,.13,'YXZ');plate.add(bulbs);
  // A local, shielded pool. The ceiling stays dark, so the final flicker reads
  // as an interruption even on displays that clip the brightest whites.
  // Use one entry in the city's fixed light budget. Adding a Three light
  // here recompiles every street material as the player enters this room.
  const pool=field?.add({x:41.82,y:Y+1.975,z:-57.16,r:1,g:.94,b:.82,power:5.8,radius:3.6});
  g.at(1.48,0,-.66);g.hex(lead).drum(.204,.149,.079,14,0,.039);
  g.hex(chrome).drum(.027,.027,1.33,10,0,.7);g.hex(black).box(.175,.32,.156,0,1.274);
  g.hex(sea).box(.192,.303,.08,0,1.28,.071);
  g.hex(red).box(.089,.102,.053,0,1.328,.135);
  g.hex(jade).box(.105,.087,.04,0,1.205,.13);g.pop();
  root.add(built(g),plate);
  return {root,bulbs,pool};
}
function sheet(){
  const m=lettering(700,950,c=>{
    c.fillStyle='#b9cecb';c.fillRect(0,0,700,950);
    c.fillStyle='#223f54';c.font='bold 54px serif';c.fillText('九龍城   住戶負荷',60,104);
    c.font='bold 28px monospace';c.fillText('K-18    /    OCCUPANCY      KG       TIME',55,156);
    c.strokeStyle='#38505a';c.lineWidth=4;c.strokeRect(44,45,612,861);
    for(let k=0;k<6;k++){
      const y=177+102*k;
      c.beginPath();c.moveTo(45,y);c.lineTo(656,y);c.stroke();
      if (k===4){c.fillStyle='#bb341b63';c.fillRect(53,y+7,593,91);}
      c.font='bold 48px monospace';c.fillStyle=k===4?'#811d12':'#243c55';
      c.fillText(['06    900    23.41','07    600    23.41','08    900    23.42','09    720    23.42','LING  300    23.45','11    250    23.45'][k],70,y+69);
    }
    c.fillStyle='#70312a';c.font='bold 37px monospace';c.fillText('NIGHT   /    18-06    COPY',66,861);
    for(let i=0;i<7000;i++){c.fillStyle=i%2?'#08213122':'#ffffff47';c.fillRect((i*16307)%700,(i*17289)%950,3,3);}
    c.fillStyle='#e6ede247';c.fillRect(341,0,12,950);c.fillRect(0,484,700,11);
  });
  m.side=T.DoubleSide;
  return new T.Mesh(new T.PlaneGeometry(.28,.38),m);
}

export class Theatre {
  private root=new T.Group();
  private light: ReturnType<typeof lamp>;
  private print=sheet();
  constructor(scene:T.Scene,private readonly chapter:Chapter,field?: LampField) {
    this.light=lamp(field);
    this.root.add(this.light.root,this.print,table());at(this.root,42,Y,-57);scene.add(this.root);
  }
  draw(eye:Vec,run:ScenePlayer['main']) {
    const {print,light,root}=this;
    root.visible=Math.hypot(eye.x-42,eye.y-Y,eye.z+57)<44;
    if(!root.visible)return;
    const id=run?.data.id;
    const since=(key:string,end=false)=>{
      const l=run?.score.lines.find(l=>l.id===key);
      return l&&run?run.t-(end?l.end:l.t):-Infinity;
    };
    const t=since('fong.light'), cutting=id==='operating-light', reading=id==='a-sheet-of-carbon';
    const off= cutting ? t>-.55 && (t<-.43||t>-.27&&t<-.12||since('fong.light',true)>-.11)
      : !reading && this.chapter.g.log.flag('lamp-out') && !this.chapter.g.log.flag('surgery-mask-beaten');
    light.bulbs.visible=!off;
    if(light.pool)light.pool.power=off?0:5.8;
    print.visible=reading && since('fong.paper')>0;
    if(print.visible){
      const lift=ease(since('ling.ink')*1.27);
      print.position.set(.31,.99+.35*lift,-.089);
      print.rotation.set(-Math.PI/2*(1-lift),-.06, .037);
    }
  }
}

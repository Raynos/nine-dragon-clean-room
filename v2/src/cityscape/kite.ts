// Ho's balance and the high wind line. All movement reads the same clock,
// mass, branch and wind inputs the player actually used.
import * as T from 'three/webgpu';
import type { Vec } from '../core/hook';
import { Geo } from '../look/geo';
import type { Kite } from '../chapter/kite';
import { KITE } from '../places/stack/kite';
import { lettering, metalwork } from './fixtures';

const ink = 0x172629, satin = 0xbb261b, brass = 0xcb923c, stone = 0xb8ab86;
const paper = 0xf4da9c, leaf = 0x11655a, wood = 0x75351c;
const V = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
const P = (m: T.Object3D, x: number, y: number, z: number, a = 0) => {
  m.position.set(x,y,z); m.rotation.y = a; return m;
};
function build(geo: Geo, metal = .36) {
  return metalwork(geo, new T.MeshStandardMaterial({ vertexColors: true, metalness: metal, roughness: .54, side: T.DoubleSide }));
}
const close = (a: Vec, b: Vec, d: number) => Math.abs(a.y - b.y) < d && Math.hypot(a.x - b.x, a.z - b.z) < d;
function plaque(s: string, w: number, h: number, dye = '#0e4543', font = 94) {
  const print = lettering(512, 152, c => {
    c.fillStyle = dye; c.fillRect(0,0,512,152);
    c.fillStyle = c.strokeStyle = '#ffe8ac'; c.lineWidth = 4; c.strokeRect(6,6,500,140);
    c.font = 'bold ' + font + 'px serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(s,256,80,460);
  });
  return new T.Mesh(new T.PlaneGeometry(w,h),print);
}
function weight(i: number, n: number) {
  const g = new Geo(), r = .135 + n * .012, h = .19 + n * .028;
  g.hex(ink).cyl(r,r*1.04,.054,16,0,.027);
  g.hex(brass).cyl(r * .84,r,h,16,0,h/2+.04);
  g.hex(wood).cyl(r*.865,r*.89,.074,16,0,h+.032);
  g.hex(paper).cyl(r*.74,r*.75,.029,16,0,h+.084);
  g.hex(i & 1 ? leaf : satin).tube(Array.from({length:13},(_,j)=> V(.087*Math.cos(j*Math.PI/12),h+.068+.11*Math.sin(j*Math.PI/12),0)),.018);
  for(let j=0;j<n;j++) g.at(0,0,0,(j-(n-1)/2)*.27).hex(ink).box(.023,.09,.018,0,h/2+.04,r*.93).pop();
  const obj = new T.Group();
  const label = plaque(String(n),.162,.156,'#57241a',126);
  label.rotation.x = -.84;
  obj.add(build(g,.68), P(label,0,h+.077,r*.845));
  return obj;
}
function pan(short: boolean) {
  const group = new T.Group(), g = new Geo();
  g.hex(ink).box(1.71,.066,2,0,-.052);
  for (let i = 0; i < 8; i++) g.hex(i%2 ? 0x954c28 : wood).box(.196,.069,1.92,(i-3.5)*.207,-.023);
  for (const s of [-1,1]) {
    g.hex(brass).box(.046,.099,2,.837*s,-.015);
    g.hex(brass).box(1.72,.1,.053,0,-.015,s*.978);
    for (const side of [-1,1]) g.hex(stone).cyl(.035,.037,.079,8,side*.778,.01,s*.905);
  }
  const name=P(plaque(short ? '短  ·  ×2' : '長  ·  ×4',1.25,.4,short?'#9b2317':'#105a50'),0,.019,0,-Math.PI/2);
  name.rotation.order = 'YXZ'; name.rotation.x = -Math.PI/2;
  group.add(build(g),name);
  return group;
}
// Paper swallow. Curved shoulders, forked tail, brushwork feathers and two
// white eyes are readable all the way down on the scaffold.
function swallow(dye: string) {
  const mat = lettering(768,768,c => {
    c.translate(384,375); c.lineJoin = 'round';
    const path = (fill:string, draw:()=>void, stroke='#201d22', width=8) => {
      c.beginPath(); draw(); c.closePath(); c.fillStyle=fill; c.fill();
      c.strokeStyle=stroke; c.lineWidth=width; c.stroke();
    };
    for(const s of [-1,1]) {
      c.save(); c.scale(s,1);
      path(dye,()=>{c.moveTo(-6,-242); c.quadraticCurveTo(97,-223,359,-314); c.quadraticCurveTo(292,-68,85,53); c.lineTo(220,311); c.lineTo(0,166);});
      path('#ffe196',()=>{c.moveTo(33,-163);c.quadraticCurveTo(162,-139,334,-282);c.quadraticCurveTo(267,-97,62,-15);});
      for(let i=0;i<6;i++){
        c.save(); c.translate(90+i*34,-92-i*20); c.rotate(.6-i*.04);
        path('#153c3f',()=>c.ellipse(0,0,9,53-i*3,.21,0,Math.PI*2),'#752b16',2); c.restore();
      }
      path('#ffb130',()=>{c.moveTo(22,73); c.lineTo(172,250); c.lineTo(0,145);});
      c.restore();
    }
    path('#152c32',()=>c.ellipse(0,-90,77,226,0,0,Math.PI*2));
    path('#f5d397',()=>c.ellipse(0,-52,49,127,0,0,Math.PI*2));
    for (const s of [-1,1]) {
      path('white',()=>c.arc(s*35,-235,27,0,Math.PI*2));
      path('#112127',()=>c.arc(s*31,-240,12,0,Math.PI*2));
    }
    path('#fa5832',()=>{c.moveTo(-19,-202);c.lineTo(19,-202);c.lineTo(0,-164);});
  });
  mat.alphaTest = .48; mat.side = T.DoubleSide;
  return new T.Mesh(new T.PlaneGeometry(2,2,2,2),mat);
}
function bench() {
  const obj = new T.Group(), g = new Geo(), {x,y,z} = KITE.rack;
  // Rack and operating pedals are low enough to cross.
  for (const s of [-1,1]) {
    g.hex(ink).box(1.72,.08,.81,.42,.041,s*.9);
    for (const xx of [0,.84]) {
      g.hex(brass).cyl(.325,.325,.037,16,xx,.087,s*.9);
      g.hex(wood).cyl(.292,.292,.041,16,xx,.092,s*.9);
    }
    const j=2.8;
    g.hex(wood).post(.16,3.18,.166,j,0,3.11*s);
    for (const l of [.3,1.83,2.49,2.81]) g.hex(brass).cyl(.13,.13,.078,12,j,l,s*3.11);
    g.hex(ink).box(.33,.1,.33,j,.045,s*3.11);
    g.hex(leaf).box(.26,.16,.23,j,3.16,s*3.11);
    for (let k=0;k<6;k++) {
      g.hex(k%2 ? satin : brass).cyl(.06,.06,.43,10,j-.035,3.1, (k%2===0 ? 1 : -1)*(.55+Math.floor(k/2)*.62),'z');
    }
  }
  g.hex(wood).box(.115,.112,6.96,2.8,3.12);
  g.hex(ink).post(.153,.6,.15,4.6,0);
  g.hex(brass).box(.42,.16,.31,4.6,.62);
  g.hex(satin).box(.193,.051,.41,4.6,.727);
  const mark = P(plaque('何 記 紙 鳶',2.5,.58,'#84271b'),2.67,3.53,0,-Math.PI/2);
  obj.add(build(g,.24),mark);
  const kite = swallow('#af2119');
  for(const s of [-1,1]) {
    const foil=kite.clone(); foil.scale.setScalar(.69);
    P(foil,2.62,2.43,s*2.76,-Math.PI/2 + s*.4); foil.rotation.z=.16*s;
    obj.add(foil);
  }
  const beam = new Geo();
  beam.hex(brass).box(.175,.10,5.4);
  beam.hex(leaf).box(.203,.165,1.17,0,0,1.84);
  beam.hex(satin).box(.203,.165,1.17,0,0,-1.84);
  for (const i of [-1,1]) for(let j=0;j<4;j++) beam.hex(paper).box(.213,.17,.042,0,0,(1.6+.126*j)*i);
  const scale=P(build(beam),2.8,2.59,0);
  const left=pan(true),right=pan(false);
  left.position.z=-1.8;right.position.z=1.8;
  left.position.x=right.position.x=2.8;
  const blocks=[1,2,3,6].map((n,i)=>weight(i,n));
  obj.add(scale,left,right,...blocks); obj.position.set(x,y,z);
  return {obj,scale,left,right,blocks};
}

function deck() {
  const g = new Geo(), obj = new T.Group(), {x,y,z}=KITE.canopy;
  g.hex(wood).box(2.9,.11,4.3,0,-.102);
  for(let i=0;i<13;i++) g.hex(i===0||i===12 ? leaf : i%2 ? 0xc8391f : 0xa42216).box(.22,.066,4.28,(i-6)*.222,-.033);
  for(const i of [-1,1]){
    for (const d of [1.38,1.50]) g.hex(paper).box(2.85,.016,.061,0,.002,i*d);
    for (const j of [-1,1]) g.hex(brass).cyl(.072,.08,.214,8,1.36*j,-.044,i*2.04);
    for(let k=0;k<12;k++)g.hex(k%2 ? satin:brass).box(.223,.3,.062,(k-5.5)*.237,-.176,i*2.12);
  }
  for(let i=0;i<4;i++) g.at(0,0,0,i*Math.PI/2).hex(paper).box(.087,.018,1.44,.7,.005).pop();
  const bird = swallow('#ed9128'); bird.rotation.x=-Math.PI/2;
  obj.add(build(g,.14),P(bird,0,.021,0)); obj.position.set(x,y,z);
  return obj;
}

function reel() {
  const g = new Geo(), {x,y,z}=KITE.line, obj=new T.Group();
  for(const s of [-1,1]) {
    g.hex(ink).box(.19,.98,.24,.258*s,.49);
    g.hex(stone).box(.26,.09,.72,.258*s,.054);
    g.hex(brass).cyl(.303,.303,.06,20,.27*s,1.09,0,'x');
    g.hex(ink).cyl(.085,.085,.126,10,.3*s,1.09,0,'x');
  }
  g.hex(satin).cyl(.21,.21,.53,20,0,1.09,0,'x');
  for(let j=-5;j<=5;j++)g.hex(j%2 ? brass : 0xcc5026).cyl(.219,.219,.014,20,j*.042,1.09,0,'x');
  g.hex(wood).box(.08,.51,.08,.358,.88,0);
  g.hex(brass).cyl(.066,.066,.28,10,.495,.65,0,'x');
  const pad = KITE.roof;
  g.hex(brass).cyl(.55,.56,.05,28,pad.x-x,.034,pad.z-z);
  g.hex(leaf).cyl(.512,.512,.055,28,pad.x-x,.042,pad.z-z);
  const mark=plaque('取 景',.73,.365);
  mark.rotation.x = -Math.PI/2; mark.rotation.z = Math.PI;
  obj.add(build(g),P(mark,pad.x-x,.075,pad.z-z));
  obj.position.set(x,y,z);return obj;
}

export class WindLine {
  private stall = bench();
  private canopy = deck();
  private winch = reel();
  private wing = swallow('#ce2916');
  private cord = new T.Mesh(new T.CylinderGeometry(.018,.013,1,6),new T.MeshBasicMaterial({color:0xffbc78}));
  private stream = new T.InstancedMesh(new T.BoxGeometry(.07,.8,.021),new T.MeshBasicMaterial(),84);
  private stub = new T.Object3D();
  private unit=V(0,1,0);
  constructor(scene:T.Scene,private readonly activity:Kite) {
    this.wing.scale.setScalar(2.6);
    this.stream.frustumCulled=false;
    for(let i=0;i<84;i++) this.stream.setColorAt(i,new T.Color([paper,0xfa6131,0xda3620][i%3]));
    scene.add(this.stall.obj,this.canopy,this.wing,this.winch,this.cord,this.stream);
  }
  draw(eye:Vec, seconds:number) {
    const {stall:{obj,scale,left,right,blocks},canopy,wing,winch,cord,stream,stub}=this;
    obj.visible=close(KITE.rack,eye,42); canopy.visible=close(KITE.canopy,eye,51);
    wing.visible=winch.visible=cord.visible=close(KITE.line,eye,56);
    stream.visible=Math.hypot(eye.x-KITE.canopy.x,eye.z-KITE.canopy.z)<64 && eye.y>KITE.canopy.y-20;
    if(!obj.visible&&!canopy.visible&&!wing.visible&&!stream.visible) return;
    const s = this.activity.state;
    if(obj.visible) {
      scale.rotation.x=s.tilt*.129;
      left.position.y=.175+s.tilt*.129; right.position.y=.175-s.tilt*.129;
      s.weights.forEach(({held,at,pan},i)=>{
        const m=blocks[i];
        m.visible=!held;
        m.position.set(at.x-obj.position.x,pan==='rack'?.112:pan==='left'?left.position.y+.02:right.position.y+.02,at.z-obj.position.z);
        m.rotation.y=Math.atan2(eye.x-at.x,eye.z-at.z);
      });
    }
    canopy.position.y=KITE.canopy.y-1.55+s.canopy*1.87;
    stream.visible=stream.visible&&s.canopy>.975;
    if(stream.visible) {
      for(let j=0;j<84;j++) {
        const u=(j*.61803399*68+seconds*9.3)%68, a=.4*u+j*1.021;
        stub.position.set(64.97+1.82*Math.cos(a),canopy.position.y+.42+u,-53.1+1.7*Math.sin(a));
        stub.rotation.set(.34*Math.cos(a),a,.42*Math.sin(a));stub.scale.y=.52+.38*Math.sin(a+j);stub.updateMatrix();
        stream.setMatrixAt(j,stub.matrix);
      }
      stream.instanceMatrix.needsUpdate=true;
    }
    if (wing.visible) {
      const t=seconds*.74;
      wing.position.set(68+Math.sin(t)*2,KITE.line.y+8+s.trim*2+Math.sin(t*3)*.47,-43.3+2*Math.cos(.53*t));
      wing.rotation.set(.21+.13*Math.sin(t),Math.PI-.38,.34*Math.cos(t*1.9));
      const origin=V(KITE.line.x,KITE.line.y+1.23,KITE.line.z), delta=wing.position.clone().sub(origin);
      cord.position.lerpVectors(wing.position,origin,.5); cord.scale.y=delta.length(); cord.quaternion.setFromUnitVectors(this.unit,delta.normalize());
    }
  }
}
